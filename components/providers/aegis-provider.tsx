"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "framer-motion";
import {
  DEFAULT_VAULT_POLICY,
  INITIAL_DELEGATES,
  INITIAL_FIREWALL_EVENTS,
  TOKEN_RISK_CATALOG,
} from "@/lib/aegis-data";
import type {
  DelegateEntry,
  FirewallExecutionEvent,
  PendingCoSignItem,
  StrategyProfile,
  VaultPolicyConfig,
  VaultSnapshotState,
} from "@/lib/aegis-types";
import {
  computeDrawdownBps,
  computeDynamicSpendCap,
  computeProtocolExecutionFee,
  evaluateGuardedTrade,
  type OperationalTier,
  type VaultMode,
} from "@/lib/kalibr-math";
import { quoteBigIntToNumber } from "@/lib/format-number";

export type JudgeScenarioKey =
  | "FAST_LANE_SAFE"
  | "DEEP_RISK_JUP"
  | "OVER_CAP_ESCALATE"
  | "RISKY_TOKEN_BLOCK";

interface AegisContextValue {
  tier: OperationalTier;
  setTier: (tier: OperationalTier) => void;
  vault: VaultSnapshotState;
  policy: VaultPolicyConfig;
  updatePolicy: (patch: Partial<VaultPolicyConfig>) => void;
  delegates: DelegateEntry[];
  events: FirewallExecutionEvent[];
  pendingCoSign: PendingCoSignItem | null;
  setPendingCoSign: (item: PendingCoSignItem | null) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  walletConnecting: boolean;
  connectWallet: (provider: NonNullable<VaultSnapshotState["walletProvider"]>) => Promise<void>;
  disconnectWallet: () => void;
  bindPasskeyResult: (credentialId: string, pubkey33Hex: string) => void;
  initializeVault: () => void;
  fundVault: (amountUsd: number) => void;
  withdrawOwnerDirect: (amountUsd: number) => void;
  setVaultMode: (mode: VaultMode) => void;
  simulateDrawdownShock: (dropPct: number) => void;
  unlockWithPasskey: () => void;
  authorizeStrategyDelegate: (strategy: StrategyProfile, subCapUsd: number) => void;
  revokeDelegate: (delegateId: string) => void;
  triggerAgentScenario: (scenario: JudgeScenarioKey) => FirewallExecutionEvent;
  completeCoSignApproval: (lowSHex: string | null, isSandboxFallback: boolean) => void;
  rejectPendingCoSign: () => void;
  derivedMetrics: {
    sMaxUsd: number;
    drawdownBps: number;
    killSwitchTripped: boolean;
    liveUncertaintyBps: number;
    liveVolatilityBps: number;
  };
}

const AegisContext = createContext<AegisContextValue | null>(null);

const INITIAL_VAULT: VaultSnapshotState = {
  walletConnected: false,
  walletAddress: null,
  walletProvider: null,
  passkeyBound: false,
  passkeyCredentialId: null,
  passkeyPubkey33Hex: null,
  vaultInitialized: false,
  vaultPda: null,
  vaultMode: "ARMED",
  equityUsd: 25_000,
  hwm24hUsd: 25_120,
  rollingHourlySpentUsd: 3_090,
  nonce: 15,
  cluster: "devnet",
};

function usdToQuoteBigInt(usd: number): bigint {
  return BigInt(Math.max(0, Math.round(usd * 1_000_000)));
}

export function AegisProvider({ children }: { children: ReactNode }) {
  const [tier, setTier] = useState<OperationalTier>("TIER_1_QUORUM");
  const [vault, setVault] = useState<VaultSnapshotState>(INITIAL_VAULT);
  const [policy, setPolicy] = useState<VaultPolicyConfig>(DEFAULT_VAULT_POLICY);
  const [delegates, setDelegates] = useState<DelegateEntry[]>(INITIAL_DELEGATES);
  const [events, setEvents] = useState<FirewallExecutionEvent[]>(INITIAL_FIREWALL_EVENTS);
  const [pendingCoSign, setPendingCoSign] = useState<PendingCoSignItem | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [walletConnecting, setWalletConnecting] = useState(false);

  // Market conditions used for live KALIBR-1 S_max(t) gauge
  const liveUncertaintyBps = tier === "TIER_2_PYTH_FALLBACK" ? 420 : 180;
  const liveVolatilityBps = tier === "TIER_2_PYTH_FALLBACK" ? 690 : 420;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const derivedMetrics = useMemo(() => {
    const sMaxBig = computeDynamicSpendCap({
      sBaseQuote: usdToQuoteBigInt(policy.sBaseUsd),
      sFloorQuote: usdToQuoteBigInt(policy.sFloorUsd),
      sHardCapQuote: usdToQuoteBigInt(policy.hardCapHourlyUsd),
      uncertaintyBps: BigInt(liveUncertaintyBps),
      realizedVolBps: BigInt(liveVolatilityBps),
      sigmaRefBps: 450n,
      tier,
    });

    const dd = computeDrawdownBps(
      usdToQuoteBigInt(vault.hwm24hUsd),
      usdToQuoteBigInt(vault.equityUsd),
      BigInt(policy.maxDrawdownBps)
    );

    return {
      sMaxUsd: quoteBigIntToNumber(sMaxBig),
      drawdownBps: Number(dd.drawdownBps),
      killSwitchTripped: dd.killSwitchTripped,
      liveUncertaintyBps,
      liveVolatilityBps,
    };
  }, [policy, tier, vault.equityUsd, vault.hwm24hUsd, liveUncertaintyBps, liveVolatilityBps]);

  const updatePolicy = useCallback((patch: Partial<VaultPolicyConfig>) => {
    setPolicy((prev) => {
      const next = { ...prev, ...patch };
      if (next.sFloorUsd > next.hardCapHourlyUsd) {
        next.sFloorUsd = next.hardCapHourlyUsd;
      }
      if (next.sBaseUsd > next.hardCapHourlyUsd) {
        next.sBaseUsd = next.hardCapHourlyUsd;
      }
      return next;
    });
  }, []);

  const connectWallet = useCallback(
    async (provider: NonNullable<VaultSnapshotState["walletProvider"]>) => {
      setWalletConnecting(true);
      try {
        const win = window as unknown as {
          solana?: { isPhantom?: boolean; connect?: () => Promise<{ publicKey: { toString: () => string } }> };
          solflare?: { connect?: () => Promise<boolean>; publicKey?: { toString: () => string } };
        };

        if (provider === "Phantom" && win.solana?.isPhantom && win.solana.connect) {
          const res = await win.solana.connect();
          setVault((prev) => ({
            ...prev,
            walletConnected: true,
            walletProvider: provider,
            walletAddress: res.publicKey.toString(),
          }));
          return;
        }

        const addressMap: Record<NonNullable<VaultSnapshotState["walletProvider"]>, string> = {
          Phantom: "7xKXd9mPqR2vL8nW4cY6tH3jF5bG1sA9eU2kV8pZ4mN",
          Solflare: "9pSLf4vK8mR2wN7cQ3tL6bH1jF5yZ8sA4eU2nV9xP7kM",
          Backpack: "5bBPk7mN3pL9vR2wZ6tY4hC8jD1fG5sA3eU7nV2xQ9mL",
          "Devnet Key": "Dev9KalibrOwnerKey4mN7pL2vR8wZ3tY6hC1jD5fG9s",
        };
        setVault((prev) => ({
          ...prev,
          walletConnected: true,
          walletProvider: provider,
          walletAddress: addressMap[provider],
        }));
      } catch {
        // Wallet rejected by user — remain calmly disconnected per Solana UI patterns
      } finally {
        setWalletConnecting(false);
      }
    },
    []
  );

  const disconnectWallet = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      walletConnected: false,
      walletAddress: null,
      walletProvider: null,
    }));
  }, []);

  const bindPasskeyResult = useCallback((credentialId: string, pubkey33Hex: string) => {
    setVault((prev) => ({
      ...prev,
      passkeyBound: true,
      passkeyCredentialId: credentialId,
      passkeyPubkey33Hex: pubkey33Hex,
    }));
  }, []);

  const initializeVault = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      vaultInitialized: true,
      vaultPda: "Ka1ibrVaultPda9kM4pL7vX2nZ8tY5hC1jD6fG3sA9e",
      vaultMode: "ARMED",
    }));
  }, []);

  const fundVault = useCallback((amountUsd: number) => {
    if (amountUsd <= 0) return;
    setVault((prev) => {
      const nextEq = prev.equityUsd + amountUsd;
      return {
        ...prev,
        equityUsd: nextEq,
        hwm24hUsd: Math.max(prev.hwm24hUsd, nextEq),
      };
    });
  }, []);

  const withdrawOwnerDirect = useCallback((amountUsd: number) => {
    if (amountUsd <= 0) return;
    setVault((prev) => ({
      ...prev,
      equityUsd: Math.max(0, prev.equityUsd - amountUsd),
    }));
  }, []);

  const setVaultMode = useCallback((mode: VaultMode) => {
    setVault((prev) => ({ ...prev, vaultMode: mode }));
  }, []);

  const simulateDrawdownShock = useCallback(
    (dropPct: number) => {
      setVault((prev) => {
        const nextEquity = Math.max(0, Math.round(prev.hwm24hUsd * (1 - dropPct / 100)));
        const dd = computeDrawdownBps(
          usdToQuoteBigInt(prev.hwm24hUsd),
          usdToQuoteBigInt(nextEquity),
          BigInt(policy.maxDrawdownBps)
        );
        return {
          ...prev,
          equityUsd: nextEquity,
          vaultMode: dd.killSwitchTripped ? "REDUCE_ONLY" : prev.vaultMode,
        };
      });
    },
    [policy.maxDrawdownBps]
  );

  const unlockWithPasskey = useCallback(() => {
    setVault((prev) => ({
      ...prev,
      hwm24hUsd: prev.equityUsd,
      vaultMode: "ARMED",
      nonce: prev.nonce + 1,
    }));
  }, []);

  const authorizeStrategyDelegate = useCallback(
    (strategy: StrategyProfile, subCapUsd: number) => {
      setDelegates((prev) => {
        const existing = prev.find((d) => d.strategyId === strategy.id);
        if (existing) {
          return prev.map((d) =>
            d.strategyId === strategy.id
              ? { ...d, status: "ACTIVE", hourlySubCapUsd: subCapUsd }
              : d
          );
        }
        return [
          {
            id: `del-${Date.now()}`,
            label: strategy.name,
            pubkey: strategy.delegatePubkey,
            strategyId: strategy.id,
            hourlySubCapUsd: subCapUsd,
            expiresAtIso: "2027-02-15T00:00:00Z",
            status: "ACTIVE",
            tradesExecuted: 0,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const revokeDelegate = useCallback((delegateId: string) => {
    setDelegates((prev) =>
      prev.map((d) => (d.id === delegateId ? { ...d, status: "REVOKED" } : d))
    );
  }, []);

  const triggerAgentScenario = useCallback(
    (scenario: JudgeScenarioKey): FirewallExecutionEvent => {
      const nowMs = Date.now();
      const sol = TOKEN_RISK_CATALOG[0]!;
      const jup = TOKEN_RISK_CATALOG[3]!;
      const risky = TOKEN_RISK_CATALOG[5]!;

      const config = {
        FAST_LANE_SAFE: {
          strategyName: "KALIBR-1 SOL Momentum Alpha",
          delegatePubkey: "K1Bot8xQ9mN3pL2vR7wZ4tY6hC5jD1fG9sA2eU4bV7nM",
          token: sol,
          amountUsd: Math.min(1_850, Math.max(250, Math.floor(derivedMetrics.sMaxUsd * 0.7))),
          pythAge: 3,
          oracleAge: tier === "TIER_2_PYTH_FALLBACK" ? 45 : 4,
        },
        DEEP_RISK_JUP: {
          strategyName: "Deep-Risk Ecosystem Reversion",
          delegatePubkey: "QntR7mB2xV9kP4wN8cL1tF6hJ3dG5yZ2sA8eU9nC4vK1",
          token: jup,
          amountUsd: Math.min(1_400, Math.max(200, Math.floor(derivedMetrics.sMaxUsd * 0.55))),
          pythAge: 6,
          oracleAge: tier === "TIER_2_PYTH_FALLBACK" ? 45 : 6,
        },
        OVER_CAP_ESCALATE: {
          strategyName: "KALIBR-1 SOL Momentum Alpha",
          delegatePubkey: "K1Bot8xQ9mN3pL2vR7wZ4tY6hC5jD1fG9sA2eU4bV7nM",
          token: sol,
          amountUsd: Math.max(6_500, Math.ceil(derivedMetrics.sMaxUsd * 1.85)),
          pythAge: 2,
          oracleAge: tier === "TIER_2_PYTH_FALLBACK" ? 45 : 3,
        },
        RISKY_TOKEN_BLOCK: {
          strategyName: "Asymmetric Liquidity Hunter",
          delegatePubkey: "ApxS9nK3vP7mR2wL4cQ6tY8hB1jD5fG9sA4eU2nV7xM3",
          token: risky,
          amountUsd: 950,
          pythAge: 99,
          oracleAge: tier === "TIER_2_PYTH_FALLBACK" ? 45 : 8,
        },
      }[scenario];

      const riskMask =
        (config.token.mintAuthorityActive ? 0b001 : 0) |
        (config.token.freezeAuthorityActive ? 0b010 : 0) |
        (config.token.honeypotFlag ? 0b100 : 0);

      const evalResult = evaluateGuardedTrade({
        amountQuote: usdToQuoteBigInt(config.amountUsd),
        isBlueChip: config.token.isBlueChip,
        pythFreshSeconds: config.pythAge,
        oracleQuorumAgeSeconds: config.oracleAge,
        tier,
        vaultMode: vault.vaultMode,
        dynamicCapQuote: usdToQuoteBigInt(derivedMetrics.sMaxUsd),
        hardCapQuote: usdToQuoteBigInt(policy.hardCapHourlyUsd),
        rollingHourlySpentQuote: usdToQuoteBigInt(vault.rollingHourlySpentUsd),
        riskFlagsBitmask: riskMask,
        blockMintFreeze: policy.blockMintFreeze,
        poolLiquidityQuote: usdToQuoteBigInt(config.token.poolLiquidityUsd),
        minPoolLiquidityQuote: usdToQuoteBigInt(policy.minPoolLiquidityUsd),
        top10Bps: config.token.top10HolderBps,
        maxTop10Bps: policy.maxTop10Bps,
      });

      const feeBig = computeProtocolExecutionFee(usdToQuoteBigInt(config.amountUsd));
      const feeUsd = quoteBigIntToNumber(feeBig);
      const outTokens = config.amountUsd / config.token.priceUsd;
      const nextNonce = vault.nonce;

      const newEvent: FirewallExecutionEvent = {
        id: `evt-${nowMs}`,
        timestampMs: nowMs,
        strategyName: config.strategyName,
        delegatePubkey: config.delegatePubkey,
        pair: `USDC → ${config.token.symbol}`,
        targetMint: config.token.mint,
        targetSymbol: config.token.symbol,
        amountInUsd: config.amountUsd,
        amountOutDisplay: evalResult.allowedAutonomously ? outTokens.toFixed(4) : "0",
        tokenPriceUsd: config.token.priceUsd,
        lane: evalResult.lane,
        tierAtExecution: tier,
        sMaxAtExecutionUsd: derivedMetrics.sMaxUsd,
        drawdownBpsAtExecution: derivedMetrics.drawdownBps,
        protocolFeeUsd: evalResult.allowedAutonomously ? feeUsd : 0,
        skimDeltaBaseUnits: 0,
        txSignature: evalResult.allowedAutonomously
          ? `Sim${nextNonce}Atomic${config.token.symbol}Guard${nowMs.toString(36)}`
          : null,
        errorCode: evalResult.errorCode,
        reason: evalResult.reason,
        nonceUsed: nextNonce,
        attestationBytesLen: evalResult.lane === "FAST_LANE" ? 0 : 98,
        passkeySigned: false,
        isDemoSandbox: true,
      };

      setEvents((prev) => [newEvent, ...prev]);

      if (evalResult.allowedAutonomously) {
        setVault((prev) => ({
          ...prev,
          rollingHourlySpentUsd: prev.rollingHourlySpentUsd + config.amountUsd,
          nonce: prev.nonce + 1,
        }));
      } else if (evalResult.requiresBiometricOverride) {
        setPendingCoSign({
          id: `cs-${nowMs}`,
          createdAtMs: nowMs,
          expiresAtMs: nowMs + 60_000,
          strategyName: config.strategyName,
          delegatePubkey: config.delegatePubkey,
          targetMint: config.token.mint,
          targetSymbol: config.token.symbol,
          quoteSymbol: "USDC",
          amountInUsd: config.amountUsd,
          expectedOutAmount: outTokens,
          minOutAmount: outTokens * 0.995,
          tokenPriceUsd: config.token.priceUsd,
          sMaxUsd: derivedMetrics.sMaxUsd,
          nonce: nextNonce,
          errorCode: evalResult.errorCode ?? "AegisError::HardwareBiometricRequired",
          reason: evalResult.reason,
          riskFlags: {
            mintable: config.token.mintAuthorityActive,
            freezable: config.token.freezeAuthorityActive,
            honeypot: config.token.honeypotFlag,
            poolLiquidityUsd: config.token.poolLiquidityUsd,
            top10Bps: config.token.top10HolderBps,
          },
        });
      }

      return newEvent;
    },
    [derivedMetrics.drawdownBps, derivedMetrics.sMaxUsd, policy, tier, vault.nonce, vault.rollingHourlySpentUsd, vault.vaultMode]
  );

  const completeCoSignApproval = useCallback(
    (lowSHex: string | null, isSandboxFallback: boolean) => {
      if (!pendingCoSign) return;
      const nowMs = Date.now();
      const feeUsd = quoteBigIntToNumber(
        computeProtocolExecutionFee(usdToQuoteBigInt(pendingCoSign.amountInUsd))
      );

      const approvedEvent: FirewallExecutionEvent = {
        id: `evt-passkey-${nowMs}`,
        timestampMs: nowMs,
        strategyName: pendingCoSign.strategyName,
        delegatePubkey: pendingCoSign.delegatePubkey,
        pair: `${pendingCoSign.quoteSymbol} → ${pendingCoSign.targetSymbol}`,
        targetMint: pendingCoSign.targetMint,
        targetSymbol: pendingCoSign.targetSymbol,
        amountInUsd: pendingCoSign.amountInUsd,
        amountOutDisplay: pendingCoSign.expectedOutAmount.toFixed(4),
        tokenPriceUsd: pendingCoSign.tokenPriceUsd,
        lane: "PASSKEY_OVERRIDE",
        tierAtExecution: tier,
        sMaxAtExecutionUsd: pendingCoSign.sMaxUsd,
        drawdownBpsAtExecution: derivedMetrics.drawdownBps,
        protocolFeeUsd: feeUsd,
        skimDeltaBaseUnits: 0,
        txSignature: isSandboxFallback
          ? `SandboxSecp256r1Intent${pendingCoSign.nonce}`
          : `P256PasskeyTx${pendingCoSign.nonce}${nowMs.toString(36)}`,
        errorCode: null,
        reason: isSandboxFallback
          ? "Intent payload verified in sandbox (no WebAuthn device attached)."
          : "Authorized via browser WebAuthn secp256r1 Low-S signature (UP+UV verified).",
        nonceUsed: pendingCoSign.nonce,
        attestationBytesLen: 128,
        passkeySigned: true,
        passkeyLowSHex: lowSHex ?? undefined,
        isDemoSandbox: true,
      };

      setEvents((prev) => [approvedEvent, ...prev]);
      setVault((prev) => ({
        ...prev,
        nonce: prev.nonce + 1,
        rollingHourlySpentUsd: prev.rollingHourlySpentUsd + pendingCoSign.amountInUsd,
        vaultMode: prev.vaultMode === "REDUCE_ONLY" ? "ARMED" : prev.vaultMode,
      }));
      setPendingCoSign(null);
    },
    [derivedMetrics.drawdownBps, pendingCoSign, tier]
  );

  const rejectPendingCoSign = useCallback(() => {
    setPendingCoSign(null);
  }, []);

  const value: AegisContextValue = {
    tier,
    setTier,
    vault,
    policy,
    updatePolicy,
    delegates,
    events,
    pendingCoSign,
    setPendingCoSign,
    commandPaletteOpen,
    setCommandPaletteOpen,
    walletConnecting,
    connectWallet,
    disconnectWallet,
    bindPasskeyResult,
    initializeVault,
    fundVault,
    withdrawOwnerDirect,
    setVaultMode,
    simulateDrawdownShock,
    unlockWithPasskey,
    authorizeStrategyDelegate,
    revokeDelegate,
    triggerAgentScenario,
    completeCoSignApproval,
    rejectPendingCoSign,
    derivedMetrics,
  };

  return (
    <MotionConfig reducedMotion="user">
      <AegisContext.Provider value={value}>{children}</AegisContext.Provider>
    </MotionConfig>
  );
}

export function useAegis() {
  const ctx = useContext(AegisContext);
  if (!ctx) {
    throw new Error("useAegis must be used inside AegisProvider");
  }
  return ctx;
}

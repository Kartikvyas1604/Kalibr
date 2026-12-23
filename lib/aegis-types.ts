import { z } from "zod";
import type { ExecutionLane, OperationalTier, VaultMode } from "@/lib/kalibr-math";

export const TokenRiskProfileSchema = z.object({
  mint: z.string().min(4),
  symbol: z.string().min(1),
  name: z.string().min(1),
  priceUsd: z.number().nonnegative(),
  poolLiquidityUsd: z.number().nonnegative(),
  top10HolderBps: z.number().int().min(0).max(10_000),
  uncertaintyBps: z.number().int().min(0).max(10_000),
  realizedVolBps: z.number().int().min(0).max(50_000),
  isBlueChip: z.boolean(),
  mintAuthorityActive: z.boolean(),
  freezeAuthorityActive: z.boolean(),
  honeypotFlag: z.boolean(),
  sourceCount: z.number().int().min(1),
  pythFeedId: z.string().nullable(),
  sparkline24h: z.array(z.number()),
  sourceAttribution: z.string(),
});

export type TokenRiskProfile = z.infer<typeof TokenRiskProfileSchema>;

export const CoSignRequestSchema = z.object({
  vaultPubkey: z.string().min(8),
  targetMint: z.string().min(4),
  targetSymbol: z.string().min(1),
  quoteMint: z.string().min(4),
  amountInUsd: z.number().positive(),
  minOutAmount: z.number().positive(),
  nonce: z.number().int().nonnegative(),
  reason: z.string().min(1),
});

export type CoSignRequestPayload = z.infer<typeof CoSignRequestSchema>;

export interface DelegateEntry {
  id: string;
  label: string;
  pubkey: string;
  strategyId?: string;
  hourlySubCapUsd: number;
  expiresAtIso: string;
  status: "ACTIVE" | "REVOKED";
  tradesExecuted: number;
}

export interface StrategyProfile {
  id: string;
  name: string;
  handle: string;
  category: "Momentum" | "Mean Reversion" | "Delta-Neutral" | "Liquidity Sniper";
  delegatePubkey: string;
  laneScope: "Fast Lane Only" | "Dual-Lane (Fast + Deep Risk)";
  realized30dPnlPct: number;
  sharpeRatio: number;
  maxDrawdownPct: number;
  guardedTvlUsd: number;
  verifiedExecutions: number;
  performanceFeeBps: number; // Max 2000 (20%), split 75% creator / 25% protocol
  suggestedSubCapUsd: number;
  winRatePct: number;
  sparkline30d: number[];
  allowedMints: string[];
  description: string;
  riskSummary: string;
}

export interface FirewallExecutionEvent {
  id: string;
  timestampMs: number;
  strategyName: string;
  delegatePubkey: string;
  pair: string;
  targetMint: string;
  targetSymbol: string;
  amountInUsd: number;
  amountOutDisplay: string;
  tokenPriceUsd: number;
  lane: ExecutionLane;
  tierAtExecution: OperationalTier;
  sMaxAtExecutionUsd: number;
  drawdownBpsAtExecution: number;
  protocolFeeUsd: number;
  skimDeltaBaseUnits: number; // Always 0 for committed atomic swaps
  txSignature: string | null;
  errorCode: string | null;
  reason: string;
  nonceUsed: number;
  attestationBytesLen: number;
  passkeySigned: boolean;
  passkeyLowSHex?: string;
  isDemoSandbox: boolean;
}

export interface PendingCoSignItem {
  id: string;
  createdAtMs: number;
  expiresAtMs: number;
  strategyName: string;
  delegatePubkey: string;
  targetMint: string;
  targetSymbol: string;
  quoteSymbol: string;
  amountInUsd: number;
  expectedOutAmount: number;
  minOutAmount: number;
  tokenPriceUsd: number;
  sMaxUsd: number;
  nonce: number;
  errorCode: string;
  reason: string;
  riskFlags: {
    mintable: boolean;
    freezable: boolean;
    honeypot: boolean;
    poolLiquidityUsd: number;
    top10Bps: number;
  };
}

export interface VaultPolicyConfig {
  sBaseUsd: number;
  sFloorUsd: number;
  hardCapHourlyUsd: number;
  maxDrawdownBps: number;
  minPoolLiquidityUsd: number;
  maxTop10Bps: number;
  blockMintFreeze: boolean;
}

export interface VaultSnapshotState {
  walletConnected: boolean;
  walletAddress: string | null;
  walletProvider: "Phantom" | "Solflare" | "Backpack" | "Devnet Key" | null;
  passkeyBound: boolean;
  passkeyCredentialId: string | null;
  passkeyPubkey33Hex: string | null;
  vaultInitialized: boolean;
  vaultPda: string | null;
  vaultMode: VaultMode;
  equityUsd: number;
  hwm24hUsd: number;
  rollingHourlySpentUsd: number;
  nonce: number;
  cluster: "devnet" | "mainnet-beta";
}

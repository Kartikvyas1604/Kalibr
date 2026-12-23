/**
 * KALIBR-1 Fixed-Point Quantitative Risk Engine (BigInt)
 * Responsibility: Implements Equations 1-4 and strict vault-favoring rounding
 * rules from agent/AGENTS.md Section 5 without floating-point arithmetic.
 */

export const QUOTE_SCALE = 1_000_000n; // 10^6 (USDC 6 decimals)
export const PRICE_SCALE = 1_000_000_000n; // 10^9 (Pyth / SOL scale)
export const BPS_SCALE = 10_000n; // 100% = 10_000 bps

export type OperationalTier = "TIER_1_QUORUM" | "TIER_2_PYTH_FALLBACK" | "TIER_3_OWNER_EXIT";

export type VaultMode = "ARMED" | "REDUCE_ONLY" | "PAUSED";

export type ExecutionLane =
  | "FAST_LANE"
  | "DEEP_RISK_LANE"
  | "PASSKEY_OVERRIDE"
  | "BLOCKED";

export interface DynamicCapParams {
  sBaseQuote: bigint; // QUOTE_SCALE (10^6)
  sFloorQuote: bigint; // QUOTE_SCALE (10^6)
  sHardCapQuote: bigint; // QUOTE_SCALE (10^6)
  uncertaintyBps: bigint; // epsilon_t in bps (0..10_000)
  realizedVolBps: bigint; // sigma_t in bps
  sigmaRefBps: bigint; // sigma_ref in bps (e.g. 450n = 4.5%)
  lambda1?: bigint; // default 4n
  lambda2?: bigint; // default 2n
  tier: OperationalTier;
}

export interface DrawdownResult {
  drawdownBps: bigint;
  killSwitchTripped: boolean;
  equityDropQuote: bigint;
}

export interface PerformanceFeeResult {
  totalFeeQuote: bigint;
  creatorFeeQuote: bigint;
  protocolFeeQuote: bigint;
}

/** Integer floor division for positive bigints. */
export function mulDivFloor(a: bigint, b: bigint, denom: bigint): bigint {
  if (denom <= 0n) {
    throw new Error("KALIBR_DIV_BY_ZERO");
  }
  if (a === 0n || b === 0n) {
    return 0n;
  }
  return (a * b) / denom;
}

/** Integer ceiling division for non-negative bigints (vault-favoring). */
export function mulDivCeil(a: bigint, b: bigint, denom: bigint): bigint {
  if (denom <= 0n) {
    throw new Error("KALIBR_DIV_BY_ZERO");
  }
  const prod = a * b;
  if (prod === 0n) {
    return 0n;
  }
  return (prod + denom - 1n) / denom;
}

/**
 * Equation 1: Dynamic Volatility & Uncertainty Spend Cap (FLOOR rounded).
 * S_max(t) = clamp(floor(S_base / (1 + l1 * eps_t + l2 * (sigma_t / sigma_ref)^2)), S_floor, S_hard_cap)
 */
export function computeDynamicSpendCap(params: DynamicCapParams): bigint {
  const lambda1 = params.lambda1 ?? 4n;
  const lambda2 = params.lambda2 ?? 2n;
  const safeRef = params.sigmaRefBps > 0n ? params.sigmaRefBps : 1n;

  const refSq = safeRef * safeRef;
  const volSq = params.realizedVolBps * params.realizedVolBps;

  // Scale numerator and denominator by (BPS_SCALE * refSq) to avoid all floats.
  const denom =
    BPS_SCALE * refSq +
    lambda1 * params.uncertaintyBps * refSq +
    lambda2 * BPS_SCALE * volSq;

  const rawCap = (params.sBaseQuote * BPS_SCALE * refSq) / denom;

  let clamped = rawCap;
  if (clamped < params.sFloorQuote) {
    clamped = params.sFloorQuote;
  }
  if (clamped > params.sHardCapQuote) {
    clamped = params.sHardCapQuote;
  }

  // Equation 3 Tier adjustments
  if (params.tier === "TIER_2_PYTH_FALLBACK") {
    return mulDivFloor(clamped, 5_000n, BPS_SCALE);
  }
  if (params.tier === "TIER_3_OWNER_EXIT") {
    return 0n; // Autonomous bots disabled; only owner wallet + Passkey may exit.
  }
  return clamped;
}

/**
 * Equation 2: Rolling 24-Hour Intraday Drawdown Kill-Switch (CEIL rounded).
 * DrawdownBps(t) = ceil((max(0, HWM_24h - E_t) * 10_000) / max(1, HWM_24h))
 */
export function computeDrawdownBps(
  hwm24hQuote: bigint,
  currentEquityQuote: bigint,
  maxDrawdownBps: bigint
): DrawdownResult {
  const equityDropQuote =
    hwm24hQuote > currentEquityQuote ? hwm24hQuote - currentEquityQuote : 0n;
  const safeHwm = hwm24hQuote > 1n ? hwm24hQuote : 1n;
  const drawdownBps = mulDivCeil(equityDropQuote, BPS_SCALE, safeHwm);

  return {
    drawdownBps,
    killSwitchTripped: drawdownBps >= maxDrawdownBps,
    equityDropQuote,
  };
}

/** Protocol execution fee (10 bps, CEIL rounded to prevent dust-splitting). */
export function computeProtocolExecutionFee(amountInQuote: bigint): bigint {
  return mulDivCeil(amountInQuote, 10n, BPS_SCALE);
}

/**
 * Equation 4: High-Water Mark Strategy Performance Fee (FLOOR rounded).
 * Split atomically on-chain: 75% Strategy Creator / 25% Aegis Protocol Treasury.
 */
export function computePerformanceFee(
  realizedEquityQuote: bigint,
  strategyHwmQuote: bigint,
  feeBps: bigint
): PerformanceFeeResult {
  const newProfit =
    realizedEquityQuote > strategyHwmQuote
      ? realizedEquityQuote - strategyHwmQuote
      : 0n;
  const totalFeeQuote = mulDivFloor(newProfit, feeBps, BPS_SCALE);
  const creatorFeeQuote = mulDivFloor(totalFeeQuote, 7_500n, BPS_SCALE);
  const protocolFeeQuote = totalFeeQuote - creatorFeeQuote;

  return {
    totalFeeQuote,
    creatorFeeQuote,
    protocolFeeQuote,
  };
}

export interface TradeEvaluationInput {
  amountQuote: bigint;
  isBlueChip: boolean;
  pythFreshSeconds: number;
  oracleQuorumAgeSeconds: number;
  tier: OperationalTier;
  vaultMode: VaultMode;
  dynamicCapQuote: bigint;
  hardCapQuote: bigint;
  rollingHourlySpentQuote: bigint;
  riskFlagsBitmask: number; // bit0=mintable, bit1=freezable, bit2=honeypot
  blockMintFreeze: boolean;
  poolLiquidityQuote: bigint;
  minPoolLiquidityQuote: bigint;
  top10Bps: number;
  maxTop10Bps: number;
  isReduceOnlySwap?: boolean;
}

export interface TradeEvaluationResult {
  lane: ExecutionLane;
  allowedAutonomously: boolean;
  requiresBiometricOverride: boolean;
  errorCode: string | null;
  reason: string;
  projectedHourlySpendQuote: bigint;
}

/** Evaluates a proposed bot swap through KALIBR-1 Dual-Lane & Flash-Guard checks. */
export function evaluateGuardedTrade(
  input: TradeEvaluationInput
): TradeEvaluationResult {
  const projectedHourlySpendQuote = input.rollingHourlySpentQuote + input.amountQuote;

  if (input.vaultMode === "PAUSED") {
    return {
      lane: "BLOCKED",
      allowedAutonomously: false,
      requiresBiometricOverride: false,
      errorCode: "AegisError::VaultPaused",
      reason: "Vault is PAUSED by owner. Only owner direct withdrawal is enabled.",
      projectedHourlySpendQuote,
    };
  }

  if (input.tier === "TIER_3_OWNER_EXIT") {
    return {
      lane: "BLOCKED",
      allowedAutonomously: false,
      requiresBiometricOverride: false,
      errorCode: "AegisError::Tier3OwnerExitOnly",
      reason: "Tier 3 emergency exit posture active. Autonomous delegates cannot execute.",
      projectedHourlySpendQuote,
    };
  }

  if (input.vaultMode === "REDUCE_ONLY" && !input.isReduceOnlySwap) {
    return {
      lane: "BLOCKED",
      allowedAutonomously: false,
      requiresBiometricOverride: true,
      errorCode: "AegisError::DrawdownLimitBreached",
      reason:
        "24h intraday drawdown kill-switch tripped (REDUCE_ONLY). Only risk-reducing exits allowed until Passkey unlock.",
      projectedHourlySpendQuote,
    };
  }

  // Policy flag checks (mintable, freezable, honeypot)
  if ((input.riskFlagsBitmask & 0b100) !== 0) {
    return {
      lane: "BLOCKED",
      allowedAutonomously: false,
      requiresBiometricOverride: false,
      errorCode: "AegisError::HoneypotDetected",
      reason: "Token flagged as non-sellable honeypot by Risk Oracle quorum.",
      projectedHourlySpendQuote,
    };
  }

  if (input.blockMintFreeze && (input.riskFlagsBitmask & 0b011) !== 0) {
    return {
      lane: "PASSKEY_OVERRIDE",
      allowedAutonomously: false,
      requiresBiometricOverride: true,
      errorCode: "AegisError::HardwareBiometricRequired",
      reason:
        "Active mint or freeze authority violates vault guardrail policy. Requires FaceID/TouchID Passkey override.",
      projectedHourlySpendQuote,
    };
  }

  if (input.poolLiquidityQuote < input.minPoolLiquidityQuote) {
    return {
      lane: "PASSKEY_OVERRIDE",
      allowedAutonomously: false,
      requiresBiometricOverride: true,
      errorCode: "AegisError::InsufficientPoolLiquidity",
      reason:
        "Pool liquidity below vault minimum threshold. Escalated to hardware Passkey co-sign.",
      projectedHourlySpendQuote,
    };
  }

  if (input.top10Bps > input.maxTop10Bps) {
    return {
      lane: "PASSKEY_OVERRIDE",
      allowedAutonomously: false,
      requiresBiometricOverride: true,
      errorCode: "AegisError::ConcentratedHolderRisk",
      reason:
        "Top-10 holder concentration exceeds vault policy limit. Escalated to hardware Passkey.",
      projectedHourlySpendQuote,
    };
  }

  // Tier 2 isolation: long-tail blocked when off-chain quorum is stale (>30s)
  if (
    (input.tier === "TIER_2_PYTH_FALLBACK" || input.oracleQuorumAgeSeconds > 30) &&
    !input.isBlueChip
  ) {
    return {
      lane: "BLOCKED",
      allowedAutonomously: false,
      requiresBiometricOverride: true,
      errorCode: "AegisError::OracleStale",
      reason:
        "Tier 2 fallback active: off-chain Risk Quorum unavailable (>30s). Long-tail tokens blocked while blue-chip Pyth exits stay live.",
      projectedHourlySpendQuote,
    };
  }

  // Hard cap / dynamic spend cap check
  if (
    input.amountQuote > input.dynamicCapQuote ||
    projectedHourlySpendQuote > input.hardCapQuote
  ) {
    return {
      lane: "PASSKEY_OVERRIDE",
      allowedAutonomously: false,
      requiresBiometricOverride: true,
      errorCode: "AegisError::HardwareBiometricRequired",
      reason:
        "Trade size exceeds dynamic KALIBR-1 spend budget S_max(t). Browser WebAuthn secp256r1 co-sign required.",
      projectedHourlySpendQuote,
    };
  }

  // Fast Lane vs Deep Risk Lane
  if (input.isBlueChip && input.pythFreshSeconds <= 15) {
    return {
      lane: "FAST_LANE",
      allowedAutonomously: true,
      requiresBiometricOverride: false,
      errorCode: null,
      reason:
        "0ms Fast Lane authorized: whitelisted blue-chip verified via fresh on-chain Pyth feed inside S_max(t).",
      projectedHourlySpendQuote,
    };
  }

  return {
    lane: "DEEP_RISK_LANE",
    allowedAutonomously: true,
    requiresBiometricOverride: false,
    errorCode: null,
    reason:
      "Deep Risk Lane authorized: 98-byte Ed25519 RiskAttestation quorum verified inside S_max(t).",
    projectedHourlySpendQuote,
  };
}

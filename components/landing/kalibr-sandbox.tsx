"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Fingerprint, ShieldAlert, ShieldCheck, Sliders } from "lucide-react";
import { AtomicPipelineViz } from "@/components/landing/atomic-pipeline-viz";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { LaneBadge } from "@/components/ui/status-badge";
import { TOKEN_RISK_CATALOG } from "@/lib/aegis-data";
import { quoteBigIntToNumber } from "@/lib/format-number";
import {
  computeDynamicSpendCap,
  evaluateGuardedTrade,
} from "@/lib/kalibr-math";
import { cn } from "@/lib/utils";

type PresetId = "SOL_SAFE" | "SOL_OVERCAP" | "JUP_DEEP" | "RISKY_POOL";

const PRESETS: Record<
  PresetId,
  { label: string; sub: string; symbol: string; amountUsd: number; tokenIdx: number }
> = {
  SOL_SAFE: {
    label: "SOL Safe",
    sub: "$1,450",
    symbol: "SOL",
    amountUsd: 1_450,
    tokenIdx: 0,
  },
  SOL_OVERCAP: {
    label: "SOL Over-Cap",
    sub: "$6,200",
    symbol: "SOL",
    amountUsd: 6_200,
    tokenIdx: 0,
  },
  JUP_DEEP: {
    label: "JUP Deep",
    sub: "$1,400",
    symbol: "JUP",
    amountUsd: 1_400,
    tokenIdx: 3,
  },
  RISKY_POOL: {
    label: "Mintable Pool",
    sub: "$950",
    symbol: "DEV-RISK",
    amountUsd: 950,
    tokenIdx: 5,
  },
};

export function KalibrSandbox() {
  const { tier, policy } = useAegis();
  const [preset, setPreset] = useState<PresetId>("SOL_SAFE");
  const [volatilityBps, setVolatilityBps] = useState(420);
  const [uncertaintyBps, setUncertaintyBps] = useState(180);

  const selected = PRESETS[preset];
  const token = TOKEN_RISK_CATALOG[selected.tokenIdx]!;

  const simulation = useMemo(() => {
    const sMaxBig = computeDynamicSpendCap({
      sBaseQuote: BigInt(policy.sBaseUsd) * 1_000_000n,
      sFloorQuote: BigInt(policy.sFloorUsd) * 1_000_000n,
      sHardCapQuote: BigInt(policy.hardCapHourlyUsd) * 1_000_000n,
      uncertaintyBps: BigInt(uncertaintyBps),
      realizedVolBps: BigInt(volatilityBps),
      sigmaRefBps: 450n,
      tier,
    });

    const sMaxUsd = quoteBigIntToNumber(sMaxBig);
    const riskMask =
      (token.mintAuthorityActive ? 0b001 : 0) |
      (token.freezeAuthorityActive ? 0b010 : 0) |
      (token.honeypotFlag ? 0b100 : 0);

    const evalRes = evaluateGuardedTrade({
      amountQuote: BigInt(selected.amountUsd) * 1_000_000n,
      isBlueChip: token.isBlueChip,
      pythFreshSeconds: 3,
      oracleQuorumAgeSeconds: tier === "TIER_2_PYTH_FALLBACK" ? 45 : 4,
      tier,
      vaultMode: "ARMED",
      dynamicCapQuote: sMaxBig,
      hardCapQuote: BigInt(policy.hardCapHourlyUsd) * 1_000_000n,
      rollingHourlySpentQuote: 0n,
      riskFlagsBitmask: riskMask,
      blockMintFreeze: policy.blockMintFreeze,
      poolLiquidityQuote: BigInt(Math.round(token.poolLiquidityUsd)) * 1_000_000n,
      minPoolLiquidityQuote: BigInt(policy.minPoolLiquidityUsd) * 1_000_000n,
      top10Bps: token.top10HolderBps,
      maxTop10Bps: policy.maxTop10Bps,
    });

    return { sMaxUsd, evalRes };
  }, [policy, selected.amountUsd, tier, token, uncertaintyBps, volatilityBps]);

  const calibrationRatioPct = Math.min(
    100,
    Math.max(4, Math.round((simulation.sMaxUsd / Math.max(1, policy.sBaseUsd)) * 100))
  );

  return (
    <div className="rounded-2xl border border-white/15 bg-[#0A0A0A] p-4 sm:p-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-white" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight text-white">
              Interactive KALIBR-1 Risk Calibrator
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#737373]">
            No wallet required · Live BigInt Equation 1 budget computation
          </p>
        </div>
        <LaneBadge lane={simulation.evalRes.lane} />
      </div>

      {/* Preset Selector Pills — Clean 2x2 mobile, 4-col sm+ */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(Object.keys(PRESETS) as PresetId[]).map((key) => {
          const item = PRESETS[key];
          const active = preset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={cn(
                "rounded-xl border px-3 py-2 text-left transition-all duration-150 active:scale-[0.98]",
                active
                  ? "border-white bg-white text-black"
                  : "border-white/12 bg-black text-[#A3A3A3] hover:border-white/30 hover:text-white"
              )}
            >
              <span className="block text-xs font-semibold leading-tight">{item.label}</span>
              <span
                className={cn(
                  "mt-0.5 block font-mono text-[11px]",
                  active ? "text-black/70" : "text-[#737373]"
                )}
              >
                {item.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Spend Cap Readout + Animated Calibration Bar + Sliders */}
      <div className="mt-4 rounded-xl border border-white/12 bg-[#050505] p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
              Dynamic Spend Cap S_max(t)
            </span>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <FormattedNumber
                value={simulation.sMaxUsd}
                type="fiat_value"
                context="detailed"
                className="text-2xl sm:text-3xl font-semibold text-white"
              />
              <span className="font-mono text-xs text-[#737373]">
                / hr ceiling ${policy.hardCapHourlyUsd.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="sm:text-right">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
              Proposed Bot Trade
            </span>
            <div className="mt-1 font-mono tnum text-base font-medium text-white">
              ${selected.amountUsd.toLocaleString()} → {selected.symbol}
            </div>
          </div>
        </div>

        {/* Animated Precision Calibration Bar */}
        <div className="mt-4">
          <div className="flex justify-between font-mono text-[10px] text-[#737373] mb-1.5">
            <span>CALIBRATION RATIO VS BASE BUDGET</span>
            <span className="text-white tnum">{calibrationRatioPct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
            <motion.div
              className="h-full rounded-full bg-white"
              animate={{ width: `${calibrationRatioPct}%` }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
            />
          </div>
        </div>

        {/* Sliders */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex justify-between text-xs mb-2">
              <label htmlFor="sandbox-vol" className="text-[#A3A3A3]">
                Realized Volatility (σₜ)
              </label>
              <span className="font-mono tnum text-white">{volatilityBps} bps</span>
            </div>
            <input
              id="sandbox-vol"
              type="range"
              min={100}
              max={1500}
              step={20}
              value={volatilityBps}
              onChange={(e) => setVolatilityBps(Number(e.target.value))}
              className="kalibr-range w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-2">
              <label htmlFor="sandbox-unc" className="text-[#A3A3A3]">
                AI Uncertainty (εₜ)
              </label>
              <span className="font-mono tnum text-white">{uncertaintyBps} bps</span>
            </div>
            <input
              id="sandbox-unc"
              type="range"
              min={0}
              max={1500}
              step={20}
              value={uncertaintyBps}
              onChange={(e) => setUncertaintyBps(Number(e.target.value))}
              className="kalibr-range w-full"
            />
          </div>
        </div>
      </div>

      {/* Verdict Box */}
      <div
        className={cn(
          "mt-4 flex flex-col gap-3 sm:flex-row sm:items-start rounded-xl border p-3.5 text-xs transition-colors duration-150",
          simulation.evalRes.allowedAutonomously &&
            "border-white/25 bg-white/[0.04] text-white",
          simulation.evalRes.lane === "PASSKEY_OVERRIDE" &&
            "border-white bg-white/[0.08] text-white",
          simulation.evalRes.lane === "BLOCKED" &&
            "border-dashed border-white/40 bg-black text-white"
        )}
      >
        <div className="flex items-start gap-2.5 flex-1">
          {simulation.evalRes.allowedAutonomously ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          ) : simulation.evalRes.lane === "PASSKEY_OVERRIDE" ? (
            <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          ) : (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          )}
          <div>
            {simulation.evalRes.errorCode ? (
              <div className="font-mono text-[11px] font-semibold text-white">
                {simulation.evalRes.errorCode}
              </div>
            ) : null}
            <p className="text-[#A3A3A3] leading-relaxed">{simulation.evalRes.reason}</p>
          </div>
        </div>
        <Link
          href="/firewall"
          className="inline-flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border border-white/25 bg-black px-3 font-mono text-[11px] text-white transition-colors duration-100 hover:bg-white hover:text-black"
        >
          <span>Run Live</span>
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      {/* Atomic Pipeline */}
      <div className="mt-4">
        <AtomicPipelineViz
          lane={simulation.evalRes.lane}
          tokenSymbol={selected.symbol}
          amountUsd={selected.amountUsd}
          sMaxUsd={Math.round(simulation.sMaxUsd)}
        />
      </div>
    </div>
  );
}

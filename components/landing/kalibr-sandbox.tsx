"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
  { label: string; symbol: string; amountUsd: number; tokenIdx: number }
> = {
  SOL_SAFE: { label: "SOL Safe ($2.4K)", symbol: "SOL", amountUsd: 2_400, tokenIdx: 0 },
  SOL_OVERCAP: { label: "SOL Over-Cap ($6.2K)", symbol: "SOL", amountUsd: 6_200, tokenIdx: 0 },
  JUP_DEEP: { label: "JUP Deep Risk ($1.4K)", symbol: "JUP", amountUsd: 1_400, tokenIdx: 3 },
  RISKY_POOL: { label: "Mintable Pool ($950)", symbol: "DEV-RISK", amountUsd: 950, tokenIdx: 5 },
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

  return (
    <div className="rounded-2xl border border-white/15 bg-surface p-5 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-armed" aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight text-ink">
              Interactive KALIBR-1 Risk Simulator
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Zero wallet gate · Live BigInt Equation 1 cap calculation
          </p>
        </div>
        <LaneBadge lane={simulation.evalRes.lane} />
      </div>

      {/* Preset Selector Pills */}
      <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {(Object.keys(PRESETS) as PresetId[]).map((key) => {
          const item = PRESETS[key];
          const active = preset === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={cn(
                "rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors duration-100",
                active
                  ? "border-armed/45 bg-armed/10 text-ink"
                  : "border-white/10 bg-canvas/50 text-ink-secondary hover:border-white/20 hover:text-ink"
              )}
            >
              <span className="block truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Spend Cap Readout + Sliders */}
      <div className="mt-4 rounded-xl border border-white/10 bg-inset p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
              Dynamic Spend Cap S_max(t)
            </span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <FormattedNumber
                value={simulation.sMaxUsd}
                type="fiat_value"
                context="detailed"
                className="text-2xl font-semibold text-ink"
              />
              <span className="font-mono text-xs text-ink-muted">
                / hr ceiling ${policy.hardCapHourlyUsd.toLocaleString()}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
              Proposed Bot Trade
            </span>
            <div className="mt-0.5 font-mono tnum text-base font-medium text-ink">
              ${selected.amountUsd.toLocaleString()} → {selected.symbol}
            </div>
          </div>
        </div>

        {/* Sliders */}
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="sandbox-vol" className="text-ink-secondary">
                Realized Volatility (σₜ)
              </label>
              <span className="font-mono tnum text-ink">{volatilityBps} bps</span>
            </div>
            <input
              id="sandbox-vol"
              type="range"
              min={100}
              max={1500}
              step={20}
              value={volatilityBps}
              onChange={(e) => setVolatilityBps(Number(e.target.value))}
              className="mt-1.5 w-full accent-emerald-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs">
              <label htmlFor="sandbox-unc" className="text-ink-secondary">
                AI Uncertainty (εₜ)
              </label>
              <span className="font-mono tnum text-ink">{uncertaintyBps} bps</span>
            </div>
            <input
              id="sandbox-unc"
              type="range"
              min={0}
              max={1500}
              step={20}
              value={uncertaintyBps}
              onChange={(e) => setUncertaintyBps(Number(e.target.value))}
              className="mt-1.5 w-full accent-violet-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Verdict Box */}
      <div
        className={cn(
          "mt-4 flex items-start gap-3 rounded-xl border p-3.5 text-xs",
          simulation.evalRes.allowedAutonomously &&
            "border-armed/30 bg-armed/10 text-ink",
          simulation.evalRes.lane === "PASSKEY_OVERRIDE" &&
            "border-passkey/35 bg-passkey/10 text-ink",
          simulation.evalRes.lane === "BLOCKED" &&
            "border-blocked/35 bg-blocked/10 text-ink"
        )}
      >
        {simulation.evalRes.allowedAutonomously ? (
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-armed" aria-hidden="true" />
        ) : simulation.evalRes.lane === "PASSKEY_OVERRIDE" ? (
          <Fingerprint className="mt-0.5 h-4 w-4 shrink-0 text-passkey" aria-hidden="true" />
        ) : (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blocked" aria-hidden="true" />
        )}
        <div className="flex-1">
          {simulation.evalRes.errorCode ? (
            <div className="font-mono text-[11px] font-semibold">
              {simulation.evalRes.errorCode}
            </div>
          ) : null}
          <p className="text-ink-secondary leading-relaxed">{simulation.evalRes.reason}</p>
        </div>
        <Link
          href="/firewall"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-canvas/70 px-2.5 py-1.5 font-mono text-[11px] text-ink hover:border-white/30"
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

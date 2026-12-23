"use client";

import { useMemo } from "react";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { quoteBigIntToNumber } from "@/lib/format-number";
import { computeDynamicSpendCap } from "@/lib/kalibr-math";

export function KalibrPolicyPanel() {
  const { policy, updatePolicy, tier, derivedMetrics } = useAegis();

  const curvePoints = useMemo(() => {
    const vols = [150, 300, 450, 600, 800, 1050, 1300];
    const caps = vols.map((v) =>
      quoteBigIntToNumber(
        computeDynamicSpendCap({
          sBaseQuote: BigInt(policy.sBaseUsd) * 1_000_000n,
          sFloorQuote: BigInt(policy.sFloorUsd) * 1_000_000n,
          sHardCapQuote: BigInt(policy.hardCapHourlyUsd) * 1_000_000n,
          uncertaintyBps: BigInt(derivedMetrics.liveUncertaintyBps),
          realizedVolBps: BigInt(v),
          sigmaRefBps: 450n,
          tier,
        })
      )
    );
    const maxCap = Math.max(...caps, 1);
    const points = caps
      .map((c, idx) => {
        const x = (idx / (caps.length - 1)) * 280 + 10;
        const y = 84 - (c / maxCap) * 68;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    return { vols, caps, points };
  }, [derivedMetrics.liveUncertaintyBps, policy, tier]);

  return (
    <section className="rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-armed" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">
              KALIBR-1 Quantitative Policy Bounds
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            Equation 1 dynamic spend cap & token safety thresholds enforced on-chain
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-inset px-3 py-1.5 text-right">
          <div className="text-[10px] font-mono uppercase text-ink-muted">
            Effective S_max(t)
          </div>
          <FormattedNumber
            value={derivedMetrics.sMaxUsd}
            type="fiat_value"
            context="detailed"
            className="text-base font-semibold text-armed"
          />
        </div>
      </div>

      {/* Equation 1 Curve Preview */}
      <div className="mt-4 rounded-xl border border-white/10 bg-inset p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-ink-secondary">
            S_max(t) Sensitivity vs Volatility (σₜ = 150 → 1,300 bps)
          </span>
          <span className="font-mono text-[11px] text-ink-muted">
            Floor-Rounded BigInt
          </span>
        </div>
        <svg viewBox="0 0 300 96" className="mt-2 h-24 w-full overflow-visible">
          <line
            x1="10"
            y1="84"
            x2="290"
            y2="84"
            stroke="rgba(148,163,184,0.16)"
            strokeWidth="1"
          />
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={curvePoints.points}
          />
        </svg>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-ink-muted">
          <span>Calm (150 bps): ${Math.round(curvePoints.caps[0] ?? 0).toLocaleString()}</span>
          <span>Ref (450 bps): ${Math.round(curvePoints.caps[2] ?? 0).toLocaleString()}</span>
          <span>Crash (1300 bps): ${Math.round(curvePoints.caps[6] ?? 0).toLocaleString()}</span>
        </div>
      </div>

      {/* Controls Grid */}
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex justify-between text-xs">
            <label htmlFor="pol-base" className="text-ink-secondary">
              Base Spend Budget (S_base)
            </label>
            <span className="font-mono tnum text-ink">
              ${policy.sBaseUsd.toLocaleString()}
            </span>
          </div>
          <input
            id="pol-base"
            type="range"
            min={500}
            max={15_000}
            step={250}
            value={policy.sBaseUsd}
            onChange={(e) => updatePolicy({ sBaseUsd: Number(e.target.value) })}
            className="mt-1.5 w-full accent-emerald-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <label htmlFor="pol-hardcap" className="text-ink-secondary">
              Immutable Hourly Hard Cap
            </label>
            <span className="font-mono tnum text-ink">
              ${policy.hardCapHourlyUsd.toLocaleString()}
            </span>
          </div>
          <input
            id="pol-hardcap"
            type="range"
            min={1_000}
            max={50_000}
            step={500}
            value={policy.hardCapHourlyUsd}
            onChange={(e) => updatePolicy({ hardCapHourlyUsd: Number(e.target.value) })}
            className="mt-1.5 w-full accent-violet-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <label htmlFor="pol-dd" className="text-ink-secondary">
              Max 24h Drawdown Kill-Switch
            </label>
            <span className="font-mono tnum text-ink">
              {(policy.maxDrawdownBps / 100).toFixed(2)}% ({policy.maxDrawdownBps} bps)
            </span>
          </div>
          <input
            id="pol-dd"
            type="range"
            min={100}
            max={1_000}
            step={25}
            value={policy.maxDrawdownBps}
            onChange={(e) => updatePolicy({ maxDrawdownBps: Number(e.target.value) })}
            className="mt-1.5 w-full accent-amber-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <label htmlFor="pol-liq" className="text-ink-secondary">
              Min Pool Liquidity (Deep Risk)
            </label>
            <span className="font-mono tnum text-ink">
              ${(policy.minPoolLiquidityUsd / 1_000).toFixed(0)}K
            </span>
          </div>
          <input
            id="pol-liq"
            type="range"
            min={50_000}
            max={1_000_000}
            step={25_000}
            value={policy.minPoolLiquidityUsd}
            onChange={(e) => updatePolicy({ minPoolLiquidityUsd: Number(e.target.value) })}
            className="mt-1.5 w-full accent-emerald-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Block Mint / Freeze Policy Toggle */}
      <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-inset px-4 py-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 text-armed shrink-0" aria-hidden="true" />
          <div>
            <div className="text-xs font-medium text-ink">
              Auto-Escalate Active Mint / Freeze Authority
            </div>
            <div className="text-[11px] text-ink-secondary">
              Forces Passkey co-sign if target SPL token retains mint or freeze authority.
            </div>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={policy.blockMintFreeze}
          onClick={() => updatePolicy({ blockMintFreeze: !policy.blockMintFreeze })}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
            policy.blockMintFreeze ? "bg-armed" : "bg-white/15"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-canvas transition-transform duration-150 ${
              policy.blockMintFreeze ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>
    </section>
  );
}

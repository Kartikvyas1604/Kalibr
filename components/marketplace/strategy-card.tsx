"use client";

import { ArrowUpRight, CheckCircle2, ShieldCheck, Zap } from "lucide-react";
import { FormattedNumber } from "@/components/ui/formatted-number";
import type { StrategyProfile } from "@/lib/aegis-types";
import { cn, truncateAddress } from "@/lib/utils";

interface StrategyCardProps {
  strategy: StrategyProfile;
  isAuthorized: boolean;
  onDelegateClick: (strategy: StrategyProfile) => void;
}

export function StrategyCard({
  strategy,
  isAuthorized,
  onDelegateClick,
}: StrategyCardProps) {
  const min = Math.min(...strategy.sparkline30d);
  const max = Math.max(...strategy.sparkline30d);
  const range = max - min || 1;
  const pts = strategy.sparkline30d
    .map((val, idx) => {
      const x = (idx / Math.max(1, strategy.sparkline30d.length - 1)) * 220;
      const y = 52 - ((val - min) / range) * 44;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const feePct = strategy.performanceFeeBps / 100;
  const isFastOnly = strategy.laneScope === "Fast Lane Only";

  return (
    <article className="flex flex-col rounded-2xl border border-white/10 bg-surface p-5 transition-colors duration-150 hover:border-white/20">
      {/* Top Meta */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-white/10 bg-inset px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-secondary">
              {strategy.category}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px]",
                isFastOnly
                  ? "border-armed/30 bg-armed/10 text-armed"
                  : "border-passkey/30 bg-passkey/10 text-passkey"
              )}
            >
              {isFastOnly ? (
                <Zap className="h-2.5 w-2.5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-2.5 w-2.5" aria-hidden="true" />
              )}
              {strategy.laneScope}
            </span>
          </div>

          <h2 className="mt-2.5 text-base font-semibold tracking-tight text-ink">
            {strategy.name}
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
            <span className="font-mono text-ink-secondary">{strategy.handle}</span>
            <span>·</span>
            <span className="font-mono">{truncateAddress(strategy.delegatePubkey, 4)}</span>
          </div>
        </div>

        <div className="text-right">
          <FormattedNumber
            value={strategy.realized30dPnlPct}
            type="percent"
            signed
            className="text-xl font-semibold text-armed"
          />
          <div className="text-[11px] text-ink-muted">30d Verified PnL</div>
        </div>
      </div>

      {/* 30d Realized Equity Sparkline */}
      <div className="mt-4 rounded-xl border border-white/10 bg-inset px-3 py-2.5">
        <div className="flex items-center justify-between text-[10px] font-mono text-ink-muted">
          <span>On-Chain Verified Equity Curve</span>
          <span>{strategy.verifiedExecutions.toLocaleString()} swaps</span>
        </div>
        <svg viewBox="0 0 220 56" className="mt-1.5 h-14 w-full overflow-visible">
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pts}
          />
        </svg>
      </div>

      <p className="mt-3.5 text-xs leading-relaxed text-ink-secondary">
        {strategy.description}
      </p>

      {/* Metrics Row */}
      <div className="mt-4 grid grid-cols-4 gap-2 border-y border-white/10 py-3 text-center">
        <div>
          <div className="font-mono tnum text-xs font-semibold text-ink">
            {strategy.sharpeRatio.toFixed(2)}
          </div>
          <div className="text-[10px] text-ink-muted">Sharpe</div>
        </div>
        <div>
          <FormattedNumber
            value={strategy.maxDrawdownPct}
            type="percent"
            className="text-xs font-semibold text-ink"
          />
          <div className="text-[10px] text-ink-muted">Max DD</div>
        </div>
        <div>
          <FormattedNumber
            value={strategy.guardedTvlUsd}
            type="fiat_value"
            context="compact"
            className="text-xs font-semibold text-ink"
          />
          <div className="text-[10px] text-ink-muted">Guarded TVL</div>
        </div>
        <div>
          <div className="font-mono tnum text-xs font-semibold text-ink">
            {feePct.toFixed(0)}%
          </div>
          <div className="text-[10px] text-ink-muted">HWM Fee</div>
        </div>
      </div>

      {/* Allowed Mints + CTA */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {strategy.allowedMints.map((m) => (
            <span
              key={m}
              className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary"
            >
              {m}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onDelegateClick(strategy)}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors duration-100",
            isAuthorized
              ? "border border-armed/35 bg-armed/15 text-armed hover:bg-armed/25"
              : "bg-armed text-canvas hover:brightness-110"
          )}
        >
          {isAuthorized ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Authorized</span>
            </>
          ) : (
            <>
              <span>Delegate With Guardrails</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          )}
        </button>
      </div>
    </article>
  );
}

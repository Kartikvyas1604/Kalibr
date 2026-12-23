"use client";

import { motion } from "framer-motion";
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
    <article className="flex flex-col rounded-2xl border border-white/12 bg-[#0A0A0A] p-5 transition-colors duration-150 hover:border-white/30">
      {/* Top Meta */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-white/12 bg-black px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#A3A3A3]">
              {strategy.category}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px]",
                isFastOnly
                  ? "border-white/25 bg-white/10 text-white"
                  : "border-white/15 bg-black text-[#D4D4D4]"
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

          <h2 className="mt-2.5 text-base font-semibold tracking-tight text-white">
            {strategy.name}
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#737373]">
            <span className="font-mono text-[#A3A3A3]">{strategy.handle}</span>
            <span>·</span>
            <span className="font-mono">{truncateAddress(strategy.delegatePubkey, 4)}</span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <FormattedNumber
            value={strategy.realized30dPnlPct}
            type="percent"
            signed
            className="text-xl font-semibold text-white"
          />
          <div className="text-[11px] text-[#737373]">30d Verified PnL</div>
        </div>
      </div>

      {/* 30d Realized Equity Sparkline */}
      <div className="mt-4 rounded-xl border border-white/10 bg-[#050505] px-3 py-2.5">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#737373]">
          <span>On-Chain Verified Equity Curve</span>
          <span>{strategy.verifiedExecutions.toLocaleString()} swaps</span>
        </div>
        <svg
          viewBox="0 0 220 56"
          preserveAspectRatio="none"
          className="mt-1.5 h-14 w-full overflow-visible"
        >
          <motion.polyline
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={pts}
          />
        </svg>
      </div>

      <p className="mt-3.5 text-xs leading-relaxed text-[#A3A3A3]">
        {strategy.description}
      </p>

      {/* Metrics Row */}
      <div className="mt-4 grid grid-cols-4 gap-2 border-y border-white/10 py-3 text-center">
        <div>
          <div className="font-mono tnum text-xs font-semibold text-white">
            {strategy.sharpeRatio.toFixed(2)}
          </div>
          <div className="text-[10px] text-[#737373]">Sharpe</div>
        </div>
        <div>
          <FormattedNumber
            value={strategy.maxDrawdownPct}
            type="percent"
            className="text-xs font-semibold text-white"
          />
          <div className="text-[10px] text-[#737373]">Max DD</div>
        </div>
        <div>
          <FormattedNumber
            value={strategy.guardedTvlUsd}
            type="fiat_value"
            context="compact"
            className="text-xs font-semibold text-white"
          />
          <div className="text-[10px] text-[#737373]">Guarded TVL</div>
        </div>
        <div>
          <div className="font-mono tnum text-xs font-semibold text-white">
            {feePct.toFixed(0)}%
          </div>
          <div className="text-[10px] text-[#737373]">HWM Fee</div>
        </div>
      </div>

      {/* Allowed Mints + CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1">
          {strategy.allowedMints.map((m) => (
            <span
              key={m}
              className="rounded border border-white/10 bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#A3A3A3]"
            >
              {m}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onDelegateClick(strategy)}
          className={cn(
            "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-all duration-100 active:scale-[0.98]",
            isAuthorized
              ? "border border-white/30 bg-[#141414] text-white hover:bg-white hover:text-black"
              : "bg-white text-black hover:bg-[#E5E5E5]"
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

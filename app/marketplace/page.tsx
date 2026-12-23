"use client";

import { useMemo, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { DelegateDrawer } from "@/components/marketplace/delegate-drawer";
import { StrategyCard } from "@/components/marketplace/strategy-card";
import { useAegis } from "@/components/providers/aegis-provider";
import { StaggerItem } from "@/components/ui/motion-primitives";
import { VERIFIED_STRATEGIES } from "@/lib/aegis-data";
import type { StrategyProfile } from "@/lib/aegis-types";
import { cn } from "@/lib/utils";

type CategoryFilter = "All" | StrategyProfile["category"];
type SortKey = "pnl" | "sharpe" | "drawdown" | "tvl";

export default function MarketplacePage() {
  const { delegates } = useAegis();
  const [category, setCategory] = useState<CategoryFilter>("All");
  const [fastLaneOnly, setFastLaneOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("pnl");
  const [selectedStrategy, setSelectedStrategy] = useState<StrategyProfile | null>(null);

  const authorizedIds = useMemo(
    () => new Set(delegates.filter((d) => d.status === "ACTIVE").map((d) => d.strategyId)),
    [delegates]
  );

  const filtered = useMemo(() => {
    const list = VERIFIED_STRATEGIES.filter((s) => {
      if (category !== "All" && s.category !== category) return false;
      if (fastLaneOnly && s.laneScope !== "Fast Lane Only") return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "pnl") return b.realized30dPnlPct - a.realized30dPnlPct;
      if (sortBy === "sharpe") return b.sharpeRatio - a.sharpeRatio;
      if (sortBy === "drawdown") return a.maxDrawdownPct - b.maxDrawdownPct;
      return b.guardedTvlUsd - a.guardedTvlUsd;
    });
  }, [category, fastLaneOnly, sortBy]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-armed">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>FR-05 · On-Chain Indexed Strategy Hub</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Verified AI & Quant Strategies
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Zero self-reported PnL. Subscribe your Smart Vault in 1 click under strict{" "}
            <span className="font-mono text-ink">KALIBR-1</span> caps and HWM fee splits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort-strategies" className="text-xs text-ink-muted">
            Sort
          </label>
          <select
            id="sort-strategies"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="h-9 rounded-xl border border-white/15 bg-surface px-3 text-xs font-medium text-ink"
          >
            <option value="pnl">30d Realized PnL</option>
            <option value="sharpe">Sharpe Ratio</option>
            <option value="drawdown">Lowest Drawdown</option>
            <option value="tvl">Guarded TVL</option>
          </select>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            ["All", "Momentum", "Delta-Neutral", "Mean Reversion", "Liquidity Sniper"] as const
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "h-8 rounded-lg px-3 text-xs font-medium transition-colors duration-100",
                category === cat
                  ? "bg-elevated text-ink"
                  : "text-ink-secondary hover:bg-white/5 hover:text-ink"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFastLaneOnly((prev) => !prev)}
          className={cn(
            "h-8 rounded-lg border px-3 font-mono text-xs transition-colors duration-100",
            fastLaneOnly
              ? "border-armed/40 bg-armed/15 text-armed"
              : "border-white/10 bg-inset text-ink-secondary hover:text-ink"
          )}
        >
          Fast Lane Only
        </button>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-surface p-12 text-center">
          <p className="text-sm text-ink-secondary">
            No strategies match these filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("All");
              setFastLaneOnly(false);
            }}
            className="mt-3 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-ink hover:bg-white/5"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((strategy, idx) => (
            <StaggerItem key={strategy.id} index={idx}>
              <StrategyCard
                strategy={strategy}
                isAuthorized={authorizedIds.has(strategy.id)}
                onDelegateClick={setSelectedStrategy}
              />
            </StaggerItem>
          ))}
        </div>
      )}

      <DelegateDrawer
        strategy={selectedStrategy}
        onClose={() => setSelectedStrategy(null)}
      />
    </div>
  );
}

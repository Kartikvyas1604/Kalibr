"use client";

import Link from "next/link";
import { Bot, Plus, ShieldOff } from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { cn, truncateAddress } from "@/lib/utils";

export function DelegateManager() {
  const { delegates, revokeDelegate } = useAegis();

  const activeCount = delegates.filter((d) => d.status === "ACTIVE").length;

  return (
    <section className="rounded-2xl border border-white/10 bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-armed" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-ink">
              Authorized Delegate Bots ({activeCount}/4)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            FR-03 · Scoped trade-only delegates. Zero withdrawal authority.
          </p>
        </div>
        <Link
          href="/marketplace"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-elevated px-3 text-xs font-medium text-ink hover:border-white/25"
        >
          <Plus className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
          <span>Add Strategy</span>
        </Link>
      </div>

      {delegates.length === 0 ? (
        <div className="py-10 text-center text-sm text-ink-secondary">
          No delegates authorized yet. Browse verified quant strategies in the Marketplace.
        </div>
      ) : (
        <div className="mt-4 space-y-2.5">
          {delegates.map((del) => {
            const active = del.status === "ACTIVE";
            return (
              <div
                key={del.id}
                className={cn(
                  "flex flex-wrap items-center justify-between gap-4 rounded-xl border px-4 py-3",
                  active
                    ? "border-white/10 bg-inset"
                    : "border-white/5 bg-canvas/40 opacity-55"
                )}
              >
                <div className="min-w-[200px]">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-ink">{del.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
                        active
                          ? "bg-armed/15 text-armed"
                          : "bg-blocked/15 text-blocked"
                      )}
                    >
                      {del.status}
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                    {truncateAddress(del.pubkey, 6)} · {del.tradesExecuted} verified swaps
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <FormattedNumber
                      value={del.hourlySubCapUsd}
                      type="fiat_value"
                      className="text-sm font-medium text-ink"
                    />
                    <div className="text-[10px] text-ink-muted">Hourly Sub-Cap</div>
                  </div>

                  {active ? (
                    <button
                      type="button"
                      onClick={() => revokeDelegate(del.id)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blocked/30 bg-blocked/10 px-3 text-xs font-medium text-blocked transition-colors duration-100 hover:bg-blocked/20"
                    >
                      <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Revoke</span>
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

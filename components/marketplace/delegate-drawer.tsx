"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Shield, ShieldCheck, X } from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import type { StrategyProfile } from "@/lib/aegis-types";
import { quoteBigIntToNumber } from "@/lib/format-number";
import { computePerformanceFee } from "@/lib/kalibr-math";
import { truncateAddress } from "@/lib/utils";

interface DelegateDrawerProps {
  strategy: StrategyProfile | null;
  onClose: () => void;
}

export function DelegateDrawer({ strategy, onClose }: DelegateDrawerProps) {
  const { policy, authorizeStrategyDelegate } = useAegis();
  const [subCapUsd, setSubCapUsd] = useState(2_500);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (strategy) {
      setSubCapUsd(Math.min(strategy.suggestedSubCapUsd, policy.hardCapHourlyUsd));
      setSaved(false);
    }
  }, [strategy, policy.hardCapHourlyUsd]);

  useEffect(() => {
    if (!strategy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [strategy, onClose]);

  const sampleProfitUsd = 2_000;
  const feeBreakdown = strategy
    ? computePerformanceFee(
        BigInt(12_000) * 1_000_000n,
        BigInt(10_000) * 1_000_000n,
        BigInt(strategy.performanceFeeBps)
      )
    : null;

  const handleAuthorize = () => {
    if (!strategy) return;
    authorizeStrategyDelegate(strategy, subCapUsd);
    setSaved(true);
  };

  return (
    <AnimatePresence>
      {strategy ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Delegate guardrails for ${strategy.name}`}
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-canvas/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", visualDuration: 0.3, bounce: 0.08 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/15 bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-armed">
                  Non-Custodial Delegation
                </span>
                <h2 className="text-base font-semibold text-ink">{strategy.name}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close delegation drawer"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-ink-secondary hover:bg-white/5 hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Cryptographic Guarantee */}
              <div className="rounded-xl border border-armed/30 bg-armed/10 p-3.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-armed">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Trade-Only Authority (Zero Withdrawal)</span>
                </div>
                <p className="mt-1 text-ink-secondary leading-relaxed">
                  Delegate key{" "}
                  <span className="font-mono text-ink">
                    {truncateAddress(strategy.delegatePubkey, 6)}
                  </span>{" "}
                  can only construct atomic swaps returning tokens to your Vault PDA.
                </p>
              </div>

              {/* Sub-cap slider */}
              <div className="rounded-xl border border-white/10 bg-inset p-4">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="delegate-subcap" className="font-medium text-ink">
                    Delegate Hourly Spend Sub-Cap
                  </label>
                  <FormattedNumber
                    value={subCapUsd}
                    type="fiat_value"
                    context="detailed"
                    className="text-sm font-semibold text-armed"
                  />
                </div>
                <input
                  id="delegate-subcap"
                  type="range"
                  min={500}
                  max={policy.hardCapHourlyUsd}
                  step={250}
                  value={subCapUsd}
                  onChange={(e) => setSubCapUsd(Number(e.target.value))}
                  className="mt-3 w-full accent-emerald-500 cursor-pointer"
                />
                <div className="mt-1.5 flex justify-between font-mono text-[10px] text-ink-muted">
                  <span>Min $500</span>
                  <span>Vault Hard Cap ${policy.hardCapHourlyUsd.toLocaleString()}</span>
                </div>
              </div>

              {/* Equation 4 Fee Split Preview */}
              {feeBreakdown ? (
                <div className="rounded-xl border border-white/10 bg-inset p-4 text-xs">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Equation 4 · High-Water Mark Fee Split
                  </div>
                  <p className="mt-1 text-ink-secondary">
                    Fee ({(strategy.performanceFeeBps / 100).toFixed(0)}%) accrues strictly
                    on new realized profit above Strategy HWM. Example on +$
                    {sampleProfitUsd.toLocaleString()} new profit:
                  </p>
                  <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 font-mono">
                    <div className="flex justify-between">
                      <span className="text-ink-secondary">Creator (75% of fee)</span>
                      <FormattedNumber
                        value={quoteBigIntToNumber(feeBreakdown.creatorFeeQuote)}
                        type="fiat_value"
                        context="detailed"
                        className="text-ink"
                      />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink-secondary">Aegis Treasury (25%)</span>
                      <FormattedNumber
                        value={quoteBigIntToNumber(feeBreakdown.protocolFeeQuote)}
                        type="fiat_value"
                        context="detailed"
                        className="text-ink"
                      />
                    </div>
                    <div className="flex justify-between font-semibold text-armed">
                      <span>Your Vault Retains</span>
                      <FormattedNumber
                        value={
                          sampleProfitUsd - quoteBigIntToNumber(feeBreakdown.totalFeeQuote)
                        }
                        type="fiat_value"
                        context="detailed"
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="rounded-xl border border-white/10 bg-inset p-3.5 text-xs text-ink-secondary">
                <div className="font-medium text-ink">Risk Posture Summary</div>
                <p className="mt-1 leading-relaxed">{strategy.riskSummary}</p>
              </div>
            </div>

            <div className="border-t border-white/10 p-5 space-y-2.5">
              {saved ? (
                <div className="flex items-center justify-between rounded-xl border border-armed/35 bg-armed/10 px-4 py-2.5 text-xs text-armed">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Delegate authorized in Vault
                  </span>
                  <Link href="/vault" className="font-mono underline underline-offset-2">
                    Manage →
                  </Link>
                </div>
              ) : null}

              <button
                type="button"
                onClick={handleAuthorize}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-armed px-4 text-sm font-semibold text-canvas transition-transform duration-100 hover:brightness-110 active:translate-y-px"
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>
                  {saved ? "Update Sub-Cap Guardrail" : "Authorize Delegate With Guardrails"}
                </span>
              </button>
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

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

function DelegateDrawerBody({
  strategy,
  onClose,
}: {
  strategy: StrategyProfile;
  onClose: () => void;
}) {
  const { policy, authorizeStrategyDelegate } = useAegis();
  const [subCapUsd, setSubCapUsd] = useState(() =>
    Math.min(strategy.suggestedSubCapUsd, policy.hardCapHourlyUsd)
  );
  const [saved, setSaved] = useState(false);

  const sampleProfitUsd = 2_000;
  const feeBreakdown = computePerformanceFee(
    BigInt(12_000) * 1_000_000n,
    BigInt(10_000) * 1_000_000n,
    BigInt(strategy.performanceFeeBps)
  );

  const handleAuthorize = () => {
    authorizeStrategyDelegate(strategy, subCapUsd);
    setSaved(true);
  };

  return (
    <motion.aside
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", visualDuration: 0.28, bounce: 0.06 }}
      className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#0A0A0A] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/12 px-5 py-4">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">
            Non-Custodial Delegation
          </span>
          <h2 className="text-base font-semibold text-white">{strategy.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close delegation drawer"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 text-[#A3A3A3] hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <div className="rounded-xl border border-white/25 bg-white/[0.04] p-3.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Trade-Only Authority (Zero Withdrawal)</span>
          </div>
          <p className="mt-1 text-[#A3A3A3] leading-relaxed">
            Delegate key{" "}
            <span className="font-mono text-white">
              {truncateAddress(strategy.delegatePubkey, 6)}
            </span>{" "}
            can only construct atomic swaps returning tokens to your Kalibr Vault PDA.
          </p>
        </div>

        <div className="rounded-xl border border-white/12 bg-[#050505] p-4">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="delegate-subcap" className="font-medium text-white">
              Delegate Hourly Spend Sub-Cap
            </label>
            <FormattedNumber
              value={subCapUsd}
              type="fiat_value"
              context="detailed"
              className="text-sm font-semibold text-white"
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
            className="kalibr-range mt-3 w-full"
          />
          <div className="mt-2 flex justify-between font-mono text-[10px] text-[#737373]">
            <span>Min $500</span>
            <span>Vault Hard Cap ${policy.hardCapHourlyUsd.toLocaleString()}</span>
          </div>
        </div>

        <div className="rounded-xl border border-white/12 bg-[#050505] p-4 text-xs">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#737373]">
            Equation 4 · High-Water Mark Fee Split
          </div>
          <p className="mt-1 text-[#A3A3A3]">
            Fee ({(strategy.performanceFeeBps / 100).toFixed(0)}%) accrues strictly on new
            realized profit above Strategy HWM. Example on +${sampleProfitUsd.toLocaleString()} new
            profit:
          </p>
          <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 font-mono">
            <div className="flex justify-between">
              <span className="text-[#A3A3A3]">Creator (75% of fee)</span>
              <FormattedNumber
                value={quoteBigIntToNumber(feeBreakdown.creatorFeeQuote)}
                type="fiat_value"
                context="detailed"
                className="text-white"
              />
            </div>
            <div className="flex justify-between">
              <span className="text-[#A3A3A3]">Kalibr Treasury (25%)</span>
              <FormattedNumber
                value={quoteBigIntToNumber(feeBreakdown.protocolFeeQuote)}
                type="fiat_value"
                context="detailed"
                className="text-white"
              />
            </div>
            <div className="flex justify-between font-semibold text-white">
              <span>Your Vault Retains</span>
              <FormattedNumber
                value={sampleProfitUsd - quoteBigIntToNumber(feeBreakdown.totalFeeQuote)}
                type="fiat_value"
                context="detailed"
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/12 bg-[#050505] p-3.5 text-xs text-[#A3A3A3]">
          <div className="font-medium text-white">Risk Posture Summary</div>
          <p className="mt-1 leading-relaxed">{strategy.riskSummary}</p>
        </div>
      </div>

      <div className="border-t border-white/12 p-5 space-y-2.5">
        {saved ? (
          <div className="flex items-center justify-between rounded-xl border border-white/30 bg-white/[0.06] px-4 py-2.5 text-xs text-white">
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
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black transition-all duration-100 hover:bg-[#E5E5E5] active:scale-[0.98]"
        >
          <Shield className="h-4 w-4" aria-hidden="true" />
          <span>
            {saved ? "Update Sub-Cap Guardrail" : "Authorize Delegate With Guardrails"}
          </span>
        </button>
      </div>
    </motion.aside>
  );
}

export function DelegateDrawer({ strategy, onClose }: DelegateDrawerProps) {
  useEffect(() => {
    if (!strategy) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [strategy, onClose]);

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
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />

          <DelegateDrawerBody key={strategy.id} strategy={strategy} onClose={onClose} />
        </div>
      ) : null}
    </AnimatePresence>
  );
}

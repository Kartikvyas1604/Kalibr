"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Fingerprint,
  Flame,
  ShieldAlert,
} from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { StaggerItem } from "@/components/ui/motion-primitives";
import { VaultModeBadge } from "@/components/ui/status-badge";
import { DelegateManager } from "@/components/vault/delegate-manager";
import { KalibrPolicyPanel } from "@/components/vault/kalibr-policy-panel";
import { PasskeyOnboarding } from "@/components/vault/passkey-onboarding";
import { cn } from "@/lib/utils";

export default function VaultPage() {
  const {
    vault,
    policy,
    derivedMetrics,
    fundVault,
    withdrawOwnerDirect,
    setVaultMode,
    simulateDrawdownShock,
    unlockWithPasskey,
  } = useAegis();

  const [fundAmount, setFundAmount] = useState("2500");
  const [withdrawAmount, setWithdrawAmount] = useState("1000");

  const drawdownPct = derivedMetrics.drawdownBps / 100;
  const maxDrawdownPct = policy.maxDrawdownBps / 100;
  const drawdownRatio = Math.min(
    100,
    (derivedMetrics.drawdownBps / Math.max(1, policy.maxDrawdownBps)) * 100
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Page Title & Live Vault Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white">
            Kalibr{" "}
            <span className="font-display italic font-normal text-[#D4D4D4]">
              Smart Vault
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#A3A3A3]">
            Non-custodial PDA protected by WebAuthn secp256r1 and KALIBR-1 drawdown kill-switches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <VaultModeBadge mode={vault.vaultMode} />
          <div className="inline-flex rounded-xl border border-white/15 bg-[#0A0A0A] p-1">
            {(["ARMED", "REDUCE_ONLY", "PAUSED"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setVaultMode(mode)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium transition-colors duration-100",
                  vault.vaultMode === mode
                    ? "bg-white text-black"
                    : "text-[#737373] hover:text-white"
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem index={0}>
          <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-5">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#737373]">
              Vault Equity (USDC Eq.)
            </div>
            <div className="mt-2">
              <FormattedNumber
                value={vault.equityUsd}
                type="fiat_value"
                context="detailed"
                copyable
                className="text-2xl font-semibold text-white"
              />
            </div>
            <div className="mt-1 text-xs text-[#A3A3A3]">
              24h HWM:{" "}
              <FormattedNumber
                value={vault.hwm24hUsd}
                type="fiat_value"
                context="detailed"
                className="text-white"
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem index={1}>
          <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-5">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#737373]">
              Dynamic S_max(t) Cap
            </div>
            <div className="mt-2">
              <FormattedNumber
                value={derivedMetrics.sMaxUsd}
                type="fiat_value"
                context="detailed"
                className="text-2xl font-semibold text-white"
              />
            </div>
            <div className="mt-1 text-xs text-[#A3A3A3]">
              Hourly used:{" "}
              <FormattedNumber
                value={vault.rollingHourlySpentUsd}
                type="fiat_value"
                className="text-white"
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem index={2}>
          <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#737373]">
                Intraday Drawdown
              </span>
              <span className="font-mono text-[11px] text-[#737373]">
                Max {maxDrawdownPct.toFixed(2)}%
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <FormattedNumber
                value={drawdownPct}
                type="percent"
                className="text-2xl font-semibold text-white"
              />
              <span className="font-mono text-xs text-[#737373]">
                ({derivedMetrics.drawdownBps} bps)
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <motion.div
                className="h-full rounded-full bg-white"
                animate={{ width: `${drawdownRatio}%` }}
                transition={{ type: "spring", stiffness: 280, damping: 28 }}
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem index={3}>
          <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-5">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#737373]">
              Anti-Replay Nonce
            </div>
            <div className="mt-2 font-mono tnum text-2xl font-semibold text-white">
              #{vault.nonce}
            </div>
            <div className="mt-1 text-xs text-[#A3A3A3]">
              {vault.passkeyBound
                ? "Passkey secp256r1 bound"
                : "Passkey not bound yet"}
            </div>
          </div>
        </StaggerItem>
      </div>

      {/* Kill-Switch Interactive Drill + Deposit / Owner Emergency Withdraw */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
              <Flame className="h-4 w-4 text-white" aria-hidden="true" />
              Equation 2 Kill-Switch Drill
            </span>
            <span className="font-mono text-[11px] text-[#737373]">
              Trips at {policy.maxDrawdownBps} bps
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#A3A3A3] leading-relaxed">
            Test intraday drawdown protection: dropping equity past{" "}
            <span className="font-mono text-white">{maxDrawdownPct.toFixed(2)}%</span>{" "}
            atomically switches the vault to{" "}
            <span className="font-mono text-white">REDUCE_ONLY</span>.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => simulateDrawdownShock(3.5)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-dashed border-white/40 bg-black px-4 text-xs font-medium text-white transition-colors duration-100 hover:bg-white hover:text-black"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simulate -3.5% Flash Crash</span>
            </button>

            <button
              type="button"
              onClick={unlockWithPasskey}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-black transition-all duration-100 hover:bg-[#E5E5E5] active:scale-[0.98]"
            >
              <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset HWM & Unlock (Passkey)</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-5 lg:col-span-6">
          <div className="text-sm font-semibold text-white">
            Vault Capital & Tier-3 Owner Direct Exit
          </div>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Owner can always deposit or withdraw 100% directly on-chain, regardless of oracle state.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex gap-2">
              <label htmlFor="fund-usd" className="sr-only">
                Deposit USDC amount
              </label>
              <input
                id="fund-usd"
                type="number"
                min={10}
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
                className="h-10 w-full min-w-0 rounded-xl border border-white/15 bg-black px-3 font-mono tnum text-xs text-white"
              />
              <button
                type="button"
                onClick={() => fundVault(Number(fundAmount) || 0)}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-black transition-colors duration-100 hover:bg-[#E5E5E5]"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Deposit</span>
              </button>
            </div>

            <div className="flex gap-2">
              <label htmlFor="withdraw-usd" className="sr-only">
                Withdraw USDC amount
              </label>
              <input
                id="withdraw-usd"
                type="number"
                min={10}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="h-10 w-full min-w-0 rounded-xl border border-white/15 bg-black px-3 font-mono tnum text-xs text-white"
              />
              <button
                type="button"
                onClick={() => withdrawOwnerDirect(Number(withdrawAmount) || 0)}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-[#141414] px-3.5 text-xs font-medium text-white transition-colors duration-100 hover:bg-white hover:text-black"
              >
                <ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Withdraw</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3-Step Onboarding */}
      <PasskeyOnboarding />

      {/* Policy Controls + Delegates */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-7">
          <KalibrPolicyPanel />
        </div>
        <div className="min-w-0 xl:col-span-5">
          <DelegateManager />
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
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
  const drawdownRatio = Math.min(100, (derivedMetrics.drawdownBps / policy.maxDrawdownBps) * 100);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Page Title & Live Vault Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Flash-Guard Smart Vault
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Non-custodial PDA protected by WebAuthn secp256r1 and KALIBR-1 drawdown kill-switches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <VaultModeBadge mode={vault.vaultMode} />
          <div className="inline-flex rounded-xl border border-white/10 bg-surface p-1">
            {(["ARMED", "REDUCE_ONLY", "PAUSED"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setVaultMode(mode)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium transition-colors duration-100",
                  vault.vaultMode === mode
                    ? "bg-elevated text-ink"
                    : "text-ink-muted hover:text-ink"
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
          <div className="rounded-2xl border border-white/10 bg-surface p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Vault Equity (USDC Eq.)
            </div>
            <div className="mt-2">
              <FormattedNumber
                value={vault.equityUsd}
                type="fiat_value"
                context="detailed"
                copyable
                className="text-2xl font-semibold text-ink"
              />
            </div>
            <div className="mt-1 text-xs text-ink-secondary">
              24h HWM:{" "}
              <FormattedNumber
                value={vault.hwm24hUsd}
                type="fiat_value"
                context="detailed"
                className="text-ink"
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem index={1}>
          <div className="rounded-2xl border border-white/10 bg-surface p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Dynamic S_max(t) Cap
            </div>
            <div className="mt-2">
              <FormattedNumber
                value={derivedMetrics.sMaxUsd}
                type="fiat_value"
                context="detailed"
                className="text-2xl font-semibold text-armed"
              />
            </div>
            <div className="mt-1 text-xs text-ink-secondary">
              Hourly used:{" "}
              <FormattedNumber
                value={vault.rollingHourlySpentUsd}
                type="fiat_value"
                className="text-ink"
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem index={2}>
          <div className="rounded-2xl border border-white/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-ink-muted">
                Intraday Drawdown
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                Max {maxDrawdownPct.toFixed(2)}%
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <FormattedNumber
                value={drawdownPct}
                type="percent"
                className={cn(
                  "text-2xl font-semibold",
                  derivedMetrics.killSwitchTripped
                    ? "text-blocked"
                    : drawdownRatio > 65
                      ? "text-warning"
                      : "text-ink"
                )}
              />
              <span className="font-mono text-xs text-ink-muted">
                ({derivedMetrics.drawdownBps} bps)
              </span>
            </div>
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-200",
                  derivedMetrics.killSwitchTripped
                    ? "bg-blocked"
                    : drawdownRatio > 65
                      ? "bg-warning"
                      : "bg-armed"
                )}
                style={{ width: `${drawdownRatio}%` }}
              />
            </div>
          </div>
        </StaggerItem>

        <StaggerItem index={3}>
          <div className="rounded-2xl border border-white/10 bg-surface p-5">
            <div className="text-xs font-mono uppercase tracking-wider text-ink-muted">
              Anti-Replay Nonce
            </div>
            <div className="mt-2 font-mono tnum text-2xl font-semibold text-passkey">
              #{vault.nonce}
            </div>
            <div className="mt-1 text-xs text-ink-secondary">
              {vault.passkeyBound
                ? "Passkey secp256r1 bound"
                : "Passkey not bound yet"}
            </div>
          </div>
        </StaggerItem>
      </div>

      {/* Kill-Switch Interactive Drill + Deposit / Owner Emergency Withdraw */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-surface p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
              <Flame className="h-4 w-4 text-warning" aria-hidden="true" />
              Equation 2 Kill-Switch Drill
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              Trips at {policy.maxDrawdownBps} bps
            </span>
          </div>
          <p className="mt-1.5 text-xs text-ink-secondary leading-relaxed">
            Test intraday drawdown protection: dropping equity past{" "}
            <span className="font-mono text-ink">{maxDrawdownPct.toFixed(2)}%</span>{" "}
            atomically switches the vault to <span className="font-mono text-warning">REDUCE_ONLY</span>.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => simulateDrawdownShock(3.5)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-blocked/35 bg-blocked/10 px-4 text-xs font-medium text-blocked hover:bg-blocked/20"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Simulate -3.5% Flash Crash</span>
            </button>

            <button
              type="button"
              onClick={unlockWithPasskey}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-passkey/35 bg-passkey/15 px-4 text-xs font-medium text-passkey hover:bg-passkey/25"
            >
              <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset HWM & Unlock (Passkey)</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-surface p-5 lg:col-span-6">
          <div className="text-sm font-semibold text-ink">
            Vault Capital & Tier-3 Owner Direct Exit
          </div>
          <p className="mt-1 text-xs text-ink-secondary">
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
                className="h-10 w-full rounded-xl border border-white/15 bg-inset px-3 font-mono tnum text-xs text-ink"
              />
              <button
                type="button"
                onClick={() => fundVault(Number(fundAmount) || 0)}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-armed px-3.5 text-xs font-semibold text-canvas hover:brightness-110"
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
                className="h-10 w-full rounded-xl border border-white/15 bg-inset px-3 font-mono tnum text-xs text-ink"
              />
              <button
                type="button"
                onClick={() => withdrawOwnerDirect(Number(withdrawAmount) || 0)}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/20 bg-elevated px-3.5 text-xs font-medium text-ink hover:border-white/35"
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
        <div className="xl:col-span-7">
          <KalibrPolicyPanel />
        </div>
        <div className="xl:col-span-5">
          <DelegateManager />
        </div>
      </div>
    </div>
  );
}

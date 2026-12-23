"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy, ExternalLink, ShieldCheck } from "lucide-react";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { LaneBadge } from "@/components/ui/status-badge";
import type { FirewallExecutionEvent } from "@/lib/aegis-types";
import { cn, formatTimestamp, getExplorerTxUrl, truncateAddress } from "@/lib/utils";

export function TxProofCard({ event }: { event: FirewallExecutionEvent }) {
  const [expanded, setExpanded] = useState(false);
  const [copiedSig, setCopiedSig] = useState(false);

  const handleCopySig = () => {
    if (!event.txSignature) return;
    void navigator.clipboard.writeText(event.txSignature);
    setCopiedSig(true);
    window.setTimeout(() => setCopiedSig(false), 1500);
  };

  return (
    <article
      className={cn(
        "rounded-2xl border bg-surface p-4 transition-colors duration-150",
        event.lane === "BLOCKED"
          ? "border-blocked/25"
          : event.lane === "PASSKEY_OVERRIDE"
            ? "border-passkey/30"
            : "border-white/10 hover:border-white/20"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <LaneBadge lane={event.lane} />
          <span className="font-mono text-xs font-semibold text-ink">{event.pair}</span>
          <span className="text-xs text-ink-secondary">{event.strategyName}</span>
          {event.isDemoSandbox ? (
            <span className="rounded border border-white/10 bg-inset px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
              SIMULATED DEVNET TRACE
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-ink-muted">
            {formatTimestamp(event.timestampMs)}
          </span>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-elevated px-2.5 text-xs text-ink-secondary hover:text-ink"
          >
            <span>Proof</span>
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-150",
                expanded && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Key Financial Row */}
      <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-inset px-3.5 py-2.5 sm:grid-cols-4">
        <div>
          <div className="text-[10px] font-mono uppercase text-ink-muted">Trade Input</div>
          <FormattedNumber
            value={event.amountInUsd}
            type="fiat_value"
            context="detailed"
            className="text-sm font-medium text-ink"
          />
        </div>
        <div>
          <div className="text-[10px] font-mono uppercase text-ink-muted">
            Vault Dest Delta
          </div>
          <div className="font-mono tnum text-sm font-medium text-armed">
            {event.lane === "BLOCKED"
              ? "0 (Reverted)"
              : `+${event.amountOutDisplay} ${event.targetSymbol}`}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-mono uppercase text-ink-muted">
            S_max(t) Budget
          </div>
          <FormattedNumber
            value={event.sMaxAtExecutionUsd}
            type="fiat_value"
            context="detailed"
            className="text-sm text-ink-secondary"
          />
        </div>
        <div>
          <div className="text-[10px] font-mono uppercase text-ink-muted">
            Skim Delta Check
          </div>
          <div className="inline-flex items-center gap-1 font-mono tnum text-sm text-armed">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{event.skimDeltaBaseUnits} units</span>
          </div>
        </div>
      </div>

      {/* Reason / Error Banner */}
      <p className="mt-2.5 text-xs text-ink-secondary leading-relaxed">
        {event.errorCode ? (
          <span className="mr-2 font-mono font-semibold text-blocked">
            [{event.errorCode}]
          </span>
        ) : null}
        {event.reason}
      </p>

      {/* Expandable Atomic Instruction & Cryptographic Proof */}
      {expanded ? (
        <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3 text-xs">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono text-[11px]">
            <div className="rounded-lg border border-white/10 bg-canvas/70 px-3 py-2">
              <div className="text-ink-muted">Nonce & Tier</div>
              <div className="mt-0.5 text-ink">
                #{event.nonceUsed} · {event.tierAtExecution}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-canvas/70 px-3 py-2">
              <div className="text-ink-muted">Attestation / Intent</div>
              <div className="mt-0.5 text-ink">
                {event.attestationBytesLen === 0
                  ? "0B (Pyth On-Chain)"
                  : `${event.attestationBytesLen}B Verified`}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-canvas/70 px-3 py-2">
              <div className="text-ink-muted">Protocol Fee (10 bps ceil)</div>
              <div className="mt-0.5 text-ink">
                <FormattedNumber
                  value={event.protocolFeeUsd}
                  type="fiat_value"
                  context="detailed"
                />
              </div>
            </div>
          </div>

          {event.passkeyLowSHex ? (
            <div className="rounded-lg border border-passkey/30 bg-passkey/10 px-3 py-2 font-mono text-[11px]">
              <div className="text-passkey">Secp256r1 Low-S Signature (64B)</div>
              <div className="mt-0.5 truncate text-ink">{event.passkeyLowSHex}</div>
            </div>
          ) : null}

          {event.txSignature ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-canvas/70 px-3 py-2">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-ink-muted">Tx Sig:</span>
                <span className="text-ink">{truncateAddress(event.txSignature, 10)}</span>
                <button
                  type="button"
                  onClick={handleCopySig}
                  className="rounded p-1 text-ink-muted hover:text-ink"
                  aria-label="Copy transaction signature"
                >
                  {copiedSig ? (
                    <Check className="h-3 w-3 text-armed" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  )}
                </button>
              </div>
              <a
                href={getExplorerTxUrl(event.txSignature, "devnet")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-armed hover:underline"
              >
                <span>Solana Explorer (Devnet)</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

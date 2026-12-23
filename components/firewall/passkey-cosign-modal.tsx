"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Clock,
  Fingerprint,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import {
  bytesToHex,
  encodeCanonicalIntent128,
  sha256Bytes,
  signCosignIntentWithPasskey,
} from "@/lib/webauthn";
import { truncateAddress } from "@/lib/utils";

export function PasskeyCoSignModal() {
  const {
    vault,
    pendingCoSign,
    completeCoSignApproval,
    rejectPendingCoSign,
  } = useAegis();

  const [secondsLeft, setSecondsLeft] = useState(60);
  const [intentHashHex, setIntentHashHex] = useState<string>("");
  const [raw128Bytes, setRaw128Bytes] = useState<Uint8Array | null>(null);
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingCoSign) return;
    setSignError(null);

    const updateCountdown = () => {
      const rem = Math.max(0, Math.ceil((pendingCoSign.expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(rem);
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);

    const buildIntent = async () => {
      const buf = await encodeCanonicalIntent128({
        vaultPubkey: vault.vaultPda ?? "Aeg1sVaultPda9kM4pL7vX2nZ8tY5hC1jD6fG3sA9eU",
        targetMint: pendingCoSign.targetMint,
        quoteMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        amountInBaseUnits: BigInt(Math.round(pendingCoSign.amountInUsd * 1_000_000)),
        minOutBaseUnits: BigInt(Math.round(pendingCoSign.minOutAmount * 1_000_000)),
        nonce: BigInt(pendingCoSign.nonce),
        expiresAtTs: BigInt(Math.floor(pendingCoSign.expiresAtMs / 1000)),
      });
      const digest = await sha256Bytes(buf);
      setRaw128Bytes(buf);
      setIntentHashHex(bytesToHex(digest));
    };
    void buildIntent();

    return () => window.clearInterval(timer);
  }, [pendingCoSign, vault.vaultPda]);

  useEffect(() => {
    if (!pendingCoSign) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") rejectPendingCoSign();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingCoSign, rejectPendingCoSign]);

  const handleBiometricSign = async () => {
    if (!pendingCoSign || !raw128Bytes) return;
    setSigning(true);
    setSignError(null);

    try {
      if (
        vault.passkeyBound &&
        vault.passkeyCredentialId &&
        vault.passkeyCredentialId !== "devnet-ephemeral-p256-cred"
      ) {
        const res = await signCosignIntentWithPasskey(
          vault.passkeyCredentialId,
          raw128Bytes
        );
        completeCoSignApproval(res.lowSSignature64Hex, false);
        return;
      }

      setSignError(
        "No hardware WebAuthn credential bound on this device yet. Bind your Passkey on /vault or confirm the 128B sandbox trace below."
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Biometric signature declined or failed.";
      setSignError(msg);
    } finally {
      setSigning(false);
    }
  };

  return (
    <AnimatePresence>
      {pendingCoSign ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Passkey Biometric Co-Sign Required"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={rejectPendingCoSign}
            className="fixed inset-0 bg-canvas/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ type: "spring", visualDuration: 0.28, bounce: 0.12 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-passkey/40 bg-surface shadow-2xl"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-passkey/10 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-passkey/20 text-passkey">
                  <Fingerprint className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-passkey">
                    Hardware Biometric Escalation · secp256r1
                  </div>
                  <h2 className="text-base font-semibold text-ink">
                    Authorize Over-Limit Trade
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-canvas/70 px-2.5 py-1 font-mono tnum text-xs text-warning">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {secondsLeft}s
                </span>
                <button
                  type="button"
                  onClick={rejectPendingCoSign}
                  aria-label="Close co-sign modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-white/10 hover:text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="space-y-4 p-5 text-xs">
              {/* Escalation Reason */}
              <div className="flex items-start gap-2.5 rounded-xl border border-blocked/30 bg-blocked/10 p-3.5">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blocked" aria-hidden="true" />
                <div>
                  <div className="font-mono font-semibold text-blocked">
                    {pendingCoSign.errorCode}
                  </div>
                  <p className="mt-0.5 text-ink-secondary leading-relaxed">
                    {pendingCoSign.reason}
                  </p>
                </div>
              </div>

              {/* Simulated Outcome Breakdown (never blind-sign) */}
              <div className="rounded-xl border border-white/10 bg-inset p-4 space-y-2.5">
                <div className="flex justify-between">
                  <span className="text-ink-muted">Delegate Strategy</span>
                  <span className="font-medium text-ink">{pendingCoSign.strategyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Send From Vault</span>
                  <FormattedNumber
                    value={pendingCoSign.amountInUsd}
                    type="fiat_value"
                    context="detailed"
                    suffix={pendingCoSign.quoteSymbol}
                    className="font-semibold text-ink"
                  />
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Min Output (Vault ATA)</span>
                  <FormattedNumber
                    value={pendingCoSign.minOutAmount}
                    type="token_amount"
                    context="detailed"
                    tokenPriceUsd={pendingCoSign.tokenPriceUsd}
                    suffix={pendingCoSign.targetSymbol}
                    className="font-semibold text-armed"
                  />
                </div>
                <div className="flex justify-between">
                  <span className="text-ink-muted">Dynamic S_max(t) vs Request</span>
                  <span className="font-mono tnum text-ink-secondary">
                    ${pendingCoSign.sMaxUsd.toLocaleString()} vs $
                    {pendingCoSign.amountInUsd.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2">
                  <span className="text-ink-muted">Anti-Replay Nonce</span>
                  <span className="font-mono text-passkey">#{pendingCoSign.nonce}</span>
                </div>
              </div>

              {/* Token Risk Flags */}
              <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                <div className="rounded-lg border border-white/10 bg-inset px-2.5 py-2">
                  <div className="text-ink-muted">Mint Auth</div>
                  <div
                    className={
                      pendingCoSign.riskFlags.mintable ? "text-blocked" : "text-armed"
                    }
                  >
                    {pendingCoSign.riskFlags.mintable ? "ACTIVE" : "REVOKED"}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-inset px-2.5 py-2">
                  <div className="text-ink-muted">Pool Liq</div>
                  <FormattedNumber
                    value={pendingCoSign.riskFlags.poolLiquidityUsd}
                    type="fiat_value"
                    context="compact"
                    className="text-ink"
                  />
                </div>
                <div className="rounded-lg border border-white/10 bg-inset px-2.5 py-2">
                  <div className="text-ink-muted">Top 10 Hold</div>
                  <div className="text-ink">
                    {(pendingCoSign.riskFlags.top10Bps / 100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* SHA-256(128B intent) Challenge Digest */}
              <div className="rounded-xl border border-white/10 bg-canvas/80 px-3.5 py-2.5 font-mono">
                <div className="flex items-center justify-between text-[10px] uppercase text-ink-muted">
                  <span>WebAuthn Challenge = SHA256(128B Intent)</span>
                  <span>Vault {truncateAddress(vault.vaultPda ?? "AegisPDA", 4)}</span>
                </div>
                <div className="mt-1 truncate text-[11px] text-passkey">
                  {intentHashHex || "Computing 128-byte SHA-256 digest..."}
                </div>
              </div>

              {signError ? (
                <div className="rounded-xl border border-warning/35 bg-warning/10 p-3 text-[11px] text-ink-secondary">
                  <div className="flex items-start gap-2 text-warning">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{signError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => completeCoSignApproval(null, true)}
                    className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-ink underline underline-offset-2 hover:text-passkey"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Verify 128B Intent in Devnet Sandbox</span>
                  </button>
                </div>
              ) : null}

              {/* Actions */}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-1">
                <button
                  type="button"
                  onClick={rejectPendingCoSign}
                  className="h-11 rounded-xl border border-white/15 bg-elevated px-4 text-xs font-medium text-ink hover:bg-white/10"
                >
                  Reject Trade
                </button>
                <button
                  type="button"
                  disabled={signing || secondsLeft === 0}
                  onClick={() => void handleBiometricSign()}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-passkey px-5 text-xs font-semibold text-ink transition-transform duration-100 hover:brightness-110 active:translate-y-px disabled:opacity-50"
                >
                  <Fingerprint className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {signing
                      ? "Awaiting FaceID / TouchID..."
                      : secondsLeft === 0
                        ? "Intent Expired"
                        : "Sign With FaceID / TouchID"}
                  </span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

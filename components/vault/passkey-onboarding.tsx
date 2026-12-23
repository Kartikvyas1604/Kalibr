"use client";

import { useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  Check,
  Fingerprint,
  KeyRound,
  Shield,
  Wallet,
} from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { registerPasskeyP256 } from "@/lib/webauthn";
import { cn, truncateAddress } from "@/lib/utils";

export function PasskeyOnboarding() {
  const {
    vault,
    walletConnecting,
    connectWallet,
    bindPasskeyResult,
    initializeVault,
  } = useAegis();

  const [bindingPasskey, setBindingPasskey] = useState(false);
  const [passkeyError, setPasskeyError] = useState<string | null>(null);

  const handleBindRealPasskey = async () => {
    setBindingPasskey(true);
    setPasskeyError(null);
    try {
      const owner = vault.walletAddress ?? "7xKXd9mPqR2vL8nW4cY6tH3jF5bG1sA9eU2kV8pZ4mN";
      const res = await registerPasskeyP256(owner);
      bindPasskeyResult(res.credentialId, res.compressedPubkey33Hex);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "WebAuthn registration was cancelled or unavailable.";
      setPasskeyError(message);
    } finally {
      setBindingPasskey(false);
    }
  };

  const handleBindDevnetFallbackKey = () => {
    setPasskeyError(null);
    bindPasskeyResult(
      "devnet-ephemeral-p256-cred",
      "02a1b2c3d4e5f60718293a4b5c6d7e8f90112233445566778899aabbccddeeff01"
    );
  };

  const currentStep = !vault.walletConnected
    ? 1
    : !vault.passkeyBound
      ? 2
      : !vault.vaultInitialized
        ? 3
        : 4;

  return (
    <section className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
        <div className="flex items-center gap-3">
          <div className="hidden sm:block h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-black">
            <Image
              src="/images/kalibr-passkey-iris.jpg"
              alt="Kalibr Passkey hardware enclave"
              width={88}
              height={88}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
              FR-01 · Hardware-Rooted Custody
            </span>
            <h2 className="mt-0.5 text-lg font-semibold text-white">
              3-Step Kalibr Vault Setup
            </h2>
          </div>
        </div>
        <div className="rounded-full border border-white/15 bg-black px-3 py-1 font-mono text-xs text-white">
          {vault.vaultInitialized ? "PDA Armed on Devnet" : `Step ${currentStep} of 3`}
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Step 1: Solana Wallet */}
        <div
          className={cn(
            "min-w-0 rounded-xl border p-4 transition-colors duration-150",
            vault.walletConnected
              ? "border-white/40 bg-white/[0.04]"
              : "border-white/15 bg-[#050505]"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
              <Wallet className="h-4 w-4 text-white" aria-hidden="true" />
              1. Connect Owner Wallet
            </span>
            {vault.walletConnected ? (
              <Check className="h-4 w-4 text-white" aria-hidden="true" />
            ) : null}
          </div>
          <p className="mt-2 text-xs text-[#A3A3A3] leading-relaxed">
            Your Solana wallet holds sole withdrawal authority. Bots never hold this key.
          </p>

          {vault.walletConnected ? (
            <div className="mt-4 rounded-lg border border-white/15 bg-black px-3 py-2 font-mono text-xs text-white">
              {vault.walletProvider}: {truncateAddress(vault.walletAddress ?? "", 5)}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {(["Phantom", "Solflare", "Backpack", "Devnet Key"] as const).map(
                (provider) => (
                  <button
                    key={provider}
                    type="button"
                    disabled={walletConnecting}
                    onClick={() => void connectWallet(provider)}
                    className="h-10 rounded-lg border border-white/15 bg-[#141414] px-2.5 text-xs font-medium text-white transition-colors duration-100 hover:border-white/45 hover:bg-white hover:text-black disabled:opacity-50"
                  >
                    {provider}
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* Step 2: WebAuthn secp256r1 Passkey */}
        <div
          className={cn(
            "min-w-0 rounded-xl border p-4 transition-colors duration-150",
            vault.passkeyBound
              ? "border-white/40 bg-white/[0.04]"
              : vault.walletConnected
                ? "border-white/15 bg-[#050505]"
                : "border-white/10 bg-[#050505]/60 opacity-65"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
              <Fingerprint className="h-4 w-4 text-white" aria-hidden="true" />
              2. Bind FaceID / TouchID (P-256)
            </span>
            {vault.passkeyBound ? (
              <Check className="h-4 w-4 text-white" aria-hidden="true" />
            ) : null}
          </div>
          <p className="mt-2 text-xs text-[#A3A3A3] leading-relaxed">
            Creates a hardware ES256 credential and extracts its 33-byte SEC1 public key.
          </p>

          {vault.passkeyBound ? (
            <div className="mt-4 rounded-lg border border-white/20 bg-black px-3 py-2">
              <div className="text-[10px] font-mono uppercase text-[#737373]">
                33B SEC1 Hardware Pubkey
              </div>
              <div className="mt-0.5 truncate font-mono text-[11px] text-white">
                {vault.passkeyPubkey33Hex}
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <button
                type="button"
                disabled={!vault.walletConnected || bindingPasskey}
                onClick={() => void handleBindRealPasskey()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white px-3 text-xs font-semibold text-black transition-all duration-100 hover:bg-[#E5E5E5] active:scale-[0.98] disabled:opacity-45"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {bindingPasskey ? "Awaiting Biometric..." : "Bind Hardware Passkey"}
                </span>
              </button>

              {passkeyError ? (
                <div className="rounded-lg border border-dashed border-white/35 bg-black p-2.5 text-[11px] text-[#A3A3A3]">
                  <div className="flex items-start gap-1.5 text-white">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{passkeyError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleBindDevnetFallbackKey}
                    className="mt-2 font-mono text-[11px] text-white underline underline-offset-2 hover:text-[#D4D4D4]"
                  >
                    Bind Devnet Test P-256 Key (No Authenticator)
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Step 3: Initialize Vault PDA */}
        <div
          className={cn(
            "min-w-0 rounded-xl border p-4 transition-colors duration-150",
            vault.vaultInitialized
              ? "border-white/40 bg-white/[0.04]"
              : vault.passkeyBound
                ? "border-white/15 bg-[#050505]"
                : "border-white/10 bg-[#050505]/60 opacity-65"
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
              <Shield className="h-4 w-4 text-white" aria-hidden="true" />
              3. Deploy Vault PDA
            </span>
            {vault.vaultInitialized ? (
              <Check className="h-4 w-4 text-white" aria-hidden="true" />
            ) : null}
          </div>
          <p className="mt-2 text-xs text-[#A3A3A3] leading-relaxed">
            Commits <code className="font-mono text-[11px] text-white">hardware_pubkey_33b</code>{" "}
            and <code className="font-mono text-[11px] text-white">KALIBR-1</code> bounds on-chain.
          </p>

          {vault.vaultInitialized ? (
            <div className="mt-4 rounded-lg border border-white/20 bg-black px-3 py-2">
              <div className="text-[10px] font-mono uppercase text-[#737373]">
                Vault PDA (Devnet)
              </div>
              <div className="mt-0.5 truncate font-mono text-[11px] text-white">
                {vault.vaultPda}
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={!vault.passkeyBound}
              onClick={initializeVault}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-white px-3 text-xs font-semibold text-black transition-all duration-100 hover:bg-[#E5E5E5] active:scale-[0.98] disabled:opacity-45"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Initialize Flash-Guard Vault</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

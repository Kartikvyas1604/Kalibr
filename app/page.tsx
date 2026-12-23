"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Fingerprint,
  Lock,
  Shield,
  Terminal,
  Zap,
} from "lucide-react";
import { KalibrSandbox } from "@/components/landing/kalibr-sandbox";
import { useAegis } from "@/components/providers/aegis-provider";
import { FormattedNumber } from "@/components/ui/formatted-number";
import { StaggerItem } from "@/components/ui/motion-primitives";
import { VERIFIED_STRATEGIES } from "@/lib/aegis-data";
import { cn } from "@/lib/utils";

function MiniSparkline({ data }: { data: number[] }) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data
    .map((val, idx) => {
      const x = (idx / Math.max(1, data.length - 1)) * 100;
      const y = 26 - ((val - min) / range) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 28" className="h-7 w-24 overflow-visible" aria-hidden="true">
      <motion.polyline
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export default function HomePage() {
  const { tier, setTier } = useAegis();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-14">
      {/* Asymmetric Hero: Editorial Thesis Left + Live KALIBR-1 Sandbox Right */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-5 lg:pt-2">
          <StaggerItem index={0}>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-white/20 bg-[#0A0A0A] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#D4D4D4]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" aria-hidden="true" />
              <span>KALIBR v3.0 · SOLANA PDA +</span>
              <span className="whitespace-nowrap">WEBAUTHN P-256</span>
            </div>
          </StaggerItem>

          <StaggerItem index={1}>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl lg:text-[52px] leading-[1.06]">
              Bots trade the alpha.{" "}
              <span className="font-display italic font-normal text-[#D4D4D4]">
                Passkeys hold the keys.
              </span>
            </h1>
          </StaggerItem>

          <StaggerItem index={2}>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#A3A3A3]">
              Giving an autonomous bot a hot-wallet private key risks total drain in 400ms.{" "}
              <span className="text-white font-medium">Kalibr</span> isolates capital inside your
              non-custodial Flash-Guard Smart Vault, bounded on-chain by{" "}
              <span className="font-mono text-white">KALIBR-1</span> math and FaceID/TouchID
              escalation.
            </p>
          </StaggerItem>

          <StaggerItem index={3}>
            <ul className="mt-6 space-y-2.5 text-xs sm:text-sm text-[#A3A3A3]">
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-white">Zero-skim atomicity:</strong>{" "}
                  <code className="font-mono text-xs text-white">begin</code> → SPL swap →{" "}
                  <code className="font-mono text-xs text-white">finalize</code> in 1 tx
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-white">0ms Fast Lane:</strong>{" "}
                  blue-chip swaps verify on-chain Pyth directly inside{" "}
                  <span className="font-mono text-xs text-white">S_max(t)</span>
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-white">No admin withdraw:</strong>{" "}
                  only your wallet + <span className="font-mono text-xs text-white">secp256r1</span>{" "}
                  Passkey can move funds out
                </span>
              </li>
            </ul>
          </StaggerItem>

          <StaggerItem index={4}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/vault"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-xs sm:text-sm font-semibold text-black transition-all duration-100 hover:bg-[#E5E5E5] active:scale-[0.98]"
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>Initialize Smart Vault</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/firewall"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-[#0A0A0A] px-5 text-xs sm:text-sm font-medium text-white transition-colors duration-100 hover:border-white/45 hover:bg-[#141414]"
              >
                <Terminal className="h-4 w-4" aria-hidden="true" />
                <span>Inspect Firewall</span>
              </Link>
            </div>
          </StaggerItem>

          {/* Monolith Hardware Visual Card */}
          <StaggerItem index={5}>
            <div className="mt-8 overflow-hidden rounded-2xl border border-white/15 bg-[#050505]">
              <div className="grid grid-cols-12 items-center gap-3 p-4">
                <div className="col-span-5 sm:col-span-4 overflow-hidden rounded-xl border border-white/10 bg-black">
                  <Image
                    src="/images/kalibr-vault-cube.jpg"
                    alt="Kalibr hardware-isolated Flash-Guard Smart Vault monolith"
                    width={320}
                    height={320}
                    priority
                    className="h-28 w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </div>
                <div className="col-span-7 sm:col-span-8 space-y-2.5">
                  <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
                    Isolated Custody Architecture
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <div className="font-mono tnum text-base sm:text-lg font-semibold text-white">
                        0 ms
                      </div>
                      <div className="text-[10px] text-[#737373]">Fast Lane</div>
                    </div>
                    <div>
                      <div className="font-mono tnum text-base sm:text-lg font-semibold text-white">
                        128 B
                      </div>
                      <div className="text-[10px] text-[#737373]">Intent Hash</div>
                    </div>
                    <div>
                      <div className="font-mono tnum text-base sm:text-lg font-semibold text-white">
                        10/10
                      </div>
                      <div className="text-[10px] text-[#737373]">Invariants</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </StaggerItem>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <StaggerItem index={2}>
            <KalibrSandbox />
          </StaggerItem>
        </div>
      </section>

      {/* Architectural Image Showcase: Biometric Iris + Quant Calibration Surface */}
      <section className="mt-16 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="group overflow-hidden rounded-2xl border border-white/15 bg-[#0A0A0A]">
          <div className="relative h-52 sm:h-60 w-full overflow-hidden border-b border-white/12 bg-black">
            <Image
              src="/images/kalibr-passkey-iris.jpg"
              alt="Precision monochrome biometric iris mechanism representing WebAuthn secp256r1 co-sign"
              width={800}
              height={480}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-white">
                <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                WebAuthn secp256r1 Enclave
              </span>
              <span className="rounded border border-white/25 bg-black/80 px-2 py-0.5 font-mono text-[10px] text-white">
                128 Bytes LE
              </span>
            </div>
          </div>
          <div className="p-5">
            <h2 className="text-lg font-semibold text-white">
              Hardware Biometric Co-Sign Override
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A3A3A3]">
              Every browser passkey signature normalizes ASN.1 DER to Low-S and commits
              directly over the SHA-256 digest of the canonical 128-byte trade intent.
            </p>
            <div className="mt-4 rounded-xl border border-white/10 bg-black px-3.5 py-2.5 font-mono text-[11px] text-[#D4D4D4] break-all">
              vault(32B) || target(32B) || quote(32B) || amount(8B) || min_out(8B) ||
              nonce(8B) || exp(8B)
            </div>
          </div>
        </div>

        <div className="group overflow-hidden rounded-2xl border border-white/15 bg-[#0A0A0A]">
          <div className="relative h-52 sm:h-60 w-full overflow-hidden border-b border-white/12 bg-black">
            <Image
              src="/images/kalibr-quant-surface.jpg"
              alt="Monochrome topographic calibration wave surface representing KALIBR-1 dynamic risk math"
              width={960}
              height={540}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-white">
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                KALIBR-1 Fixed-Point Surface
              </span>
              <span className="rounded border border-white/25 bg-black/80 px-2 py-0.5 font-mono text-[10px] text-white">
                98 Bytes LE
              </span>
            </div>
          </div>
          <div className="p-5">
            <h2 className="text-lg font-semibold text-white">
              Elastic Spend Caps & Quorum Attestation
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A3A3A3]">
              Spend limits shrink deterministically as volatility and AI uncertainty rise,
              verified on-chain with zero floating-point drift across Rust and TypeScript.
            </p>
            <div className="mt-4 rounded-xl border border-white/10 bg-black px-3.5 py-2.5 font-mono text-[11px] text-[#D4D4D4] break-all">
              vault(32B) || mint(32B) || price(8B) || liq(8B) || top10(2B) || flags(1B) ||
              εₜ(2B) || σₜ(2B) || srcs(1B) || exp(8B)
            </div>
          </div>
        </div>
      </section>

      {/* 3-Tier Graceful Degradation Matrix */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#737373]">
              Equation 3 · Availability Without Recklessness
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              3-Tier Oracle Failover{" "}
              <span className="font-display italic font-normal text-[#A3A3A3]">Posture</span>
            </h2>
          </div>
          <p className="text-xs text-[#A3A3A3]">
            Select any tier to switch live behavior across `/vault`, `/marketplace`, and `/firewall`.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              key: "TIER_1_QUORUM" as const,
              title: "Tier 1 · Normal Quorum",
              badge: "100% S_max(t)",
              condition: "Risk Quorum ≤ 30s & Pyth ≤ 15s",
              behavior:
                "Full Fast Lane (SOL/USDC/WBTC) and 98-byte Ed25519 Deep Risk Lane enabled.",
            },
            {
              key: "TIER_2_PYTH_FALLBACK" as const,
              title: "Tier 2 · On-Chain Pyth Fallback",
              badge: "50% S_max(t)",
              condition: "Off-chain Quorum Stale (> 30s)",
              behavior:
                "Long-tail entries fail closed. Blue-chip stop-losses & REDUCE_ONLY exits stay live via Pyth.",
            },
            {
              key: "TIER_3_OWNER_EXIT" as const,
              title: "Tier 3 · Direct Owner Exit",
              badge: "100% Owner Only",
              condition: "Any Backend Outage",
              behavior:
                "All delegate bots halted. Owner wallet + Passkey can always withdraw 100% directly on-chain.",
            },
          ].map((item) => {
            const active = tier === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTier(item.key)}
                className={cn(
                  "rounded-2xl border p-5 text-left transition-all duration-150 active:scale-[0.99]",
                  active
                    ? "border-white bg-[#141414]"
                    : "border-white/12 bg-[#0A0A0A] hover:border-white/30"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        active ? "bg-white" : "border border-white/40 bg-black"
                      )}
                      aria-hidden="true"
                    />
                    {item.title}
                  </span>
                  <span
                    className={cn(
                      "rounded-md border px-2 py-0.5 font-mono text-[10px]",
                      active
                        ? "border-white bg-white text-black font-semibold"
                        : "border-white/15 bg-black text-[#A3A3A3]"
                    )}
                  >
                    {item.badge}
                  </span>
                </div>
                <div className="mt-2 font-mono text-[11px] text-[#737373]">
                  Trigger: {item.condition}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#A3A3A3]">
                  {item.behavior}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Verified Strategies Preview */}
      <section className="mt-16 rounded-2xl border border-white/12 bg-[#0A0A0A] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#737373]">
              <Lock className="h-3.5 w-3.5 text-white" aria-hidden="true" />
              <span>On-Chain Indexed Strategy Hub</span>
            </div>
            <h2 className="mt-1 text-xl font-semibold text-white">
              Copy Trade Without Surrendering Custody
            </h2>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-black px-3.5 text-xs font-medium text-white transition-colors duration-100 hover:bg-white hover:text-black"
          >
            <span>Explore Marketplace</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-4 space-y-2.5">
          {VERIFIED_STRATEGIES.slice(0, 3).map((strat) => (
            <Link
              key={strat.id}
              href="/marketplace"
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#050505] px-4 py-3.5 transition-colors duration-100 hover:border-white/30 hover:bg-[#141414]"
            >
              <div className="min-w-[180px]">
                <div className="text-sm font-medium text-white">{strat.name}</div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-[#737373]">
                  <span className="font-mono">{strat.handle}</span>
                  <span>·</span>
                  <span>{strat.laneScope}</span>
                </div>
              </div>

              <MiniSparkline data={strat.sparkline30d} />

              <div className="flex items-center gap-6 text-right">
                <div>
                  <FormattedNumber
                    value={strat.realized30dPnlPct}
                    type="percent"
                    signed
                    className="text-sm font-semibold text-white"
                  />
                  <div className="text-[10px] text-[#737373]">30d Realized</div>
                </div>
                <div>
                  <FormattedNumber
                    value={strat.maxDrawdownPct}
                    type="percent"
                    className="text-sm font-medium text-[#A3A3A3]"
                  />
                  <div className="text-[10px] text-[#737373]">Max DD</div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

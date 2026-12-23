"use client";

import Link from "next/link";
import {
  ArrowRight,
  Check,
  Fingerprint,
  Lock,
  Shield,
  ShieldCheck,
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
    <svg
      viewBox="0 0 100 28"
      className="h-7 w-24 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke="#10B981"
        strokeWidth="1.75"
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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
      {/* Asymmetric Hero: Thesis Left + Live KALIBR-1 Sandbox Right */}
      <section className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5 lg:pt-2">
          <StaggerItem index={0}>
            <div className="inline-flex items-center gap-2 rounded-full border border-armed/30 bg-armed/10 px-3 py-1 font-mono text-[11px] font-medium text-armed">
              <span className="h-1.5 w-1.5 rounded-full bg-armed" aria-hidden="true" />
              FLASH-GUARD v3.0 · SOLANA PDA + WEBAUTHN P-256
            </div>
          </StaggerItem>

          <StaggerItem index={1}>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-ink sm:text-5xl leading-[1.08]">
              Bots trade the alpha.{" "}
              <span className="text-ink-secondary">Passkeys hold the keys.</span>
            </h1>
          </StaggerItem>

          <StaggerItem index={2}>
            <p className="mt-4 text-base leading-relaxed text-ink-secondary">
              Giving an AI trading bot a hot-wallet private key risks total drain in
              400ms. Aegis locks capital inside your own{" "}
              <span className="text-ink font-medium">Flash-Guard Smart Vault</span>,
              bounded on-chain by{" "}
              <span className="font-mono text-ink">KALIBR-1</span> volatility math and
              FaceID/TouchID co-sign escalation.
            </p>
          </StaggerItem>

          <StaggerItem index={3}>
            <ul className="mt-6 space-y-2.5 text-sm text-ink-secondary">
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-armed" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-ink">Zero-skim atomicity:</strong>{" "}
                  <code className="font-mono text-xs text-ink">begin</code> → SPL swap →{" "}
                  <code className="font-mono text-xs text-ink">finalize</code> in 1 tx
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-armed" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-ink">0ms Fast Lane:</strong>{" "}
                  blue-chip swaps verify on-chain Pyth directly inside{" "}
                  <span className="font-mono text-xs text-ink">S_max(t)</span>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Check className="h-4 w-4 shrink-0 text-passkey" aria-hidden="true" />
                <span>
                  <strong className="font-medium text-ink">No admin withdraw:</strong>{" "}
                  only your wallet + <span className="font-mono text-xs">secp256r1</span>{" "}
                  Passkey can move funds out
                </span>
              </li>
            </ul>
          </StaggerItem>

          <StaggerItem index={4}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/vault"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-armed px-5 text-sm font-semibold text-canvas transition-transform duration-100 hover:brightness-110 active:translate-y-px"
              >
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>Initialize Smart Vault</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/firewall"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-surface px-5 text-sm font-medium text-ink transition-colors duration-100 hover:border-white/25 hover:bg-elevated"
              >
                <Terminal className="h-4 w-4 text-passkey" aria-hidden="true" />
                <span>Inspect Live Firewall</span>
              </Link>
            </div>
          </StaggerItem>

          {/* Compact Proof Telemetry Strip */}
          <StaggerItem index={5}>
            <div className="mt-8 grid grid-cols-3 gap-3 border-t border-white/10 pt-6">
              <div>
                <div className="font-mono tnum text-xl font-semibold text-ink">0 ms</div>
                <div className="text-[11px] text-ink-muted">Fast Lane Overhead</div>
              </div>
              <div>
                <div className="font-mono tnum text-xl font-semibold text-ink">128 B</div>
                <div className="text-[11px] text-ink-muted">Passkey Intent Hash</div>
              </div>
              <div>
                <div className="font-mono tnum text-xl font-semibold text-ink">10 / 10</div>
                <div className="text-[11px] text-ink-muted">On-Chain Invariants</div>
              </div>
            </div>
          </StaggerItem>
        </div>

        <div className="lg:col-span-7">
          <StaggerItem index={2}>
            <KalibrSandbox />
          </StaggerItem>
        </div>
      </section>

      {/* 3-Tier Graceful Degradation Matrix */}
      <section className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              Equation 3 · Availability Without Recklessness
            </span>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              3-Tier Oracle Failover Posture
            </h2>
          </div>
          <p className="text-xs text-ink-secondary">
            Click any tier to switch the live posture across `/vault`, `/marketplace`, and `/firewall`.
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
              accent: "border-armed/40 bg-armed/5",
              dot: "bg-armed",
            },
            {
              key: "TIER_2_PYTH_FALLBACK" as const,
              title: "Tier 2 · On-Chain Pyth Fallback",
              badge: "50% S_max(t)",
              condition: "Off-chain Quorum Stale (> 30s)",
              behavior:
                "Long-tail entries fail closed. Blue-chip stop-losses & REDUCE_ONLY exits stay live via Pyth.",
              accent: "border-warning/40 bg-warning/5",
              dot: "bg-warning",
            },
            {
              key: "TIER_3_OWNER_EXIT" as const,
              title: "Tier 3 · Direct Owner Exit",
              badge: "100% Owner Only",
              condition: "Any Backend Outage",
              behavior:
                "All delegate bots halted. Owner wallet + Passkey can always withdraw 100% directly on-chain.",
              accent: "border-blocked/40 bg-blocked/5",
              dot: "bg-blocked",
            },
          ].map((item) => {
            const active = tier === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTier(item.key)}
                className={cn(
                  "rounded-2xl border p-5 text-left transition-colors duration-150",
                  active
                    ? item.accent
                    : "border-white/10 bg-surface hover:border-white/20"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <span className={cn("h-2 w-2 rounded-full", item.dot)} aria-hidden="true" />
                    {item.title}
                  </span>
                  <span className="rounded-md border border-white/10 bg-canvas/60 px-2 py-0.5 font-mono text-[11px] text-ink">
                    {item.badge}
                  </span>
                </div>
                <div className="mt-2 font-mono text-[11px] text-ink-muted">
                  Trigger: {item.condition}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                  {item.behavior}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Cryptographic Layouts + Verified Marketplace Preview */}
      <section className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-surface p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-passkey">
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
            <span>Cryptographic Byte Contracts</span>
          </div>
          <h3 className="mt-2 text-lg font-semibold text-ink">
            Deterministic Binary Verification
          </h3>
          <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
            Every browser WebAuthn signature normalizes ASN.1 DER to Low-S and binds to
            the exact 128-byte trade intent on-chain.
          </p>

          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-white/10 bg-inset p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-medium text-ink">
                  Canonical Co-Sign Intent
                </span>
                <span className="font-mono text-passkey">128 Bytes LE</span>
              </div>
              <div className="mt-2 font-mono text-[11px] text-ink-secondary break-all leading-relaxed">
                vault(32B) || target(32B) || quote(32B) || amount(8B) || min_out(8B) ||
                nonce(8B) || exp(8B)
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-inset p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-medium text-ink">
                  Ed25519 RiskAttestation
                </span>
                <span className="font-mono text-armed">98 Bytes LE</span>
              </div>
              <div className="mt-2 font-mono text-[11px] text-ink-secondary break-all leading-relaxed">
                vault(32B) || mint(32B) || price(8B) || liq(8B) || top10(2B) || flags(1B) ||
                εₜ(2B) || σₜ(2B) || srcs(1B) || exp(8B)
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-4 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
              Secp256r1 Low-S Enforced
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
              Nonce Replay Guard
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-armed">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>On-Chain Verified Strategies</span>
              </div>
              <h3 className="mt-1 text-lg font-semibold text-ink">
                Copy Trade Without Surrendering Custody
              </h3>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-elevated px-3 py-1.5 text-xs font-medium text-ink hover:border-white/25"
            >
              <span>All Strategies</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-4 space-y-2.5">
            {VERIFIED_STRATEGIES.slice(0, 3).map((strat) => (
              <Link
                key={strat.id}
                href="/marketplace"
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-inset px-4 py-3 transition-colors duration-100 hover:border-white/20 hover:bg-elevated/70"
              >
                <div className="min-w-[180px]">
                  <div className="text-sm font-medium text-ink">{strat.name}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-ink-muted">
                    <span className="font-mono">{strat.handle}</span>
                    <span>·</span>
                    <span>{strat.laneScope}</span>
                  </div>
                </div>

                <MiniSparkline data={strat.sparkline30d} />

                <div className="flex items-center gap-5 text-right">
                  <div>
                    <FormattedNumber
                      value={strat.realized30dPnlPct}
                      type="percent"
                      signed
                      className="text-sm font-semibold text-armed"
                    />
                    <div className="text-[10px] text-ink-muted">30d Realized</div>
                  </div>
                  <div>
                    <FormattedNumber
                      value={strat.maxDrawdownPct}
                      type="percent"
                      className="text-sm font-medium text-ink"
                    />
                    <div className="text-[10px] text-ink-muted">Max DD</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

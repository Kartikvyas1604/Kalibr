"use client";

import { useMemo, useState } from "react";
import { Fingerprint, ShieldAlert, ShieldCheck, Zap } from "lucide-react";
import { PasskeyCoSignModal } from "@/components/firewall/passkey-cosign-modal";
import { TokenRiskInspector } from "@/components/firewall/token-risk-inspector";
import { TxProofCard } from "@/components/firewall/tx-proof-card";
import { useAegis, type JudgeScenarioKey } from "@/components/providers/aegis-provider";
import { StaggerItem } from "@/components/ui/motion-primitives";
import type { ExecutionLane } from "@/lib/kalibr-math";
import { cn } from "@/lib/utils";

type LaneFilter = "ALL" | ExecutionLane;

export default function FirewallPage() {
  const { events, pendingCoSign, triggerAgentScenario, setPendingCoSign, tier } = useAegis();
  const [filter, setFilter] = useState<LaneFilter>("ALL");

  const filteredEvents = useMemo(() => {
    if (filter === "ALL") return events;
    return events.filter((ev) => ev.lane === filter);
  }, [events, filter]);

  const triggers: {
    key: JudgeScenarioKey;
    title: string;
    subtitle: string;
    tone: "armed" | "passkey" | "blocked";
  }[] = [
    {
      key: "FAST_LANE_SAFE",
      title: "Fast Lane: SOL Safe",
      subtitle: "0ms Pyth ≤ S_max(t)",
      tone: "armed",
    },
    {
      key: "DEEP_RISK_JUP",
      title: "Deep Risk: JUP Swap",
      subtitle:
        tier === "TIER_2_PYTH_FALLBACK"
          ? "Blocked under Tier 2 fallback"
          : "98B Ed25519 Quorum",
      tone: tier === "TIER_2_PYTH_FALLBACK" ? "blocked" : "armed",
    },
    {
      key: "OVER_CAP_ESCALATE",
      title: "Escalate: Over-Cap SOL",
      subtitle: "Triggers Passkey Co-Sign Modal",
      tone: "passkey",
    },
    {
      key: "RISKY_TOKEN_BLOCK",
      title: "Block: Mintable Risk Pool",
      subtitle: "Fails Mint/Freeze + Liq policy",
      tone: "blocked",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-armed">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>FR-06 · Live Execution Firewall & Co-Sign</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Atomic Execution Audit & Biometric Firewall
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Every bot swap is inspected on-chain. Over-limit or flagged trades pause and
            escalate to your FaceID/TouchID Passkey.
          </p>
        </div>

        {pendingCoSign ? (
          <button
            type="button"
            onClick={() => setPendingCoSign(pendingCoSign)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-passkey px-4 text-xs font-semibold text-ink animate-pulse"
          >
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
            <span>Open Pending Co-Sign</span>
          </button>
        ) : null}
      </div>

      {/* Judge Interactive Trade Trigger Panel */}
      <section className="rounded-2xl border border-white/15 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Trigger Live Agent Trade (Safe vs Risky)
            </h2>
            <p className="text-xs text-ink-secondary">
              Runs deterministic KALIBR-1 math against your current Vault Policy & 3-Tier Posture.
            </p>
          </div>
          <span className="font-mono text-[11px] text-ink-muted">
            Interactive Judge Verification
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {triggers.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => triggerAgentScenario(item.key)}
              className={cn(
                "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors duration-100 active:translate-y-px",
                item.tone === "armed" &&
                  "border-armed/30 bg-armed/10 hover:bg-armed/15",
                item.tone === "passkey" &&
                  "border-passkey/35 bg-passkey/10 hover:bg-passkey/20",
                item.tone === "blocked" &&
                  "border-blocked/30 bg-blocked/10 hover:bg-blocked/15"
              )}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                {item.tone === "armed" ? (
                  <Zap className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
                ) : item.tone === "passkey" ? (
                  <Fingerprint className="h-3.5 w-3.5 text-passkey" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5 text-blocked" aria-hidden="true" />
                )}
                <span>{item.title}</span>
              </span>
              <span className="mt-1 font-mono text-[11px] text-ink-secondary">
                {item.subtitle}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-surface p-1">
          {(
            [
              { id: "ALL", label: "All Events" },
              { id: "FAST_LANE", label: "Fast Lane" },
              { id: "DEEP_RISK_LANE", label: "Deep Risk" },
              { id: "PASSKEY_OVERRIDE", label: "Passkey Signed" },
              { id: "BLOCKED", label: "Blocked" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-100",
                filter === tab.id
                  ? "bg-elevated text-ink"
                  : "text-ink-secondary hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-ink-muted">
          Showing {filteredEvents.length} of {events.length} executions
        </span>
      </div>

      {/* Live Execution Feed */}
      <TokenRiskInspector />

      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-surface p-10 text-center text-sm text-ink-secondary">
          No executions match this lane filter yet. Trigger an agent trade above to inspect it.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredEvents.map((ev, idx) => (
            <StaggerItem key={ev.id} index={idx}>
              <TxProofCard event={ev} />
            </StaggerItem>
          ))}
        </div>
      )}

      <PasskeyCoSignModal />
    </div>
  );
}

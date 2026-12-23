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
          <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#737373]">
            <ShieldCheck className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            <span>FR-06 · Live Execution Firewall & Co-Sign</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-white">
            Atomic Execution{" "}
            <span className="font-display italic font-normal text-[#D4D4D4]">
              Firewall
            </span>
          </h1>
          <p className="mt-1 text-sm text-[#A3A3A3]">
            Every bot swap is inspected on-chain. Over-limit or flagged trades pause and
            escalate to your FaceID/TouchID Passkey.
          </p>
        </div>

        {pendingCoSign ? (
          <button
            type="button"
            onClick={() => setPendingCoSign(pendingCoSign)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-black animate-pulse"
          >
            <Fingerprint className="h-4 w-4" aria-hidden="true" />
            <span>Open Pending Co-Sign</span>
          </button>
        ) : null}
      </div>

      {/* Judge Interactive Trade Trigger Panel */}
      <section className="rounded-2xl border border-white/15 bg-[#0A0A0A] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Trigger Live Agent Trade (Safe vs Risky)
            </h2>
            <p className="text-xs text-[#A3A3A3]">
              Runs deterministic KALIBR-1 math against your current Vault Policy & 3-Tier Posture.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#737373]">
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
                "flex flex-col items-start rounded-xl border p-3.5 text-left transition-all duration-100 active:scale-[0.98]",
                item.tone === "armed" &&
                  "border-white/25 bg-[#050505] hover:border-white/50 hover:bg-[#141414]",
                item.tone === "passkey" &&
                  "border-white bg-white text-black hover:bg-[#E5E5E5]",
                item.tone === "blocked" &&
                  "border-dashed border-white/35 bg-black hover:border-white/60 hover:bg-[#141414]"
              )}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 text-xs font-semibold",
                  item.tone === "passkey" ? "text-black" : "text-white"
                )}
              >
                {item.tone === "armed" ? (
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                ) : item.tone === "passkey" ? (
                  <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{item.title}</span>
              </span>
              <span
                className={cn(
                  "mt-1 font-mono text-[11px]",
                  item.tone === "passkey" ? "text-black/75" : "text-[#737373]"
                )}
              >
                {item.subtitle}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Token Risk Inspector */}
      <TokenRiskInspector />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/12 bg-[#0A0A0A] p-1">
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
                  ? "bg-white text-black"
                  : "text-[#A3A3A3] hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-[#737373]">
          Showing {filteredEvents.length} of {events.length} executions
        </span>
      </div>

      {/* Live Execution Feed */}
      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-white/12 bg-[#0A0A0A] p-10 text-center text-sm text-[#A3A3A3]">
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

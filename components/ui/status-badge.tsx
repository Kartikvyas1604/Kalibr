import {
  Fingerprint,
  PauseCircle,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Zap,
} from "lucide-react";
import type { ExecutionLane, VaultMode } from "@/lib/kalibr-math";
import { cn } from "@/lib/utils";

export function LaneBadge({ lane }: { lane: ExecutionLane }) {
  const config: Record<
    ExecutionLane,
    { label: string; classes: string; icon: typeof Zap }
  > = {
    FAST_LANE: {
      label: "0ms Fast Lane",
      classes: "border-armed/30 bg-armed/10 text-armed",
      icon: Zap,
    },
    DEEP_RISK_LANE: {
      label: "Deep Risk Quorum",
      classes: "border-armed/30 bg-armed/10 text-armed",
      icon: ShieldCheck,
    },
    PASSKEY_OVERRIDE: {
      label: "Passkey secp256r1",
      classes: "border-passkey/35 bg-passkey/15 text-passkey",
      icon: Fingerprint,
    },
    BLOCKED: {
      label: "Blocked On-Chain",
      classes: "border-blocked/35 bg-blocked/10 text-blocked",
      icon: ShieldOff,
    },
  };

  const item = config[lane];
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
        item.classes
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
}

export function VaultModeBadge({ mode }: { mode: VaultMode }) {
  const config: Record<
    VaultMode,
    { label: string; classes: string; icon: typeof ShieldCheck }
  > = {
    ARMED: {
      label: "ARMED",
      classes: "border-armed/35 bg-armed/10 text-armed",
      icon: ShieldCheck,
    },
    REDUCE_ONLY: {
      label: "REDUCE_ONLY",
      classes: "border-warning/35 bg-warning/10 text-warning",
      icon: ShieldAlert,
    },
    PAUSED: {
      label: "PAUSED",
      classes: "border-blocked/35 bg-blocked/10 text-blocked",
      icon: PauseCircle,
    },
  };

  const item = config[mode];
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide",
        item.classes
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
}

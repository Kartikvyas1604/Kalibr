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
    { label: string; classes: string; dot: string; icon: typeof Zap }
  > = {
    FAST_LANE: {
      label: "0ms Fast Lane",
      classes: "border-white/25 bg-white/10 text-white",
      dot: "bg-white",
      icon: Zap,
    },
    DEEP_RISK_LANE: {
      label: "Deep Risk Quorum",
      classes: "border-white/25 bg-white/5 text-white",
      dot: "bg-white/80",
      icon: ShieldCheck,
    },
    PASSKEY_OVERRIDE: {
      label: "Passkey secp256r1",
      classes: "border-white bg-white text-black font-semibold",
      dot: "bg-black",
      icon: Fingerprint,
    },
    BLOCKED: {
      label: "Blocked On-Chain",
      classes: "border-dashed border-white/40 bg-black text-[#D4D4D4]",
      dot: "bg-[#737373]",
      icon: ShieldOff,
    },
  };

  const item = config[lane];
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px]",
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
      classes: "border-white bg-white text-black",
      icon: ShieldCheck,
    },
    REDUCE_ONLY: {
      label: "REDUCE_ONLY",
      classes: "border-dashed border-white/60 bg-black text-white",
      icon: ShieldAlert,
    },
    PAUSED: {
      label: "PAUSED",
      classes: "border-white/25 bg-[#141414] text-[#A3A3A3]",
      icon: PauseCircle,
    },
  };

  const item = config[mode];
  const Icon = item.icon;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wide",
        item.classes
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
}

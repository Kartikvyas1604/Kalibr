import { ArrowRight, CheckCircle2, Fingerprint, Lock, ShieldAlert, Zap } from "lucide-react";
import type { ExecutionLane } from "@/lib/kalibr-math";
import { cn } from "@/lib/utils";

interface AtomicPipelineVizProps {
  lane: ExecutionLane;
  tokenSymbol: string;
  amountUsd: number;
  sMaxUsd: number;
}

export function AtomicPipelineViz({
  lane,
  tokenSymbol,
  amountUsd,
  sMaxUsd,
}: AtomicPipelineVizProps) {
  const isBlocked = lane === "BLOCKED";
  const isPasskey = lane === "PASSKEY_OVERRIDE";
  const isFast = lane === "FAST_LANE";

  const ix0Title = isFast
    ? "ix[0] Fast Lane (Omitted)"
    : isPasskey
      ? "ix[0] Secp256r1SigVerify"
      : "ix[0] Ed25519SigVerify";

  const ix0Sub = isFast
    ? "0ms off-chain latency · Pyth on-chain"
    : isPasskey
      ? "WebAuthn FaceID / TouchID Low-S 64B"
      : "3-of-5 Quorum over 98B RiskAttestation";

  const steps = [
    {
      id: "ix0",
      title: ix0Title,
      detail: ix0Sub,
      icon: isPasskey ? Fingerprint : isFast ? Zap : Lock,
      state: isBlocked ? "blocked" : isPasskey ? "passkey" : "armed",
    },
    {
      id: "ix1",
      title: "ix[1] begin_guarded_swap",
      detail: `Checks $${amountUsd.toLocaleString()} ≤ S_max $${sMaxUsd.toLocaleString()} + scans ix[3]`,
      icon: ShieldAlert,
      state: isBlocked ? "blocked" : isPasskey ? "passkey" : "armed",
    },
    {
      id: "ix2",
      title: `ix[2] SPL Swap → ${tokenSymbol}`,
      detail: "Executor ATA → Vault-owned destination ATA",
      icon: ArrowRight,
      state: isBlocked ? "idle" : "armed",
    },
    {
      id: "ix3",
      title: "ix[3] finalize_guarded_swap",
      detail: "Asserts Δ_dest ≥ min_out & 0 dust left",
      icon: CheckCircle2,
      state: isBlocked ? "idle" : "armed",
    },
  ] as const;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-ink-muted">
        <span>Single-Tx Atomic Flash-Guard Layout</span>
        <span>0 Base-Unit Skim</span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className={cn(
                "rounded-xl border px-3 py-2.5 transition-colors duration-150",
                step.state === "armed" && "border-armed/25 bg-armed/5",
                step.state === "passkey" && "border-passkey/35 bg-passkey/10",
                step.state === "blocked" && "border-blocked/35 bg-blocked/10",
                step.state === "idle" && "border-white/10 bg-canvas/50 opacity-55"
              )}
            >
              <div className="flex items-center gap-2">
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    step.state === "armed" && "text-armed",
                    step.state === "passkey" && "text-passkey",
                    step.state === "blocked" && "text-blocked",
                    step.state === "idle" && "text-ink-muted"
                  )}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-medium text-ink">{step.title}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
                {step.detail}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

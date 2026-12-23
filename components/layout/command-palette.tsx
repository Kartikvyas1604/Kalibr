"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Fingerprint,
  Layers,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import { TOKEN_RISK_CATALOG, VERIFIED_STRATEGIES } from "@/lib/aegis-data";
import { cn } from "@/lib/utils";

interface PaletteItem {
  id: string;
  group: "Routes" | "Judge Scenarios" | "Verified Strategies" | "Token Risk Profiles";
  title: string;
  subtitle: string;
  badge?: string;
  action: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setTier,
    triggerAgentScenario,
    simulateDrawdownShock,
  } = useAegis();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo<PaletteItem[]>(() => {
    const routes: PaletteItem[] = [
      {
        id: "route-overview",
        group: "Routes",
        title: "Overview & KALIBR-1 Sandbox",
        subtitle: "Interactive Dual-Lane atomic proof & risk engine simulator",
        action: () => router.push("/"),
      },
      {
        id: "route-vault",
        group: "Routes",
        title: "Smart Vault & Passkey Onboarding",
        subtitle: "Bind secp256r1 Passkey, tune KALIBR-1 caps, manage delegates",
        action: () => router.push("/vault"),
      },
      {
        id: "route-marketplace",
        group: "Routes",
        title: "Verified Strategy Marketplace",
        subtitle: "On-chain audited AI & quant bots with HWM performance fees",
        action: () => router.push("/marketplace"),
      },
      {
        id: "route-firewall",
        group: "Routes",
        title: "Live Execution Firewall & Co-Sign",
        subtitle: "Atomic instruction proofs, live feed, and biometric override modal",
        action: () => router.push("/firewall"),
      },
    ];

    const scenarios: PaletteItem[] = [
      {
        id: "scen-tier2",
        group: "Judge Scenarios",
        title: "Test Tier 2: Off-Chain Oracle Outage",
        subtitle: "Drops cap to 50% S_max(t) via on-chain Pyth & blocks long-tail",
        badge: "FAILOVER",
        action: () => {
          setTier("TIER_2_PYTH_FALLBACK");
        },
      },
      {
        id: "scen-tier1",
        group: "Judge Scenarios",
        title: "Restore Tier 1: Quorum Healthy",
        subtitle: "Restores 100% S_max(t) Fast Lane + Deep Risk Lane",
        badge: "RECOVERY",
        action: () => {
          setTier("TIER_1_QUORUM");
        },
      },
      {
        id: "scen-cosign",
        group: "Judge Scenarios",
        title: "Trigger Over-Cap Passkey Escalation",
        subtitle: "Bot attempts swap > S_max(t) → opens secp256r1 Biometric Modal",
        badge: "PASSKEY",
        action: () => {
          router.push("/firewall");
          triggerAgentScenario("OVER_CAP_ESCALATE");
        },
      },
      {
        id: "scen-drawdown",
        group: "Judge Scenarios",
        title: "Simulate -3.5% Intraday Drawdown Shock",
        subtitle: "Trips Equation 2 kill-switch into REDUCE_ONLY on-chain state",
        badge: "KILL-SWITCH",
        action: () => {
          simulateDrawdownShock(3.5);
          router.push("/vault");
        },
      },
    ];

    const strategies: PaletteItem[] = VERIFIED_STRATEGIES.map((s) => ({
      id: `strat-${s.id}`,
      group: "Verified Strategies",
      title: s.name,
      subtitle: `${s.handle} · ${s.laneScope} · 30d +${s.realized30dPnlPct.toFixed(2)}%`,
      badge: s.category,
      action: () => router.push("/marketplace"),
    }));

    const tokens: PaletteItem[] = TOKEN_RISK_CATALOG.map((t) => ({
      id: `tok-${t.symbol}`,
      group: "Token Risk Profiles",
      title: `${t.symbol} — ${t.name}`,
      subtitle: `Liq $${(t.poolLiquidityUsd / 1e6).toFixed(2)}M · Vol ${t.realizedVolBps} bps`,
      badge: t.isBlueChip ? "FAST LANE" : t.mintAuthorityActive ? "FLAGGED" : "DEEP RISK",
      action: () => router.push("/firewall"),
    }));

    return [...routes, ...scenarios, ...strategies, ...tokens];
  }, [router, setTier, simulateDrawdownShock, triggerAgentScenario]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.badge?.toLowerCase().includes(q) ?? false)
    );
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, commandPaletteOpen]);

  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === "Enter" && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandPaletteOpen, filtered, selectedIndex, setCommandPaletteOpen]);

  const getIcon = (group: PaletteItem["group"]) => {
    switch (group) {
      case "Routes":
        return Layers;
      case "Judge Scenarios":
        return Zap;
      case "Verified Strategies":
        return Activity;
      case "Token Risk Profiles":
        return ShieldAlert;
    }
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Aegis Command Palette"
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-28"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setCommandPaletteOpen(false)}
            className="fixed inset-0 bg-canvas/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ type: "spring", visualDuration: 0.25, bounce: 0.12 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <Search className="h-4 w-4 text-ink-muted shrink-0" aria-hidden="true" />
              <label htmlFor="aegis-cmd-search" className="sr-only">
                Search routes, strategies, tokens, or simulation scenarios
              </label>
              <input
                id="aegis-cmd-search"
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to /vault, /marketplace, /firewall, or trigger a test..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCommandPaletteOpen(false)}
                className="rounded border border-white/15 px-1.5 py-0.5 font-mono text-[10px] text-ink-muted hover:text-ink"
              >
                ESC
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <div className="px-4 py-10 text-center text-sm text-ink-secondary">
                  No matching terminal commands. Try searching{" "}
                  <span className="font-mono text-ink">Passkey</span>,{" "}
                  <span className="font-mono text-ink">SOL</span>, or{" "}
                  <span className="font-mono text-ink">Tier 2</span>.
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = getIcon(item.group);
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => {
                        item.action();
                        setCommandPaletteOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-100",
                        active ? "bg-elevated" : "hover:bg-white/5"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10",
                          item.group === "Judge Scenarios"
                            ? "bg-passkey/15 text-passkey"
                            : "bg-canvas text-ink-secondary"
                        )}
                      >
                        {item.badge === "PASSKEY" ? (
                          <Fingerprint className="h-4 w-4" aria-hidden="true" />
                        ) : item.group === "Routes" && item.id === "route-vault" ? (
                          <Shield className="h-4 w-4" aria-hidden="true" />
                        ) : item.group === "Routes" && item.id === "route-firewall" ? (
                          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-ink">
                            {item.title}
                          </span>
                          {item.badge ? (
                            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                              {item.badge}
                            </span>
                          ) : null}
                        </span>
                        <span className="block truncate text-xs text-ink-secondary">
                          {item.subtitle}
                        </span>
                      </span>
                      <ArrowRight
                        className={cn(
                          "h-3.5 w-3.5 shrink-0 transition-opacity duration-100",
                          active ? "opacity-100 text-armed" : "opacity-0"
                        )}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

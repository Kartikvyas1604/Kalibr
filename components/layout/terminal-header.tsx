"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Check,
  ChevronDown,
  Copy,
  Fingerprint,
  Layers,
  LogOut,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useAegis } from "@/components/providers/aegis-provider";
import type { OperationalTier } from "@/lib/kalibr-math";
import { cn, truncateAddress } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Layers },
  { href: "/vault", label: "Vault", icon: Shield },
  { href: "/marketplace", label: "Marketplace", icon: Activity },
  { href: "/firewall", label: "Firewall", icon: ShieldCheck },
] as const;

const TIER_META: Record<
  OperationalTier,
  { short: string; detail: string; dotClass: string; textClass: string }
> = {
  TIER_1_QUORUM: {
    short: "Tier 1 · Quorum",
    detail: "100% S_max(t) · Fast + Deep Risk",
    dotClass: "bg-armed",
    textClass: "text-armed",
  },
  TIER_2_PYTH_FALLBACK: {
    short: "Tier 2 · Pyth 50%",
    detail: "50% Cap · Blue-Chip Exits Only",
    dotClass: "bg-warning",
    textClass: "text-warning",
  },
  TIER_3_OWNER_EXIT: {
    short: "Tier 3 · Owner Exit",
    detail: "Bots Halted · Direct Owner Withdrawal",
    dotClass: "bg-blocked",
    textClass: "text-blocked",
  },
};

export function TerminalHeader() {
  const pathname = usePathname();
  const {
    tier,
    setTier,
    vault,
    pendingCoSign,
    walletConnecting,
    connectWallet,
    disconnectWallet,
    setCommandPaletteOpen,
  } = useAegis();

  const [tierMenuOpen, setTierMenuOpen] = useState(false);
  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);

  const tierInfo = TIER_META[tier];

  const handleCopyAddress = () => {
    if (!vault.walletAddress) return;
    void navigator.clipboard.writeText(vault.walletAddress);
    setCopiedAddr(true);
    window.setTimeout(() => setCopiedAddr(false), 1500);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Brand + Cluster */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-lg py-1 pr-2 focus-visible:ring-2 focus-visible:ring-armed"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-armed/30 bg-armed/10 text-armed transition-colors duration-150 group-hover:bg-armed/20">
              <Shield className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-none whitespace-nowrap">
              <span className="text-sm font-semibold tracking-tight text-ink">
                AEGIS
              </span>
              <span className="font-mono text-[10px] tracking-widest text-ink-muted whitespace-nowrap">
                KALIBR-1
              </span>
            </span>
          </Link>

          <span
            title="Active Solana Devnet verification environment"
            className="hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-warning"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-warning" aria-hidden="true" />
            DEVNET
          </span>
        </div>

        {/* Center: Primary Route Tabs (Desktop lg+) */}
        <nav
          aria-label="Primary Terminal Navigation"
          className="hidden lg:flex items-center gap-1 rounded-xl border border-white/10 bg-surface/80 p-1"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const showAlertBadge = item.href === "/firewall" && pendingCoSign !== null;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors duration-150",
                  isActive
                    ? "bg-elevated text-ink shadow-sm"
                    : "text-ink-secondary hover:bg-white/5 hover:text-ink"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5 -mt-px",
                    isActive ? "text-armed" : "text-ink-muted"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
                {showAlertBadge ? (
                  <span
                    className="inline-flex h-2 w-2 rounded-full bg-passkey animate-pulse"
                    aria-label="Pending Passkey co-sign"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Right: Cmd+K, 3-Tier Posture, Wallet */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open command palette (Command+K)"
            className="hidden xl:inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-white/10 bg-surface px-3 text-xs text-ink-secondary transition-colors duration-100 hover:border-white/20 hover:text-ink"
          >
            <Search className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            <span>Search</span>
            <kbd className="rounded border border-white/15 bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
              ⌘K
            </kbd>
          </button>

          {/* 3-Tier Failover Posture Switcher */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => {
                setTierMenuOpen((prev) => !prev);
                setWalletMenuOpen(false);
              }}
              aria-expanded={tierMenuOpen}
              aria-label="Switch 3-tier oracle operational posture"
              className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-white/10 bg-surface px-2.5 sm:px-3 text-xs font-medium text-ink transition-colors duration-100 hover:border-white/20"
            >
              <span className={cn("h-2 w-2 rounded-full", tierInfo.dotClass)} aria-hidden="true" />
              <span className="hidden sm:inline font-mono">{tierInfo.short}</span>
              <span className="sm:hidden font-mono">T{tier.charAt(5)}</span>
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
            </button>

            {tierMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 rounded-xl border border-white/15 bg-surface p-1.5 shadow-2xl"
              >
                <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                  3-Tier Oracle Failover Posture
                </div>
                {(Object.keys(TIER_META) as OperationalTier[]).map((tKey) => {
                  const meta = TIER_META[tKey];
                  const selected = tier === tKey;
                  return (
                    <button
                      key={tKey}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setTier(tKey);
                        setTierMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-100",
                        selected ? "bg-elevated" : "hover:bg-white/5"
                      )}
                    >
                      <span
                        className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", meta.dotClass)}
                        aria-hidden="true"
                      />
                      <span className="flex-1">
                        <span className="flex items-center justify-between text-xs font-medium text-ink">
                          {meta.short}
                          {selected ? (
                            <Check className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
                          ) : null}
                        </span>
                        <span className="block text-[11px] text-ink-secondary">{meta.detail}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* 3-State Solana Wallet & Passkey Button */}
          <div className="relative shrink-0">
            {!vault.walletConnected ? (
              <button
                type="button"
                disabled={walletConnecting}
                onClick={() => {
                  setWalletMenuOpen((prev) => !prev);
                  setTierMenuOpen(false);
                }}
                className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-2 rounded-lg bg-armed px-3 sm:px-3.5 text-xs font-semibold text-canvas transition-transform duration-100 hover:brightness-110 active:translate-y-px disabled:opacity-60"
              >
                <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{walletConnecting ? "Connecting..." : "Connect Wallet"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setWalletMenuOpen((prev) => !prev);
                  setTierMenuOpen(false);
                }}
                className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-white/15 bg-elevated px-3 text-xs font-medium text-ink transition-colors duration-100 hover:border-white/25"
              >
                <span className="h-2 w-2 rounded-full bg-armed" aria-hidden="true" />
                <span className="font-mono tnum">
                  {truncateAddress(vault.walletAddress ?? "", 4)}
                </span>
                {vault.passkeyBound ? (
                  <span className="inline-flex items-center gap-1 rounded bg-passkey/20 px-1.5 py-0.5 font-mono text-[10px] text-passkey">
                    <Fingerprint className="h-3 w-3" aria-hidden="true" />
                    P-256
                  </span>
                ) : null}
                <ChevronDown className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
              </button>
            )}

            {walletMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-white/15 bg-surface p-1.5 shadow-2xl"
              >
                {!vault.walletConnected ? (
                  <>
                    <div className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                      Select Solana Wallet
                    </div>
                    {(["Phantom", "Solflare", "Backpack", "Devnet Key"] as const).map(
                      (provider) => (
                        <button
                          key={provider}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            void connectWallet(provider);
                            setWalletMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-ink transition-colors duration-100 hover:bg-white/5"
                        >
                          <span>{provider}</span>
                          <span className="font-mono text-[10px] text-ink-muted">
                            {provider === "Devnet Key" ? "Sandbox" : "Adapter"}
                          </span>
                        </button>
                      )
                    )}
                  </>
                ) : (
                  <>
                    <div className="border-b border-white/10 px-2.5 py-2">
                      <div className="text-[11px] text-ink-muted">
                        Connected via {vault.walletProvider}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-ink break-all">
                        {vault.walletAddress}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCopyAddress}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-ink-secondary hover:bg-white/5 hover:text-ink"
                    >
                      {copiedAddr ? (
                        <Check className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedAddr ? "Copied!" : "Copy owner address"}</span>
                    </button>
                    <Link
                      href="/vault"
                      onClick={() => setWalletMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-ink-secondary hover:bg-white/5 hover:text-ink"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Vault & Passkey Settings</span>
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        disconnectWallet();
                        setWalletMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-blocked hover:bg-blocked/10"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Disconnect</span>
                    </button>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Strip */}
      <nav
        aria-label="Mobile Terminal Navigation"
        className="flex lg:hidden items-center justify-around border-t border-white/10 bg-surface/90 px-2 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium",
                isActive ? "bg-elevated text-ink" : "text-ink-secondary"
              )}
            >
              <Icon
                className={cn("h-3.5 w-3.5", isActive ? "text-armed" : "text-ink-muted")}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

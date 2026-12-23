"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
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
import { KalibrLogo } from "@/components/ui/kalibr-logo";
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
  { short: string; compact: string; detail: string; indicator: string }
> = {
  TIER_1_QUORUM: {
    short: "Tier 1 · Quorum",
    compact: "T1",
    detail: "100% S_max(t) · Fast + Deep Risk",
    indicator: "bg-white",
  },
  TIER_2_PYTH_FALLBACK: {
    short: "Tier 2 · Pyth 50%",
    compact: "T2",
    detail: "50% Cap · Blue-Chip Exits Only",
    indicator: "bg-[#A3A3A3] ring-1 ring-white/50",
  },
  TIER_3_OWNER_EXIT: {
    short: "Tier 3 · Owner Exit",
    compact: "T3",
    detail: "Bots Halted · Direct Owner Withdrawal",
    indicator: "border border-white bg-black",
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
    <header className="sticky top-0 z-40 border-b border-white/12 bg-black/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        {/* Left: Kalibr Logo + Devnet Pill */}
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            aria-label="Kalibr Home"
            className="group shrink-0 rounded-lg py-1 pr-1 transition-opacity duration-100 hover:opacity-90"
          >
            <KalibrLogo size={26} showWordmark />
          </Link>

          <span
            title="Active Solana Devnet verification environment"
            className="hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-[#D4D4D4]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
            DEVNET
          </span>
        </div>

        {/* Center: Primary Route Tabs (Desktop lg+) with spring layout pill */}
        <nav
          aria-label="Primary Terminal Navigation"
          className="hidden lg:flex items-center gap-1 rounded-full border border-white/12 bg-[#0A0A0A] p-1"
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
                  "relative inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150",
                  isActive ? "text-black" : "text-[#A3A3A3] hover:text-white"
                )}
              >
                {isActive ? (
                  <motion.span
                    layoutId="kalibr-nav-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-white"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "relative z-10 h-3.5 w-3.5",
                    isActive ? "text-black" : "text-[#737373]"
                  )}
                  aria-hidden="true"
                />
                <span className="relative z-10">{item.label}</span>
                {showAlertBadge ? (
                  <span
                    className={cn(
                      "relative z-10 inline-flex h-2 w-2 rounded-full animate-pulse",
                      isActive ? "bg-black" : "bg-white"
                    )}
                    aria-label="Pending Passkey co-sign"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Right: Cmd+K, 3-Tier Posture, Wallet */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            aria-label="Open command palette (Command+K)"
            className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-2 rounded-lg border border-white/12 bg-[#0A0A0A] px-2.5 xl:px-3 text-xs text-[#A3A3A3] transition-colors duration-100 hover:border-white/30 hover:text-white"
          >
            <Search className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden xl:inline rounded border border-white/15 bg-black px-1.5 py-0.5 font-mono text-[10px] text-[#737373]">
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
              className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-white/12 bg-[#0A0A0A] px-2.5 sm:px-3 text-xs font-medium text-white transition-colors duration-100 hover:border-white/30"
            >
              <span
                className={cn("h-2 w-2 rounded-full shrink-0", tierInfo.indicator)}
                aria-hidden="true"
              />
              <span className="hidden sm:inline font-mono">{tierInfo.short}</span>
              <span className="sm:hidden font-mono">{tierInfo.compact}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
            </button>

            {tierMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-72 rounded-xl border border-white/20 bg-[#0A0A0A] p-1.5 shadow-2xl"
              >
                <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#737373]">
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
                        selected ? "bg-[#141414]" : "hover:bg-white/5"
                      )}
                    >
                      <span
                        className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", meta.indicator)}
                        aria-hidden="true"
                      />
                      <span className="flex-1">
                        <span className="flex items-center justify-between text-xs font-medium text-white">
                          {meta.short}
                          {selected ? (
                            <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                          ) : null}
                        </span>
                        <span className="block text-[11px] text-[#A3A3A3]">{meta.detail}</span>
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
                className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg bg-white px-3 sm:px-3.5 text-xs font-semibold text-black transition-transform duration-100 hover:bg-[#E5E5E5] active:scale-[0.98] disabled:opacity-60"
              >
                <Wallet className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {walletConnecting ? "Connecting..." : "Connect Wallet"}
                </span>
                <span className="sm:hidden">
                  {walletConnecting ? "..." : "Connect"}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setWalletMenuOpen((prev) => !prev);
                  setTierMenuOpen(false);
                }}
                className="inline-flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-lg border border-white/25 bg-[#141414] px-2.5 sm:px-3 text-xs font-medium text-white transition-colors duration-100 hover:border-white/45"
              >
                <span className="h-2 w-2 rounded-full bg-white" aria-hidden="true" />
                <span className="font-mono tnum">
                  {truncateAddress(vault.walletAddress ?? "", 4)}
                </span>
                {vault.passkeyBound ? (
                  <span className="hidden sm:inline-flex items-center gap-1 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-black">
                    <Fingerprint className="h-3 w-3" aria-hidden="true" />
                    P-256
                  </span>
                ) : null}
                <ChevronDown className="h-3.5 w-3.5 text-[#737373]" aria-hidden="true" />
              </button>
            )}

            {walletMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-64 rounded-xl border border-white/20 bg-[#0A0A0A] p-1.5 shadow-2xl"
              >
                {!vault.walletConnected ? (
                  <>
                    <div className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider text-[#737373]">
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
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium text-white transition-colors duration-100 hover:bg-white/10"
                        >
                          <span>{provider}</span>
                          <span className="font-mono text-[10px] text-[#737373]">
                            {provider === "Devnet Key" ? "Sandbox" : "Adapter"}
                          </span>
                        </button>
                      )
                    )}
                  </>
                ) : (
                  <>
                    <div className="border-b border-white/10 px-2.5 py-2">
                      <div className="text-[11px] text-[#737373]">
                        Connected via {vault.walletProvider}
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-white break-all">
                        {vault.walletAddress}
                      </div>
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCopyAddress}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#A3A3A3] hover:bg-white/10 hover:text-white"
                    >
                      {copiedAddr ? (
                        <Check className="h-3.5 w-3.5 text-white" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedAddr ? "Copied!" : "Copy owner address"}</span>
                    </button>
                    <Link
                      href="/vault"
                      onClick={() => setWalletMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-[#A3A3A3] hover:bg-white/10 hover:text-white"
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
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs text-white hover:bg-white/10"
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
        aria-label="Mobile & Tablet Terminal Navigation"
        className="flex lg:hidden items-center justify-around border-t border-white/10 bg-[#050505] px-2 py-1.5"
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
                "flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium transition-colors duration-100",
                isActive ? "bg-white text-black" : "text-[#A3A3A3] hover:text-white"
              )}
            >
              <Icon
                className={cn("h-3.5 w-3.5", isActive ? "text-black" : "text-[#737373]")}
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

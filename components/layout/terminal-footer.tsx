import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";

export function TerminalFooter() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-surface/50">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-ink-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink">
            <ShieldCheck className="h-3.5 w-3.5 text-armed" aria-hidden="true" />
            Non-Custodial Flash-Guard PDA
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
            <Lock className="h-3 w-3 text-passkey" aria-hidden="true" />
            Zero Admin Withdrawal Path · 10 Financial Invariants
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-ink-muted">
          <span>Data powered by CoinGecko API · Pyth Network On-Chain Feeds</span>
          <div className="flex items-center gap-3">
            <Link href="/vault" className="hover:text-ink transition-colors duration-100">
              Vault
            </Link>
            <Link
              href="/marketplace"
              className="hover:text-ink transition-colors duration-100"
            >
              Marketplace
            </Link>
            <Link
              href="/firewall"
              className="hover:text-ink transition-colors duration-100"
            >
              Firewall
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

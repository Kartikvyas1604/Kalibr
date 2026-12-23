import Link from "next/link";
import { Lock } from "lucide-react";
import { KalibrLogo } from "@/components/ui/kalibr-logo";

export function TerminalFooter() {
  return (
    <footer className="mt-auto border-t border-white/12 bg-black">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 text-xs text-[#A3A3A3] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <KalibrLogo size={24} showWordmark />
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#737373]">
            <Lock className="h-3 w-3 text-white" aria-hidden="true" />
            Zero Admin Withdrawal Path · 10 Financial Invariants
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#737373]">
          <span>Data powered by CoinGecko API · Pyth Network On-Chain Feeds</span>
          <div className="flex items-center gap-3 text-[#A3A3A3]">
            <Link href="/vault" className="hover:text-white transition-colors duration-100">
              Vault
            </Link>
            <Link
              href="/marketplace"
              className="hover:text-white transition-colors duration-100"
            >
              Marketplace
            </Link>
            <Link
              href="/firewall"
              className="hover:text-white transition-colors duration-100"
            >
              Firewall
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { CommandPalette } from "@/components/layout/command-palette";
import { TerminalFooter } from "@/components/layout/terminal-footer";
import { TerminalHeader } from "@/components/layout/terminal-header";
import { AegisProvider } from "@/components/providers/aegis-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Aegis Terminal | Non-Custodial AI Trading & KALIBR-1 Flash-Guard Vaults",
  description:
    "Autonomous bots trade inside your WebAuthn secp256r1 Passkey Flash-Guard Smart Vault, bounded on-chain by KALIBR-1 quantitative risk math and 3-tier oracle failover.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${jetbrainsMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas bg-terminal-grid text-ink selection:bg-passkey/30 selection:text-ink">
        <AegisProvider>
          <TerminalHeader />
          <CommandPalette />
          <main className="flex-1">{children}</main>
          <TerminalFooter />
        </AegisProvider>
      </body>
    </html>
  );
}

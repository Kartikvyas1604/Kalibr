import type { Metadata } from "next";
import { IBM_Plex_Mono, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import { CommandPalette } from "@/components/layout/command-palette";
import { TerminalFooter } from "@/components/layout/terminal-footer";
import { TerminalHeader } from "@/components/layout/terminal-header";
import { AegisProvider } from "@/components/providers/aegis-provider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Kalibr | Non-Custodial Autonomous Trading & KALIBR-1 Smart Vaults",
  description:
    "Autonomous bots trade inside your WebAuthn secp256r1 Passkey Flash-Guard Smart Vault, calibrated on-chain by KALIBR-1 quantitative risk math.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${instrumentSerif.variable} ${ibmPlexMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas bg-kalibr-grid text-ink selection:bg-white selection:text-black">
        <AegisProvider>
          <TerminalHeader />
          <CommandPalette />
          <main className="flex-1 min-w-0">{children}</main>
          <TerminalFooter />
        </AegisProvider>
      </body>
    </html>
  );
}

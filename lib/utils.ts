import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind CSS utility classes with deterministic conflict resolution. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Truncate a Solana public key or hex digest into scan-readable `FirstN...LastN`. */
export function truncateAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) {
    return address;
  }
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

/** Format a Unix epoch timestamp (ms) into deterministic HH:MM:SS UTC/local display. */
export function formatTimestamp(tsMs: number): string {
  const d = new Date(tsMs);
  return d.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Build a cluster-aware Solana Explorer URL (defaults to devnet per FR-08). */
export function getExplorerTxUrl(
  signature: string,
  cluster: "devnet" | "mainnet-beta" = "devnet"
): string {
  const suffix = cluster === "mainnet-beta" ? "" : `?cluster=${cluster}`;
  return `https://explorer.solana.com/tx/${signature}${suffix}`;
}

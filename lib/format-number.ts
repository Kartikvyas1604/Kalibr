/**
 * Institutional Number Formatting Engine (Spec v1.0)
 * Responsibility: Deterministic display formatting for fiat, stable, token_amount,
 * token_price, percent, and ratio without scientific notation or signed zero.
 */

export type NumberFormatType =
  | "fiat_value"
  | "stable_value"
  | "token_amount"
  | "token_price"
  | "percent"
  | "ratio";

export type NumberFormatContext = "compact" | "detailed";

export interface FormatNumberOptions {
  type: NumberFormatType;
  context?: NumberFormatContext;
  tokenPriceUsd?: number;
  signed?: boolean;
}

export interface FormattedResult {
  display: string;
  rawCopy: string;
  ariaLabel: string;
  isSubscript: boolean;
  isZero: boolean;
}

const SUBSCRIPT_DIGITS = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"] as const;

function toSubscriptCount(n: number): string {
  return String(n)
    .split("")
    .map((ch) => SUBSCRIPT_DIGITS[Number(ch)] ?? ch)
    .join("");
}

function addCommas(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function trimTrailingZeros(fixedStr: string): string {
  if (!fixedStr.includes(".")) return fixedStr;
  return fixedStr.replace(/\.?0+$/, "");
}

function formatAbbreviated(absValue: number, context: NumberFormatContext): string {
  const tiers = [
    { threshold: 1e12, suffix: "T" },
    { threshold: 1e9, suffix: "B" },
    { threshold: 1e6, suffix: "M" },
    { threshold: 1e3, suffix: "K" },
  ] as const;

  const decimals = context === "compact" ? 1 : 2;
  for (const tier of tiers) {
    if (absValue >= tier.threshold) {
      const scaled = (absValue / tier.threshold).toFixed(decimals);
      const trimmed = scaled.replace(/\.0+$/, "");
      return `${trimmed}${tier.suffix}`;
    }
  }
  return absValue.toFixed(decimals);
}

function formatZeroSubscript(
  absValue: number,
  sigDigits: number
): { formatted: string; expanded: string } | null {
  if (absValue <= 0 || absValue >= 1) return null;
  // Expand to full fixed string up to 18 decimals to avoid scientific notation
  const expandedFull = absValue.toFixed(18);
  const dotIdx = expandedFull.indexOf(".");
  if (dotIdx === -1) return null;

  const frac = expandedFull.slice(dotIdx + 1);
  let leadingZeros = 0;
  while (leadingZeros < frac.length && frac[leadingZeros] === "0") {
    leadingZeros++;
  }
  if (leadingZeros < 3) return null;

  const sigPart = frac.slice(leadingZeros, leadingZeros + sigDigits).padEnd(sigDigits, "0");
  const sub = toSubscriptCount(leadingZeros);
  const trimmedExpanded = trimTrailingZeros(expandedFull);

  return {
    formatted: `0.0${sub}${sigPart}`,
    expanded: trimmedExpanded,
  };
}

function countSigDecimals(absValue: number, sigDigits: number, maxDec: number): number {
  if (absValue === 0) return 2;
  const magnitude = Math.floor(Math.log10(absValue));
  const decimals = Math.max(0, sigDigits - 1 - magnitude);
  return Math.min(maxDec, decimals);
}

/** Converts a QUOTE_SCALE (10^6) bigint into a JS number strictly at the UI display boundary. */
export function quoteBigIntToNumber(quoteAmount: bigint): number {
  return Number(quoteAmount) / 1_000_000;
}

/** Formats numeric values strictly according to the Number Formatting Spec v1.0. */
export function formatInstitutionalNumber(
  value: number | null | undefined,
  options: FormatNumberOptions
): FormattedResult {
  const context = options.context ?? "compact";
  const signed = options.signed ?? false;

  if (value === null || value === undefined || !Number.isFinite(value)) {
    return {
      display: "--",
      rawCopy: "--",
      ariaLabel: "Not available",
      isSubscript: false,
      isZero: false,
    };
  }

  // Catch -0 or floating-point epsilon zero
  const abs = Math.abs(value);
  if (abs === 0 || Object.is(value, -0)) {
    const zeroMap: Record<NumberFormatType, string> = {
      fiat_value: "$0.00",
      stable_value: "$0.00",
      token_amount: "0",
      token_price: "$0.00",
      percent: "0.00%",
      ratio: "0x",
    };
    const zeroStr = zeroMap[options.type];
    return {
      display: zeroStr,
      rawCopy: "0",
      ariaLabel: zeroStr,
      isSubscript: false,
      isZero: true,
    };
  }

  const isNegative = value < 0;
  const signPrefix = isNegative ? "-" : signed ? "+" : "";
  const rawCopy = trimTrailingZeros(value.toFixed(12));

  // Fiat & Stable
  if (options.type === "fiat_value" || options.type === "stable_value") {
    if (abs < 0.005) {
      const tiny = isNegative ? "-<$0.01" : signed ? "+<$0.01" : "<$0.01";
      return { display: tiny, rawCopy, ariaLabel: tiny, isSubscript: false, isZero: false };
    }
    if (context === "compact" && abs >= 1_000) {
      const abbr = `${signPrefix}$${formatAbbreviated(abs, "compact")}`;
      return { display: abbr, rawCopy, ariaLabel: abbr, isSubscript: false, isZero: false };
    }
    const fixed = abs.toFixed(2);
    const [iPart = "0", fPart = "00"] = fixed.split(".");
    const out = `${signPrefix}$${addCommas(iPart)}.${fPart}`;
    return { display: out, rawCopy, ariaLabel: out, isSubscript: false, isZero: false };
  }

  // Percent
  if (options.type === "percent") {
    if (abs < 0.005) {
      const tiny = isNegative ? "-<0.01%" : signed ? "+<0.01%" : "<0.01%";
      return { display: tiny, rawCopy, ariaLabel: tiny, isSubscript: false, isZero: false };
    }
    const dec = abs >= 1_000 ? 0 : abs >= 100 ? 1 : 2;
    const fixed = abs.toFixed(dec);
    const [iPart = "0", fPart] = fixed.split(".");
    const formattedCore = fPart !== undefined ? `${addCommas(iPart)}.${fPart}` : addCommas(iPart);
    const out = `${signPrefix}${formattedCore}%`;
    return { display: out, rawCopy, ariaLabel: out, isSubscript: false, isZero: false };
  }

  // Ratio
  if (options.type === "ratio") {
    if (abs < 0.005) {
      const tiny = isNegative ? "-<0.01x" : "<0.01x";
      return { display: tiny, rawCopy, ariaLabel: tiny, isSubscript: false, isZero: false };
    }
    const fixed = trimTrailingZeros(abs.toFixed(2));
    const [iPart = "0", fPart] = fixed.split(".");
    const core = fPart !== undefined ? `${addCommas(iPart)}.${fPart}` : addCommas(iPart);
    const out = `${signPrefix}${core}x`;
    return { display: out, rawCopy, ariaLabel: out, isSubscript: false, isZero: false };
  }

  // Token Price (never abbreviates; supports zero-subscript)
  if (options.type === "token_price") {
    const sub = formatZeroSubscript(abs, context === "compact" ? 2 : 4);
    if (sub) {
      const out = `${signPrefix}$${sub.formatted}`;
      return {
        display: out,
        rawCopy,
        ariaLabel: `${signPrefix}$${sub.expanded}`,
        isSubscript: true,
        isZero: false,
      };
    }

    let decimals = 2;
    if (abs >= 1_000) {
      decimals = 2;
    } else if (abs >= 100) {
      decimals = context === "compact" ? 0 : 2;
    } else if (abs >= 1) {
      decimals = context === "compact" ? 1 : countSigDecimals(abs, 5, 4);
    } else {
      decimals = countSigDecimals(abs, context === "compact" ? 3 : 5, 8);
    }

    const fixed = abs.toFixed(decimals);
    const [iPart = "0", fPart] = fixed.split(".");
    const core = fPart !== undefined ? `${addCommas(iPart)}.${fPart}` : addCommas(iPart);
    const out = `${signPrefix}$${core}`;
    return { display: out, rawCopy, ariaLabel: out, isSubscript: false, isZero: false };
  }

  // Token Amount
  const sub = formatZeroSubscript(abs, context === "compact" ? 2 : 4);
  if (sub) {
    const out = `${signPrefix}${sub.formatted}`;
    return {
      display: out,
      rawCopy,
      ariaLabel: `${signPrefix}${sub.expanded}`,
      isSubscript: true,
      isZero: false,
    };
  }

  if (context === "compact" && abs >= 1_000) {
    const out = `${signPrefix}${formatAbbreviated(abs, "compact")}`;
    return { display: out, rawCopy, ariaLabel: out, isSubscript: false, isZero: false };
  }

  const threshold = context === "compact" ? 0.01 : 0.0001;
  const maxClamp = context === "compact" ? 6 : 12;
  let decimals = 4;
  if (options.tokenPriceUsd && options.tokenPriceUsd > 0) {
    const computed = Math.ceil(-Math.log10(threshold / options.tokenPriceUsd));
    decimals = Math.max(0, Math.min(maxClamp, computed));
  }

  const rounded = Number(abs.toFixed(decimals));
  if (rounded === 0 && abs > 0) {
    const tiny = context === "compact" ? "<0.001" : `<${(1 / 10 ** decimals).toFixed(decimals)}`;
    return { display: tiny, rawCopy, ariaLabel: tiny, isSubscript: false, isZero: false };
  }

  const fixed = trimTrailingZeros(abs.toFixed(decimals));
  const [iPart = "0", fPart] = fixed.split(".");
  const core = fPart !== undefined ? `${addCommas(iPart)}.${fPart}` : addCommas(iPart);
  const out = `${signPrefix}${core}`;
  return { display: out, rawCopy, ariaLabel: out, isSubscript: false, isZero: false };
}

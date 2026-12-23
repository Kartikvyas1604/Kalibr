"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import {
  formatInstitutionalNumber,
  type NumberFormatContext,
  type NumberFormatType,
} from "@/lib/format-number";
import { cn } from "@/lib/utils";

interface FormattedNumberProps {
  value: number | null | undefined;
  type: NumberFormatType;
  context?: NumberFormatContext;
  tokenPriceUsd?: number;
  signed?: boolean;
  suffix?: string;
  copyable?: boolean;
  className?: string;
}

export function FormattedNumber({
  value,
  type,
  context = "compact",
  tokenPriceUsd,
  signed = false,
  suffix,
  copyable = false,
  className,
}: FormattedNumberProps) {
  const [copied, setCopied] = useState(false);

  const result = formatInstitutionalNumber(value, {
    type,
    context,
    tokenPriceUsd,
    signed,
  });

  const handleCopy = () => {
    if (!copyable || result.rawCopy === "--") return;
    void navigator.clipboard.writeText(result.rawCopy);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  if (copyable) {
    return (
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`${result.ariaLabel}${suffix ? ` ${suffix}` : ""}. Click to copy exact value ${result.rawCopy}`}
        title={`Raw precision: ${result.rawCopy} (click to copy)`}
        className={cn(
          "group inline-flex items-center gap-1.5 font-mono tnum rounded px-1 -mx-1 py-0.5 transition-colors duration-100 hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white",
          className
        )}
      >
        <span>
          {result.display}
          {suffix ? <span className="ml-1 text-ink-secondary">{suffix}</span> : null}
        </span>
        {copied ? (
          <Check className="h-3 w-3 text-white shrink-0" aria-hidden="true" />
        ) : (
          <Copy
            className="h-3 w-3 text-ink-muted opacity-0 group-hover:opacity-100 transition-opacity duration-100 shrink-0"
            aria-hidden="true"
          />
        )}
      </button>
    );
  }

  return (
    <span
      aria-label={`${result.ariaLabel}${suffix ? ` ${suffix}` : ""}`}
      title={result.isSubscript ? `Exact: ${result.rawCopy}` : undefined}
      className={cn("font-mono tnum", className)}
    >
      {result.display}
      {suffix ? <span className="ml-1 text-ink-secondary">{suffix}</span> : null}
    </span>
  );
}

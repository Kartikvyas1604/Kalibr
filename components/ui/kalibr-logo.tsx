import { cn } from "@/lib/utils";

interface KalibrLogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
}

/**
 * Kalibr Brand Mark — Sculptural Chamfered K-Caliper Monogram.
 * Pure monochrome solid geometry with a 45° negative-space calibration slit.
 */
export function KalibrLogo({
  className,
  size = 28,
  showWordmark = false,
}: KalibrLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-150 group-hover:scale-[1.04]"
      >
        {/* Left chamfered Vault monolith pillar */}
        <path
          d="M5 3H8.5L10.5 5V27L8.5 29H5L3 27V5L5 3Z"
          fill="#FFFFFF"
        />
        {/* Upper diagonal calibration blade */}
        <path
          d="M12.5 12.2L21.7 3H26.7L12.5 17.2V12.2Z"
          fill="#FFFFFF"
        />
        {/* Lower caliper jaw separated by exact 45° negative-space slit */}
        <path
          d="M12.5 19.7L28.4 3.8L29 4.4V9.6L20.6 18L29 26.4V29H22L12.5 19.7Z"
          fill="#FFFFFF"
        />
      </svg>

      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className="text-[16px] font-semibold tracking-[-0.035em] text-white">
            Kalibr
          </span>
          <span className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.22em] text-[#737373]">
            KALIBR-1
          </span>
        </span>
      ) : null}
    </span>
  );
}

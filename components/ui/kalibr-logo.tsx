import { cn } from "@/lib/utils";

interface KalibrLogoProps {
  className?: string;
  size?: number;
  showWordmark?: boolean;
}

/**
 * Kalibr Brand Mark — Precision Caliper & Equilibrium Fulcrum Emblem.
 * Pure monochrome geometric vector designed for crisp rendering at 16px–128px.
 */
export function KalibrLogo({
  className,
  size = 32,
  showWordmark = false,
}: KalibrLogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="0.75"
          y="0.75"
          width="30.5"
          height="30.5"
          rx="7.25"
          fill="#000000"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        {/* Outer precision caliper arc */}
        <path
          d="M8.5 7.5V24.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="square"
        />
        {/* Calibrated upper & lower jaw arms */}
        <path
          d="M22.5 8L12.5 16L22.5 24"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        {/* Center equilibrium fulcrum dot */}
        <circle cx="22.5" cy="16" r="2" fill="#FFFFFF" />
        {/* Hairline calibration ticks */}
        <path
          d="M12.5 8.5H15.5M12.5 23.5H15.5"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.2"
        />
      </svg>

      {showWordmark ? (
        <span className="flex flex-col leading-none">
          <span className="text-[15px] font-semibold tracking-[-0.03em] text-white">
            Kalibr
          </span>
          <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#737373]">
            KALIBR-1
          </span>
        </span>
      ) : null}
    </span>
  );
}

"use client";

/**
 * Kalibr Motion Choreography
 * Storyboard (mount -> settled):
 *     0ms : Header, brand mark & primary numeric row immediately legible
 *    30ms : Hero hardware frame & calibration surface settle (spring smooth)
 *    90ms : Interactive sliders & pipeline trace reveal
 *   140ms : Grid & ledger rows stagger cleanly (25ms step)
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export const TIMING = {
  staggerTight: 0.025,
  staggerNormal: 0.045,
  crossFade: 0.14,
  backdropFade: 0.2,
} as const;

export const SPRINGS = {
  smooth: { type: "spring" as const, stiffness: 320, damping: 32 },
  snappy: { type: "spring" as const, stiffness: 420, damping: 32 },
  height: { type: "spring" as const, visualDuration: 0.3, bounce: 0.08 },
  popup: { type: "spring" as const, visualDuration: 0.28, bounce: 0.1 },
} as const;

export function StaggerItem({
  index,
  children,
  className,
}: {
  index: number;
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0.94, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...SPRINGS.snappy,
        delay: Math.min(index, 6) * TIMING.staggerTight,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** ResizeObserver-driven height container (prevents layout-prop jitter). */
export function AnimatedHeight({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | "auto">("auto");
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setHeight(entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      animate={{ height }}
      transition={SPRINGS.height}
      className={cn("overflow-hidden", className)}
    >
      <div ref={innerRef}>{children}</div>
    </motion.div>
  );
}

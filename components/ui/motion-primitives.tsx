"use client";

/**
 * Page & Component Motion Choreography
 * Storyboard (mount -> settled):
 *     0ms : Header & primary KPI row ready
 *    40ms : Stage 1 hero / summary cards settle (spring smooth)
 *   120ms : Stage 2 interactive controls & charts appear
 *   180ms : Stage 3 ledger / grid items stagger (40ms step)
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export const TIMING = {
  staggerTight: 0.04,
  staggerNormal: 0.06,
  stageGapMs: 80,
  crossFade: 0.12,
  backdropFade: 0.22,
} as const;

export const SPRINGS = {
  smooth: { type: "spring" as const, stiffness: 300, damping: 30 },
  snappy: { type: "spring" as const, stiffness: 400, damping: 30 },
  height: { type: "spring" as const, visualDuration: 0.32, bounce: 0.1 },
  popup: { type: "spring" as const, visualDuration: 0.3, bounce: 0.14 },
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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...SPRINGS.snappy,
        delay: Math.min(index, 10) * TIMING.staggerTight,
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

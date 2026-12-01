import { motion, useReducedMotion } from "framer-motion";
import { useMemo } from "react";
import { cn } from "@/lib/utils";

interface SparkBurstProps {
  /** Number of sparks (keep small — this is mounted per interaction). */
  count?: number;
  /** Max travel distance in px. */
  radius?: number;
  className?: string;
  colors?: string[];
}

/**
 * One-shot radial burst of glowing sparks. Mount it to play, unmount to
 * clean up. Transform/opacity only. Renders nothing under reduced motion.
 */
export function SparkBurst({
  count = 10,
  radius = 46,
  className,
  colors = ["#a78bfa", "#22d3ee", "#e0e7ff"],
}: SparkBurstProps) {
  const reduce = useReducedMotion();
  const sparks = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2 ? 0.25 : -0.1);
        const dist = radius * (0.6 + ((i * 37) % 10) / 25);
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist,
          size: 3 + (i % 3),
          color: colors[i % colors.length],
          delay: (i % 4) * 0.02,
        };
      }),
    [count, radius, colors],
  );
  if (reduce) return null;
  return (
    <span
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 m-auto size-0", className)}
    >
      {sparks.map((s, i) => (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          animate={{ x: s.x, y: s.y, scale: 0, opacity: 0 }}
          transition={{ duration: 0.75, delay: s.delay, ease: [0.16, 1, 0.3, 1] }}
          className="absolute -top-1 -left-1 rounded-full"
          style={{
            width: s.size,
            height: s.size,
            background: s.color,
            boxShadow: `0 0 8px 1px ${s.color}`,
          }}
        />
      ))}
    </span>
  );
}

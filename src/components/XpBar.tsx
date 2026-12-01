import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useEffect, useRef } from "react";

export interface XpGain {
  id: number;
  amount: number;
}

interface XpBarProps {
  level: number;
  xpIntoLevel: number;
  xpNeeded: number;
  totalXp: number;
  /** Most recent XP gain; a new `id` plays the floating "+XP" chip. */
  gain?: XpGain | null;
}

/**
 * Experience bar with rune tick marks, a glowing energy head and level
 * roll-over (fills to 100%, flashes, then refills for the new level).
 */
export function XpBar({ level, xpIntoLevel, xpNeeded, totalXp, gain }: XpBarProps) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(100, (xpIntoLevel / xpNeeded) * 100));
  const width = useMotionValue(pct);
  const flash = useMotionValue(0);
  const widthCss = useTransform(width, (v) => `${v}%`);
  const prevLevel = useRef(level);

  useEffect(() => {
    const leveled = level > prevLevel.current;
    prevLevel.current = level;
    if (reduce) {
      width.set(pct);
      return;
    }
    if (leveled) {
      let next: ReturnType<typeof animate> | undefined;
      const fill = animate(width, 100, {
        duration: 0.45,
        ease: "easeIn",
        onComplete: () => {
          animate(flash, [1, 0], { duration: 0.6 });
          width.set(0);
          next = animate(width, pct, { duration: 0.8, ease: [0.16, 1, 0.3, 1] });
        },
      });
      return () => {
        fill.stop();
        next?.stop();
      };
    }
    const c = animate(width, pct, { duration: 0.9, ease: [0.16, 1, 0.3, 1] });
    return () => c.stop();
  }, [level, pct, reduce, width, flash]);

  return (
    <div>
      <div className="mb-1.5 flex items-end justify-between text-[11px] font-semibold">
        <span className="tracking-[0.2em] text-muted-foreground">EXPERIENCE</span>
        <span className="relative text-frost-bright">
          {xpIntoLevel.toLocaleString()} / {xpNeeded.toLocaleString()} XP
          <AnimatePresence>
            {gain && (
              <motion.span
                key={gain.id}
                initial={{ opacity: 0, y: 6, scale: 0.8 }}
                animate={{ opacity: [0, 1, 1, 0], y: -22, scale: 1 }}
                transition={{ duration: 1.6, times: [0, 0.15, 0.7, 1], ease: "easeOut" }}
                className="text-shadow-cyan absolute -top-1 right-0 font-display text-sm font-black whitespace-nowrap text-frost-bright"
              >
                +{gain.amount} XP
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Experience to next level"
        aria-valuemin={0}
        aria-valuemax={xpNeeded}
        aria-valuenow={xpIntoLevel}
        className="xp-track relative h-3.5 overflow-hidden rounded-full ring-1 ring-amethyst/30"
      >
        <motion.div
          className="xp-bar-fill relative h-full overflow-hidden rounded-full"
          style={{ width: widthCss }}
        >
          <span className="shimmer absolute inset-0 block" />
        </motion.div>
        <motion.span
          aria-hidden
          className="absolute top-1/2 -ml-2 size-4 -translate-y-1/2 rounded-full bg-frost-bright/90 blur-[5px]"
          style={{ left: widthCss }}
        />
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-frost-bright"
          style={{ opacity: flash }}
        />
      </div>

      <div className="tnum mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>LV. {level}</span>
        <span>
          {Math.round(pct)}% · {totalXp.toLocaleString()} total XP
        </span>
        <span>LV. {level + 1}</span>
      </div>
    </div>
  );
}

import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const GLYPHS = "ᚨᛒᚲᛞᛖᚠᚷᚺᛁᛃᚲᛚᛗᚾᛟᛈᚱᛊᛏᚢᚹᛉᛇᛜ";

interface RuneCircleProps {
  className?: string;
  /** Slowly rotate the outer and inner rings (CSS, disabled under reduced motion). */
  spin?: boolean;
}

/**
 * A layered magic circle: two rune bands, a hexagram and tick ring.
 * Paths carry `data-rune-stroke` so GSAP timelines can "draw" them in.
 */
export const RuneCircle = forwardRef<HTMLDivElement, RuneCircleProps>(
  function RuneCircle({ className, spin = true }, ref) {
    const outerGlyphs = GLYPHS.split("");
    const innerGlyphs = GLYPHS.slice(0, 12).split("");
    return (
      // Each ring is its own <svg> rotated as a whole element so the spin is
      // a compositor-only transform instead of an SVG repaint every frame.
      <div ref={ref} aria-hidden className={cn("pointer-events-none select-none", className)}>
        <svg
          viewBox="0 0 400 400"
          className={cn("absolute inset-0 size-full will-change-transform", spin && "animate-spin-slow")}
        >
        <defs>
          <linearGradient id="rune-stroke" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="55%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <g>
          <circle data-rune-stroke cx="200" cy="200" r="190" fill="none" stroke="url(#rune-stroke)" strokeWidth="1.2" opacity="0.8" />
          <circle data-rune-stroke cx="200" cy="200" r="168" fill="none" stroke="url(#rune-stroke)" strokeWidth="0.8" opacity="0.6" />
          {outerGlyphs.map((g, i) => {
            const a = (i / outerGlyphs.length) * 360;
            return (
              <text
                key={i}
                data-rune-glyph
                x="200"
                y="27"
                transform={`rotate(${a} 200 200)`}
                textAnchor="middle"
                fontSize="15"
                fill="#c4b5fd"
                opacity="0.75"
              >
                {g}
              </text>
            );
          })}
          {Array.from({ length: 72 }).map((_, i) => (
            <line
              key={i}
              x1="200"
              y1="36"
              x2="200"
              y2={i % 6 === 0 ? 46 : 41}
              transform={`rotate(${i * 5} 200 200)`}
              stroke="#22d3ee"
              strokeWidth="0.8"
              opacity="0.45"
            />
          ))}
        </g>
        </svg>

        <svg
          viewBox="0 0 400 400"
          className={cn("absolute inset-0 size-full will-change-transform", spin && "animate-spin-slower-reverse")}
        >
        <defs>
          <linearGradient id="rune-stroke-inner" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a78bfa" />
            <stop offset="55%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <g>
          <circle data-rune-stroke cx="200" cy="200" r="132" fill="none" stroke="url(#rune-stroke-inner)" strokeWidth="1" opacity="0.7" />
          <polygon data-rune-stroke points="200,72 310.85,264 89.15,264" fill="none" stroke="url(#rune-stroke-inner)" strokeWidth="1" opacity="0.65" />
          <polygon data-rune-stroke points="200,328 89.15,136 310.85,136" fill="none" stroke="url(#rune-stroke-inner)" strokeWidth="1" opacity="0.65" />
          {innerGlyphs.map((g, i) => {
            const a = (i / innerGlyphs.length) * 360 + 15;
            return (
              <text
                key={i}
                data-rune-glyph
                x="200"
                y="84"
                transform={`rotate(${a} 200 200)`}
                textAnchor="middle"
                fontSize="12"
                fill="#67e8f9"
                opacity="0.7"
              >
                {g}
              </text>
            );
          })}
          <circle data-rune-stroke cx="200" cy="200" r="58" fill="none" stroke="url(#rune-stroke-inner)" strokeWidth="1.4" opacity="0.8" />
        </g>
        </svg>
      </div>
    );
  },
);

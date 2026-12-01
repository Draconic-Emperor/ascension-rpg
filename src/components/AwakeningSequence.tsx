import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { RuneCircle } from "@/components/fx/RuneCircle";
import { classMeta, type ClassId } from "@/lib/game";
import { prefersReducedMotion } from "@/lib/motion";

interface AwakeningSequenceProps {
  name: string;
  classId: ClassId;
  /** Called when the player enters the System (creates the real profile). */
  onComplete: () => void;
}

/**
 * Full-screen awakening cinematic shown between character creation and the
 * dashboard. The profile is only created when the player continues, so the
 * underlying creation flow is unchanged. Skippable and reduced-motion safe.
 */
export function AwakeningSequence({ name, classId, onComplete }: AwakeningSequenceProps) {
  const root = useRef<HTMLDivElement | null>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const [ready, setReady] = useState(false);
  const meta = classMeta(classId);
  const Icon = meta.icon;

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) {
        setReady(true);
        return;
      }
      const strokes = root.current ? Array.from(root.current.querySelectorAll<SVGGeometryElement>("[data-rune-stroke]")) : [];
      strokes.forEach((p) => {
        const len = p.getTotalLength?.() ?? 1200;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      tl.current = gsap
        .timeline({ onComplete: () => setReady(true) })
        .from(q("[data-sys]"), { autoAlpha: 0, y: 10, duration: 0.5, ease: "power2.out" })
        .to(strokes, { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut", stagger: 0.05 }, "<0.2")
        .from(q("[data-rune-glyph]"), { autoAlpha: 0, duration: 0.25, stagger: 0.02 }, "<0.3")
        .from(q("[data-pillar]"), { scaleY: 0, autoAlpha: 0, duration: 0.6, ease: "expo.out" }, "-=0.3")
        .from(q("[data-sigil]"), { scale: 0, rotation: -180, autoAlpha: 0, duration: 0.9, ease: "back.out(1.8)" }, "<0.1")
        .to(q("[data-flash]"), { autoAlpha: 0.9, duration: 0.08 }, "-=0.2")
        .to(q("[data-flash]"), { autoAlpha: 0, duration: 0.7 })
        .from(q("[data-title] span"), { autoAlpha: 0, y: 24, rotationX: -90, duration: 0.6, stagger: 0.04, ease: "back.out(2)" }, "<")
        .from(q("[data-line]"), { autoAlpha: 0, y: 12, duration: 0.45, stagger: 0.12 }, "-=0.2");
    },
    { scope: root },
  );

  const skip = () => {
    tl.current?.progress(1);
    setReady(true);
  };

  const title = "PLAYER AWAKENED";

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Awakening"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-obsidian/95 px-4 backdrop-blur-sm"
    >
      <p data-sys className="font-display text-[11px] font-bold tracking-[0.4em] text-frost-bright sm:text-xs">
        [ SYSTEM MESSAGE ]
      </p>

      <div className="relative mt-4 flex size-[min(78vw,360px)] items-center justify-center">
        <div className="absolute inset-[15%] rounded-full bg-amethyst/15 blur-2xl" />
        <RuneCircle className="absolute inset-0 size-full" />
        <div
          data-pillar
          className="absolute bottom-1/2 left-1/2 h-[60vh] w-24 origin-bottom -translate-x-1/2 bg-gradient-to-t from-frost/45 via-amethyst/20 to-transparent blur-xl"
        />
        <div
          data-sigil
          className={`relative flex size-24 items-center justify-center rounded-2xl border-2 bg-background/70 shadow-[0_0_50px_-6px] shadow-amethyst sm:size-28 ${meta.frameClass}`}
        >
          <Icon className={`size-12 sm:size-14 ${meta.iconClass}`} />
        </div>
        <div data-flash className="pointer-events-none absolute inset-[-50%] rounded-full bg-frost-bright opacity-0 blur-3xl" />
      </div>

      <h2
        data-title
        className="font-epic text-gradient-arcane text-shadow-cyan mt-6 text-center text-3xl font-black [perspective:600px] sm:text-5xl"
      >
        {title.split("").map((ch, i) => (
          <span key={i} className="inline-block whitespace-pre">
            {ch}
          </span>
        ))}
      </h2>
      <p data-line className="font-display mt-3 text-lg font-bold text-foreground sm:text-xl">
        {name.trim()}
      </p>
      <p data-line className="text-sm text-muted-foreground">
        Class acquired: <span className={`font-semibold ${meta.iconClass}`}>{meta.name}</span> · {meta.epithet}
      </p>
      <p data-line className="mt-1 text-xs tracking-[0.2em] text-frost-bright">
        LEVEL 1 · RANK NOVICE
      </p>

      <div className="mt-8 h-11">
        {ready ? (
          <Button
            autoFocus
            onClick={onComplete}
            className="h-11 bg-gradient-to-r from-amethyst via-amethyst-bright to-frost px-8 font-bold tracking-wide text-background hover:opacity-95"
          >
            ENTER THE SYSTEM
          </Button>
        ) : (
          <Button variant="ghost" size="sm" onClick={skip} className="text-xs text-muted-foreground">
            Skip
          </Button>
        )}
      </div>
    </div>
  );
}

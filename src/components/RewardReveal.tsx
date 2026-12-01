import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Gift } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { prefersReducedMotion } from "@/lib/motion";

export interface RewardPayload {
  id: number;
  title: string;
  subtitle: string;
  xp: number;
}

function RevealBody({ reward, onClose }: { reward: RewardPayload; onClose: () => void }) {
  const root = useRef<HTMLDivElement | null>(null);
  const xpRef = useRef<HTMLSpanElement | null>(null);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) {
        gsap.set(q("[data-chest]"), { autoAlpha: 0 });
        gsap.set(q("[data-item], [data-rays], [data-after]"), { autoAlpha: 1 });
        return;
      }
      const counter = { v: 0 };
      gsap.set(q("[data-item], [data-rays], [data-after]"), { autoAlpha: 0 });
      gsap
        .timeline()
        .from(q("[data-chest]"), { scale: 0.4, autoAlpha: 0, duration: 0.4, ease: "back.out(2)" })
        .to(q("[data-chest]"), { rotation: 8, duration: 0.07, repeat: 7, yoyo: true, ease: "sine.inOut" })
        .to(q("[data-chest-glow]"), { scale: 1.8, autoAlpha: 1, duration: 0.35 }, "<")
        .to(q("[data-chest]"), { scale: 1.5, autoAlpha: 0, duration: 0.25, ease: "power2.in" })
        .to(q("[data-flash]"), { autoAlpha: 0.85, duration: 0.08 }, "<0.15")
        .to(q("[data-flash]"), { autoAlpha: 0, duration: 0.6 })
        .to(q("[data-rays]"), { autoAlpha: 1, duration: 0.5 }, "<")
        .fromTo(
          q("[data-item]"),
          { autoAlpha: 0, scale: 0.5, rotationY: 100 },
          { autoAlpha: 1, scale: 1, rotationY: 0, duration: 0.8, ease: "back.out(1.6)" },
          "<",
        )
        .to(
          counter,
          {
            v: reward.xp,
            duration: 0.8,
            ease: "power2.out",
            onUpdate: () => {
              if (xpRef.current) xpRef.current.textContent = `+${Math.round(counter.v)}`;
            },
          },
          "<0.3",
        )
        .to(q("[data-after]"), { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.08 }, "<0.2");
    },
    { scope: root },
  );

  return (
    <div ref={root} className="relative flex flex-col items-center py-2 [perspective:800px]">
      <div className="relative flex size-40 items-center justify-center">
        <div
          data-rays
          className="animate-spin-slow absolute inset-[-30%] rounded-full bg-[repeating-conic-gradient(from_0deg,oklch(0.85_0.15_205/0.28)_0deg_8deg,transparent_8deg_30deg)] [mask-image:radial-gradient(circle,black_25%,transparent_70%)]"
        />
        <div data-chest-glow className="absolute size-20 rounded-full bg-amethyst/50 opacity-0 blur-2xl" />
        <div data-chest className="absolute flex size-20 items-center justify-center rounded-xl border-2 border-amethyst/60 bg-gradient-to-br from-amethyst/30 to-midnight">
          <Gift className="size-10 text-amethyst-bright" />
        </div>
        <div
          data-item
          className="relative flex size-28 flex-col items-center justify-center rounded-xl border-2 border-frost/70 bg-gradient-to-br from-amethyst/40 via-midnight to-frost/25 shadow-[0_0_40px_-6px] shadow-frost/60"
        >
          <span className="text-[9px] font-bold tracking-[0.3em] text-frost-bright">REWARD</span>
          <span ref={xpRef} className="tnum font-display text-3xl font-black text-foreground text-shadow-cyan">
            +{reward.xp}
          </span>
          <span className="text-[10px] font-bold tracking-[0.25em] text-frost-bright">XP</span>
        </div>
        <div data-flash className="pointer-events-none absolute inset-[-40%] rounded-full bg-frost-bright opacity-0 blur-2xl" />
      </div>

      <p data-after className="font-display mt-5 text-[11px] font-bold tracking-[0.35em] text-frost-bright">
        [ ITEM ACQUIRED ]
      </p>
      <p data-after className="font-display text-gradient-amethyst mt-1 text-2xl font-black">
        {reward.title}
      </p>
      <p data-after className="mt-1 text-xs text-muted-foreground">
        {reward.subtitle}
      </p>
      <div data-after className="mt-5 w-full">
        <Button
          onClick={onClose}
          className="w-full bg-gradient-to-r from-amethyst via-amethyst-bright to-frost font-bold text-background hover:opacity-95"
        >
          CLAIM
        </Button>
      </div>
    </div>
  );
}

/** Cinematic item-unlock dialog used when a streak reward is claimed. */
export function RewardReveal({
  reward,
  onClose,
}: {
  reward: RewardPayload | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={reward !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="panel panel-glow corner-frame max-w-xs rounded-xl border-frost/30 text-center sm:max-w-sm">
        <DialogTitle className="sr-only">Reward unlocked</DialogTitle>
        <DialogDescription className="sr-only">
          {reward ? `${reward.title}: +${reward.xp} XP` : ""}
        </DialogDescription>
        <div className="-m-6 overflow-hidden rounded-[inherit] p-6">
          {reward && <RevealBody key={reward.id} reward={reward} onClose={onClose} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}

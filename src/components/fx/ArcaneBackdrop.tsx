import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import EmberField from "@/components/EmberField";
import { prefersReducedMotion } from "@/lib/motion";

const ArcaneScene = lazy(() => import("./ArcaneScene"));

interface ArcaneBackdropProps {
  /** "hero" adds the magic-circle ring and denser motes. */
  variant?: "hero" | "ambient";
}

function supportsWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * Fixed, pointer-transparent atmosphere layer: drifting aurora glows (CSS),
 * a vignette, and a Three.js mote field that is code-split and loaded after
 * first paint. Falls back to the 2D ember canvas without WebGL.
 */
export function ArcaneBackdrop({ variant = "ambient" }: ArcaneBackdropProps) {
  const [mode, setMode] = useState<"pending" | "webgl" | "fallback">("pending");
  const [still] = useState(prefersReducedMotion);

  useEffect(() => {
    const decide = () => setMode(supportsWebGL() ? "webgl" : "fallback");
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(decide, { timeout: 600 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(decide, 120);
    return () => window.clearTimeout(id);
  }, []);

  const onUnsupported = useCallback(() => setMode("fallback"), []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[radial-gradient(ellipse_at_10%_110%,oklch(0.3_0.12_265/0.45),transparent_55%)]">
      <div className="sm:animate-aurora-a absolute -top-[20%] left-1/2 size-[70vmax] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,oklch(0.55_0.24_295/0.22),transparent_60%)] will-change-transform" />
      <div className="sm:animate-aurora-b absolute -right-[25%] top-[30%] size-[60vmax] rounded-full bg-[radial-gradient(circle,oklch(0.6_0.15_215/0.14),transparent_60%)] will-change-transform" />

      <div className="absolute inset-0 opacity-90">
        {mode === "webgl" && (
          <Suspense fallback={null}>
            <ArcaneScene
              ring={variant === "hero"}
              density={variant === "hero" ? 1 : 0.6}
              still={still}
              onUnsupported={onUnsupported}
            />
          </Suspense>
        )}
        {mode === "fallback" && <EmberField intensity={variant === "hero" ? 1 : 0.6} />}
      </div>

      <div className="vignette absolute inset-0" />
    </div>
  );
}

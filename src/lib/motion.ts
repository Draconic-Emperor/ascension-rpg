/** True when the user has asked the OS to minimise non-essential motion. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Coarse pointer / narrow screen — used to scale down effect budgets. */
export function isLowPowerViewport(): boolean {
  if (typeof window === "undefined") return true;
  return (
    window.matchMedia("(max-width: 640px)").matches ||
    window.matchMedia("(pointer: coarse)").matches
  );
}

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { SparkBurst } from "@/components/fx/SparkBurst";

interface UnlockToastProps {
  kind: "Achievement" | "Skill";
  title: string;
  description: string;
  icon: LucideIcon;
}

/** Custom sonner toast body for achievement / skill unlocks. */
export function UnlockToast({ kind, title, description, icon: Icon }: UnlockToastProps) {
  return (
    <div className="panel panel-glow corner-frame flex w-[min(356px,calc(100vw-2rem))] items-center gap-3 overflow-hidden rounded-lg p-3">
      <div className="relative flex size-11 shrink-0 items-center justify-center">
        <motion.div
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 16 }}
          className="flex size-11 items-center justify-center rounded-lg border border-frost/50 bg-gradient-to-br from-amethyst/30 to-frost/20"
        >
          <Icon className="size-5 text-frost-bright" />
        </motion.div>
        <SparkBurst count={8} radius={30} />
      </div>
      <div className="min-w-0">
        <p className="font-display text-[10px] font-bold tracking-[0.3em] text-frost-bright">
          {kind.toUpperCase()} UNLOCKED
        </p>
        <p className="truncate font-display text-sm font-bold text-foreground">{title}</p>
        <p className="truncate text-[11px] text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

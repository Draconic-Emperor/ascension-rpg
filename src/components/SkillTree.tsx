import { AnimatePresence, motion } from "framer-motion";
import { GitBranch, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import {
  SKILL_BRANCH_META,
  skillTreeState,
  type GameSave,
  type SkillNodeState,
} from "@/lib/game";
import { cn } from "@/lib/utils";

interface SkillTreeProps {
  save: GameSave;
}

const VIEW_W = 300;
const VIEW_H = 380;
const BRANCH_X = { strength: 50, arcane: 150, endurance: 250 } as const;

function nodePos(n: SkillNodeState["def"]): { x: number; y: number } {
  if (n.branch === "core") return { x: 150, y: 345 };
  return { x: BRANCH_X[n.branch], y: 345 - n.tier * 72 };
}

function linkPath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  if (a.x === b.x) return `M${a.x},${a.y} L${b.x},${b.y}`;
  const midY = (a.y + b.y) / 2;
  return `M${a.x},${a.y} C${a.x},${midY} ${b.x},${midY} ${b.x},${b.y}`;
}

/**
 * Passive skill tree. Nodes unlock automatically from real progress
 * (quests cleared, level, best streak). Unlocked connections carry
 * flowing energy; the next reachable node on each branch pulses.
 */
export function SkillTree({ save }: SkillTreeProps) {
  const nodes = useMemo(() => skillTreeState(save), [save]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.def.id, n])), [nodes]);
  const [selectedId, setSelectedId] = useState<string>("core");
  const selected = byId.get(selectedId) ?? nodes[0];
  const unlockedCount = nodes.filter((n) => n.unlocked).length;

  const isNext = (n: SkillNodeState) =>
    !n.unlocked && (n.def.parent === null || byId.get(n.def.parent)?.unlocked === true);

  return (
    <section id="skills" className="panel corner-frame scroll-mt-28 rounded-xl p-4 sm:p-6">
      <div className="flex items-center gap-2.5">
        <div className="flex size-8 items-center justify-center rounded-md border border-frost/30 bg-frost/10">
          <GitBranch className="size-4 text-frost" />
        </div>
        <div>
          <h2 className="font-display text-base font-bold tracking-wide sm:text-lg">SKILL TREE</h2>
          <p className="text-[11px] text-muted-foreground">
            {unlockedCount}/{nodes.length} passive skills · unlock automatically as you progress
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_220px] md:items-center">
        <div className="relative mx-auto w-full max-w-[340px]" style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}>
          <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="absolute inset-0 size-full" aria-hidden>
            <defs>
              <linearGradient id="skill-link" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#8b5cf6" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            {(["strength", "arcane", "endurance"] as const).map((b) => (
              <text
                key={b}
                x={BRANCH_X[b]}
                y={12}
                textAnchor="middle"
                className="fill-muted-foreground font-display"
                fontSize="9"
                letterSpacing="2"
              >
                {SKILL_BRANCH_META[b].label.toUpperCase()}
              </text>
            ))}
            {nodes
              .filter((n) => n.def.parent)
              .map((n) => {
                const parent = byId.get(n.def.parent as string);
                if (!parent) return null;
                const d = linkPath(nodePos(parent.def), nodePos(n.def));
                const lit = n.unlocked && parent.unlocked;
                return (
                  <g key={n.def.id}>
                    {lit ? (
                      <>
                        <path d={d} fill="none" stroke="#8b5cf6" strokeOpacity="0.25" strokeWidth="9" strokeLinecap="round" />
                        <path d={d} fill="none" stroke="url(#skill-link)" strokeWidth="2.5" strokeLinecap="round" />
                        <path
                          d={d}
                          fill="none"
                          stroke="#e0f2fe"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeDasharray="4 16"
                          className="animate-energy-flow"
                        />
                      </>
                    ) : (
                      <path
                        d={d}
                        fill="none"
                        stroke="currentColor"
                        className="text-muted-foreground/30"
                        strokeWidth="1.5"
                        strokeDasharray="3 5"
                      />
                    )}
                  </g>
                );
              })}
          </svg>

          {nodes.map((n, i) => {
            const { x, y } = nodePos(n.def);
            const Icon = n.def.icon;
            const next = isNext(n);
            const active = n.def.id === selected.def.id;
            const core = n.def.branch === "core";
            return (
              <motion.button
                key={n.def.id}
                type="button"
                onClick={() => setSelectedId(n.def.id)}
                aria-label={`${n.def.name}: ${n.unlocked ? "unlocked" : n.def.requirement}`}
                aria-pressed={active}
                initial={{ opacity: 0, scale: 0.4 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.05 * i, type: "spring", stiffness: 260, damping: 18 }}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.95 }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${(x / VIEW_W) * 100}%`, top: `${(y / VIEW_H) * 100}%` }}
              >
                {next && (
                  <span className="animate-node-pulse absolute inset-0 rounded-full border-2 border-frost/70" />
                )}
                <span
                  className={cn(
                    "relative flex items-center justify-center rounded-full border-2 transition-colors",
                    core ? "size-12 sm:size-14" : "size-9 sm:size-11",
                    n.unlocked
                      ? "border-frost/80 bg-gradient-to-br from-amethyst/45 to-midnight shadow-[0_0_18px_-2px] shadow-amethyst/70"
                      : next
                        ? "border-frost/40 bg-background/80"
                        : "border-border bg-background/70",
                    active && "ring-2 ring-frost-bright ring-offset-2 ring-offset-background",
                  )}
                >
                  {n.unlocked || next ? (
                    <Icon className={cn(core ? "size-6" : "size-4 sm:size-5", n.unlocked ? "text-frost-bright" : "text-muted-foreground")} />
                  ) : (
                    <Lock className="size-3.5 text-muted-foreground/50" />
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={selected.def.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "rounded-lg border p-4",
              selected.unlocked ? "border-frost/35 bg-frost/5" : "border-border/60 bg-background/40",
            )}
          >
            <p className="text-[10px] font-bold tracking-[0.25em] text-muted-foreground">
              {selected.def.branch === "core"
                ? "ORIGIN"
                : `${SKILL_BRANCH_META[selected.def.branch].label.toUpperCase()} · TIER ${selected.def.tier}`}
            </p>
            <p className="mt-1 font-display text-lg font-bold">{selected.def.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{selected.def.description}</p>
            <div className="mt-3 flex justify-between text-[11px] font-semibold">
              <span className={selected.unlocked ? "text-frost-bright" : "text-muted-foreground"}>
                {selected.unlocked ? "UNLOCKED" : selected.def.requirement}
              </span>
              <span className="tnum text-muted-foreground">
                {selected.value}/{selected.def.goal}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-background">
              <motion.div
                className="xp-bar-fill h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${selected.pct}%` }}
                transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

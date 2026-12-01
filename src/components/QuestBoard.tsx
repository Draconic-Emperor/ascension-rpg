import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Flame, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { SparkBurst } from "@/components/fx/SparkBurst";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  dateKey,
  DIFFICULTIES,
  DIFFICULTY_META,
  DIFFICULTY_XP,
  questsClearedToday,
  type Difficulty,
  type GameSave,
} from "@/lib/game";
import { cn } from "@/lib/utils";

interface QuestBoardProps {
  save: GameSave;
  onAddQuest: (title: string, difficulty: Difficulty) => void;
  onComplete: (questId: string) => void;
  onRemove: (questId: string) => void;
}

export function QuestBoard({
  save,
  onAddQuest,
  onComplete,
  onRemove,
}: QuestBoardProps) {
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [adding, setAdding] = useState(false);
  const [justCleared, setJustCleared] = useState<string | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!justCleared) return;
    const id = window.setTimeout(() => setJustCleared(null), 1400);
    return () => window.clearTimeout(id);
  }, [justCleared]);

  const complete = (questId: string) => {
    setJustCleared(questId);
    onComplete(questId);
  };

  const today = dateKey();
  const clearedToday = questsClearedToday(save);
  const activeQuests = [...save.quests].sort((a, b) => {
    const aDone = a.lastCompletedDate === today;
    const bDone = b.lastCompletedDate === today;
    if (aDone !== bDone) return aDone ? 1 : -1;
    return a.createdAt - b.createdAt;
  });

  const submit = () => {
    if (!title.trim()) return;
    onAddQuest(title, difficulty);
    setTitle("");
    setDifficulty("easy");
    setAdding(false);
  };

  return (
    <section className="panel corner-frame rounded-xl p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-md border border-ember/30 bg-ember/10">
            <Flame className="size-4 text-ember" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold tracking-wide sm:text-lg">
              DAILY QUESTS
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {clearedToday}/{activeQuests.length} cleared today
            </p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setAdding((v) => !v)}
          className="shrink-0 gap-1 border-amethyst/30 bg-amethyst/10 text-xs font-semibold text-amethyst hover:bg-amethyst/20"
        >
          {adding ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
          New Quest
        </Button>
      </div>

      <AnimatePresence initial={false}>
      {adding && (
        <motion.div
          key="add-form"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden"
        >
        <div className="mt-4 rounded-lg border border-amethyst/20 bg-background/50 p-3">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            placeholder="Quest title — e.g. 100 push-ups"
            maxLength={80}
            className="h-9 border-amethyst/20 bg-background/60"
          />
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {DIFFICULTIES.map((d) => {
              const meta = DIFFICULTY_META[d];
              const active = difficulty === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all",
                    active ? meta.chipClass : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", active ? meta.dotClass : "bg-muted-foreground/50")} />
                  {meta.label} · {DIFFICULTY_XP[d]} XP
                </button>
              );
            })}
            <Button
              type="button"
              size="sm"
              onClick={submit}
              disabled={!title.trim()}
              className="ml-auto bg-gradient-to-r from-amethyst/90 via-amethyst-bright to-amethyst/90 text-background hover:opacity-95"
            >
              Add Quest
            </Button>
          </div>
        </div>
        </motion.div>
      )}
      </AnimatePresence>

      <motion.ul layout={!reduce} className="mt-4 space-y-2">
        {activeQuests.length === 0 ? (
          <li className="rounded-lg border border-dashed border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
            No quests yet. Forge your first daily trial — the System is
            watching.
          </li>
        ) : (
          <AnimatePresence initial={false}>
          {activeQuests.map((quest) => {
            const done = quest.lastCompletedDate === today;
            const meta = DIFFICULTY_META[quest.difficulty];
            const celebrating = justCleared === quest.id && done;
            return (
              <motion.li
                key={quest.id}
                layout={reduce ? false : "position"}
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className={cn(
                  "rune-card group relative flex items-center gap-3 overflow-hidden rounded-lg border px-3 py-2.5",
                  done
                    ? "border-amethyst/25 bg-amethyst/5"
                    : "border-border/70 bg-background/40",
                )}
              >
                {celebrating && (
                  <motion.span
                    aria-hidden
                    initial={{ x: "-100%", opacity: 0.9 }}
                    animate={{ x: "100%", opacity: 0 }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                    className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-frost/25 to-transparent"
                  />
                )}
                <span className="relative flex shrink-0">
                  <motion.button
                    type="button"
                    aria-label={done ? "Completed today" : "Complete quest"}
                    disabled={done}
                    onClick={() => complete(quest.id)}
                    whileTap={done ? undefined : { scale: 0.85 }}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-md border transition-colors sm:size-6",
                      done
                        ? "border-frost/70 bg-gradient-to-br from-amethyst to-frost text-background"
                        : "border-amethyst/40 bg-transparent hover:border-frost/60 hover:bg-frost/15",
                    )}
                  >
                    <AnimatePresence>
                      {done && (
                        <motion.span
                          key="check"
                          initial={celebrating ? { scale: 0, rotate: -45 } : false}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: "spring", stiffness: 500, damping: 15 }}
                        >
                          <Check className="size-4" strokeWidth={3} />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                  {celebrating && <SparkBurst count={10} radius={34} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      "truncate text-sm font-semibold",
                      done && "text-muted-foreground line-through decoration-amethyst/50",
                    )}
                  >
                    {quest.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full border px-1.5 py-0.5 text-[10px] font-bold tracking-wider",
                        meta.chipClass,
                      )}
                    >
                      {meta.label}
                    </span>
                    {quest.totalCompletions > 0 && (
                      <span className="text-[10px] text-muted-foreground">
                        ×{quest.totalCompletions}
                      </span>
                    )}
                  </div>
                </div>
                <span className="relative shrink-0 text-xs font-bold text-frost-bright">
                  +{DIFFICULTY_XP[quest.difficulty]} XP
                  {celebrating && (
                    <motion.span
                      aria-hidden
                      initial={{ opacity: 1, y: 0, scale: 1 }}
                      animate={{ opacity: 0, y: -26, scale: 1.4 }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="text-shadow-cyan absolute inset-0 font-black text-frost-bright"
                    >
                      +{DIFFICULTY_XP[quest.difficulty]} XP
                    </motion.span>
                  )}
                </span>
                <button
                  type="button"
                  aria-label="Delete quest"
                  onClick={() => onRemove(quest.id)}
                  className="shrink-0 p-1 text-muted-foreground/50 transition-colors hover:text-ember"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </motion.li>
            );
          })}
          </AnimatePresence>
        )}
      </motion.ul>
    </section>
  );
}

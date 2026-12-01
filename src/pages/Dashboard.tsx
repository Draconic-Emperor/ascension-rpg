import { motion } from "framer-motion";
import { Flame, LogOut, RotateCcw, ScrollText, Swords, Trophy, Zap } from "lucide-react";
import { ArcaneBackdrop } from "@/components/fx/ArcaneBackdrop";
import { RuneCircle } from "@/components/fx/RuneCircle";
import { SparkBurst } from "@/components/fx/SparkBurst";
import { RewardReveal, type RewardPayload } from "@/components/RewardReveal";
import { SkillTree } from "@/components/SkillTree";
import { UnlockToast } from "@/components/UnlockToast";
import { XpBar, type XpGain } from "@/components/XpBar";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { toast } from "sonner";
import { useCountUp } from "@/hooks/use-count-up";
import { AchievementsPanel } from "@/components/AchievementsPanel";
import { CharacterCreation } from "@/components/CharacterCreation";
import { LeaderboardPanel } from "@/components/LeaderboardPanel";
import { QuestBoard } from "@/components/QuestBoard";
import { StreakPanel } from "@/components/StreakPanel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import {
  activityHeatmap,
  addQuest,
  claimStreakReward,
  classMeta,
  clearSave,
  completeQuestToday,
  createProfile,
  emptySave,
  levelFromTotalXp,
  loadSave,
  newlyUnlocked,
  persistSave,
  rankForLevel,
  removeQuest,
  rollStreak,
  RANKS,
  STREAK_REWARDS,
  type ClassId,
  type Difficulty,
  type GameSave,
} from "@/lib/game";

type SaveAction =
  | { type: "replace"; save: GameSave }
  | { type: "apply"; transform: (save: GameSave) => GameSave }
  | { type: "reset" };

function saveReducer(state: GameSave, action: SaveAction): GameSave {
  switch (action.type) {
    case "replace":
      return action.save;
    case "apply":
      return action.transform(state);
    case "reset":
      return emptySave();
  }
}

interface LevelUpPayload {
  newLevel: number;
  prevLevel: number;
  rankUp: string | null;
}

/** Cinematic level-up ceremony content (mounted only while the dialog is open). */
function LevelUpCeremony({
  payload,
  onClose,
}: {
  payload: LevelUpPayload;
  onClose: () => void;
}) {
  const [shownLevel, setShownLevel] = useState(payload.prevLevel);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShownLevel(payload.newLevel);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 750;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setShownLevel(Math.round(payload.prevLevel + (payload.newLevel - payload.prevLevel) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [payload.newLevel, payload.prevLevel]);

  const rankBadge = payload.rankUp
    ? RANKS.find((r) => r.name === payload.rankUp)?.badgeClass
    : null;

  return (
    <motion.div
      initial={{ scale: 0.7, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="relative"
    >
      <RuneCircle className="pointer-events-none absolute -top-16 left-1/2 size-64 -translate-x-1/2 opacity-40" />
      {/* Radial burst rings */}
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          aria-hidden
          initial={{ scale: 0.4, opacity: 0.7 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 1.4, delay: i * 0.35, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 m-auto size-24 rounded-full border-2 border-amethyst/50"
        />
      ))}
      <div className="relative">
        <div className="relative mx-auto flex size-16 items-center justify-center">
          <div className="animate-pulse-glow flex size-16 items-center justify-center rounded-full border-2 border-frost/60 bg-amethyst/20">
            <Zap className="size-8 text-frost-bright" />
          </div>
          <SparkBurst count={14} radius={70} />
        </div>
        <p className="font-display mt-4 text-xs font-bold tracking-[0.35em] text-frost-bright">
          [ SYSTEM MESSAGE ]
        </p>
        <p className="font-epic text-gradient-arcane mt-2 text-3xl font-black text-shadow-cyan">
          LEVEL UP!
        </p>
        <p className="tnum mt-1 font-display text-5xl font-black text-amethyst-bright">
          {shownLevel}
        </p>
        {rankBadge && payload.rankUp && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <p className="mt-3 text-[10px] font-bold tracking-[0.3em] text-muted-foreground">
              RANK ADVANCEMENT
            </p>
            <span
              className={`mt-2 inline-block rounded-md border px-4 py-1.5 font-display text-lg font-black tracking-[0.15em] uppercase ${rankBadge}`}
            >
              ⚔ {payload.rankUp} ⚔
            </span>
          </motion.div>
        )}
        <Button
          onClick={onClose}
          className="mt-5 w-full bg-gradient-to-r from-amethyst/90 via-amethyst-bright to-amethyst/90 font-bold text-background hover:opacity-95"
        >
          CONTINUE
        </Button>
      </div>
    </motion.div>
  );
}

const SECTIONS = [
  { id: "status", label: "Status" },
  { id: "quests", label: "Quests" },
  { id: "skills", label: "Skills" },
  { id: "rewards", label: "Rewards" },
  { id: "achievements", label: "Codex" },
  { id: "ranks", label: "Ranks" },
] as const;

/** Toast any achievements / skills that a save transition just unlocked. */
function announceUnlocks(before: GameSave, after: GameSave) {
  const { achievements, skills } = newlyUnlocked(before, after);
  achievements.forEach((a) =>
    toast.custom(() => (
      <UnlockToast kind="Achievement" title={a.title} description={a.description} icon={a.icon} />
    )),
  );
  skills.forEach((n) =>
    toast.custom(() => (
      <UnlockToast kind="Skill" title={n.name} description={n.description} icon={n.icon} />
    )),
  );
}

export default function Dashboard() {
  const { signOut } = useAuth();
  const [save, dispatch] = useReducer(saveReducer, undefined, loadSave);
  const [levelUp, setLevelUp] = useState<LevelUpPayload | null>(null);
  const [xpGain, setXpGain] = useState<XpGain | null>(null);
  const [reward, setReward] = useState<RewardPayload | null>(null);
  const pendingLevelUp = useRef<LevelUpPayload | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  // Always-current handle on the save so pure transforms never race the
  // reducer (e.g. an action fired between dispatch and re-render).
  const saveRef = useRef(save);
  saveRef.current = save;
  const apply = useCallback(
    (transform: (save: GameSave) => GameSave) => dispatch({ type: "apply", transform }),
    [],
  );

  // Persist every save change.
  useEffect(() => {
    persistSave(save);
  }, [save]);

  // Daily login streak — runs once per app open.
  useEffect(() => {
    const { save: rolled, event } = rollStreak(saveRef.current);
    if (event === null) return;
    dispatch({ type: "replace", save: rolled });
    if (event === "started") {
      toast.success("[SYSTEM] Login streak started — 1 day");
    } else if (event === "extended") {
      toast.success(`[SYSTEM] Login streak extended — ${rolled.streak} days`, {
        icon: "🔥",
      });
    } else {
      toast.warning("[SYSTEM] Streak reset — a new climb begins");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const level = useMemo(() => levelFromTotalXp(save.xp), [save.xp]);
  const rank = useMemo(() => rankForLevel(level.level), [level.level]);
  const meta = save.profile ? classMeta(save.profile.classId) : null;
  const ClassIcon = meta?.icon;
  const animatedLevel = useCountUp(level.level, 650);
  const animatedXp = useCountUp(save.xp, 900);
  const gainId = useRef(0);
  const flashGain = useCallback((amount: number) => {
    gainId.current += 1;
    setXpGain({ id: gainId.current, amount });
  }, []);
  const activity = useMemo(() => activityHeatmap(save, 35), [save]);
  const activityToday = activity[activity.length - 1];

  const handleCreate = useCallback(
    (name: string, classId: ClassId) => {
      apply((s) => createProfile(s, name, classId));
      toast.success("[SYSTEM] You have awakened. Welcome, " + name.trim());
    },
    [apply],
  );

  const handleAddQuest = useCallback(
    (title: string, difficulty: Difficulty) => {
      apply((s) => addQuest(s, title, difficulty));
      toast.info("[SYSTEM] Quest registered");
    },
    [apply],
  );

  const handleComplete = useCallback(
    (questId: string) => {
      const result = completeQuestToday(saveRef.current, questId);
      if (!result) return;
      const before = saveRef.current;
      apply(() => result.save);
      flashGain(result.xpGained);
      toast.success(`[SYSTEM] Quest cleared +${result.xpGained} XP`);
      announceUnlocks(before, result.save);
      if (result.rankUp) {
        setLevelUp({
          newLevel: result.newLevel,
          prevLevel: result.newLevel - result.levelsGained,
          rankUp: result.rankUp,
        });
      } else if (result.levelsGained > 0) {
        setLevelUp({
          newLevel: result.newLevel,
          prevLevel: result.newLevel - result.levelsGained,
          rankUp: null,
        });
      }
    },
    [apply, flashGain],
  );

  const handleClaim = useCallback(
    (day: number) => {
      const result = claimStreakReward(saveRef.current, day);
      if (result.status === "granted") {
        const before = saveRef.current;
        apply(() => result.save);
        flashGain(result.xpGained);
        const def = STREAK_REWARDS.find((r) => r.day === day);
        setReward({
          id: day,
          title: def?.label ?? "Streak Reward",
          subtitle: `Day ${day} login streak milestone`,
          xp: result.xpGained,
        });
        // Level-up (if any) plays after the reward reveal is dismissed.
        const after = levelFromTotalXp(result.save.xp);
        const prevRank = rankForLevel(after.level - result.levelsGained).name;
        const nextRank = rankForLevel(after.level).name;
        pendingLevelUp.current =
          result.levelsGained > 0
            ? {
                newLevel: result.newLevel,
                prevLevel: result.newLevel - result.levelsGained,
                rankUp: prevRank !== nextRank ? nextRank : null,
              }
            : null;
        announceUnlocks(before, result.save);
      } else if (result.status === "locked") {
        toast.error("[SYSTEM] Reward still locked");
      } else {
        toast.info("[SYSTEM] Reward already claimed");
      }
    },
    [apply, flashGain],
  );

  const closeReward = useCallback(() => {
    setReward(null);
    if (pendingLevelUp.current) {
      const next = pendingLevelUp.current;
      pendingLevelUp.current = null;
      setLevelUp(next);
    }
  }, []);

  const handleRemove = useCallback(
    (questId: string) => {
      const quest = saveRef.current.quests.find((q) => q.id === questId);
      const index = saveRef.current.quests.findIndex((q) => q.id === questId);
      apply((s) => removeQuest(s, questId));
      if (quest) {
        toast.info("[SYSTEM] Quest removed", {
          action: {
            label: "Undo",
            onClick: () => {
              apply((s) => {
                const quests = [...s.quests];
                quests.splice(Math.min(index, quests.length), 0, quest);
                return { ...s, quests };
              });
            },
          },
        });
      }
    },
    [apply],
  );

  const handleReset = useCallback(() => {
    clearSave();
    dispatch({ type: "reset" });
    setResetOpen(false);
    toast.info("[SYSTEM] Progress erased. The System forgets… for now.");
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
  }, [signOut]);

  /* --------------------------------------------------------------- */

  if (!save.profile) {
    return (
      <main className="relative min-h-screen px-4 py-10 sm:py-16">
        <ArcaneBackdrop variant="hero" />
        <div className="relative z-10">
          <CharacterCreation onCreate={handleCreate} />
        </div>
      </main>
    );
  }

  const scrollTo = (id: string) => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <main className="relative min-h-screen pb-16">
      <ArcaneBackdrop />
      {/* ------------------------------------------------- Top bar */}
      <header className="sticky top-0 z-30 border-b border-amethyst/15 bg-background/75 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-amethyst/30 bg-amethyst/10">
              {ClassIcon ? (
                <ClassIcon className={`size-4 ${meta?.iconClass}`} />
              ) : (
                <Zap className="size-4 text-amethyst" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold tracking-[0.2em]">
                ASCENSION
              </p>
              <p className="truncate text-[10px] text-muted-foreground">
                {save.profile.name}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-ember">
                  <RotateCcw className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="panel">
                <AlertDialogHeader>
                  <AlertDialogTitle className="font-display">Erase all progress?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your class, XP, quests, streak, and achievements will be wiped. This cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleReset}
                    className="bg-ember text-white hover:bg-ember/90"
                  >
                    Erase progress
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSignOut}
              className="gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
        <nav aria-label="Dashboard sections" className="mx-auto w-full max-w-3xl overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
          <ul className="flex gap-1.5">
            {SECTIONS.map((sec) => (
              <li key={sec.id}>
                <button
                  type="button"
                  onClick={() => scrollTo(sec.id)}
                  className="group relative whitespace-nowrap rounded-md border border-transparent px-3 py-1 text-[11px] font-semibold tracking-[0.15em] text-muted-foreground uppercase transition-colors hover:border-frost/30 hover:bg-frost/10 hover:text-frost-bright active:scale-95"
                >
                  {sec.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-3xl space-y-4 px-4 pt-5">
        {/* ------------------------------------------------- Status window */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          id="status"
          className="panel panel-glow corner-frame scroll-mt-28 rounded-xl p-4 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className={`flex size-12 shrink-0 items-center justify-center rounded-lg border bg-background/60 sm:size-14 ${meta?.frameClass}`}>
                {ClassIcon && <ClassIcon className={`size-6 sm:size-7 ${meta?.iconClass}`} />}
              </div>
              <div>
                <p className="font-display text-lg leading-tight font-bold sm:text-2xl">
                  {save.profile.name}
                </p>
                <p className={`text-xs font-semibold sm:text-sm ${meta?.chipClass.split(" ").pop()}`}>
                  {meta?.name} · {meta?.epithet}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className={`inline-block rounded-md border px-2.5 py-1 text-[11px] font-bold tracking-[0.15em] uppercase ${rank.badgeClass}`}>
                {rank.name}
              </span>
              <p className="mt-1.5 flex items-baseline justify-end gap-1">
                <span className="tnum font-display text-2xl leading-none font-black text-amethyst-bright text-shadow-amethyst sm:text-3xl">
                  {animatedLevel}
                </span>
                <span className="text-[10px] font-bold tracking-[0.2em] text-muted-foreground">
                  LEVEL
                </span>
              </p>
            </div>
          </div>

          <div className="mt-5">
            <XpBar
              level={level.level}
              xpIntoLevel={level.xpIntoLevel}
              xpNeeded={level.xpNeeded}
              totalXp={animatedXp}
              gain={xpGain}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              { icon: Swords, label: "QUESTS", value: save.totalQuestCompletions.toLocaleString() },
              { icon: Flame, label: "STREAK", value: `${save.streak}d` },
              { icon: Trophy, label: "BEST STREAK", value: `${save.bestStreak}d` },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-lg border border-border/60 bg-background/40 px-2 py-2.5"
              >
                <s.icon className="mx-auto size-3.5 text-muted-foreground" />
                <p className="tnum mt-1 text-sm font-black text-foreground sm:text-base">
                  {s.value}
                </p>
                <p className="text-[9px] font-bold tracking-[0.18em] text-muted-foreground">
                  {s.label}
                </p>
              </div>
            ))}
          </div>

          {/* Activity record — 5-week heatmap */}
          <div className="mt-5 border-t border-border/40 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[10px] font-bold tracking-[0.2em] text-muted-foreground">
                ACTIVITY RECORD — 5 WEEKS
              </p>
              <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
                LOW
                {[0, 1, 2, 3].map((l) => (
                  <span
                    key={l}
                    className={`size-2 rounded-[2px] ${
                      l === 0
                        ? "bg-background/70 ring-1 ring-border/60"
                        : l === 1
                          ? "bg-amethyst/20"
                          : l === 2
                            ? "bg-amethyst/45"
                            : "bg-amethyst/80"
                    }`}
                  />
                ))}
                HIGH
              </div>
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-1">
              {activity.map((day) => (
                <div
                  key={day.key}
                  title={day.level === 0 ? "No activity" : `Activity level ${day.level}`}
                  className={`size-2.5 rounded-[2px] transition-colors sm:size-3 ${
                    day.level === 0
                      ? "bg-background/70 ring-1 ring-border/50"
                      : day.level === 1
                        ? "bg-amethyst/20"
                        : day.level === 2
                          ? "bg-amethyst/45"
                          : "bg-amethyst/80 shadow-[0_0_6px_-1px] shadow-amethyst/60"
                  } ${day.key === "today" ? "ring-2 ring-amethyst/60 ring-offset-1 ring-offset-background" : ""}`}
                />
              ))}
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {activityToday && activityToday.level > 0
                ? "Today's trial is underway. The System approves."
                : "No record for today yet — clear a quest to mark the grid."}
            </p>
          </div>
        </motion.section>

        {/* ------------------------------------------------- Panels */}
        <div id="quests" className="scroll-mt-28">
          <QuestBoard
            save={save}
            onAddQuest={handleAddQuest}
            onComplete={handleComplete}
            onRemove={handleRemove}
          />
        </div>

        <SkillTree save={save} />

        <div id="rewards" className="grid scroll-mt-28 gap-4 lg:grid-cols-2">
          <StreakPanel save={save} onClaim={handleClaim} />
          <LeaderboardPanel save={save} />
        </div>

        <div id="achievements" className="scroll-mt-28">
          <AchievementsPanel save={save} />
        </div>

        <section id="ranks" className="panel scroll-mt-28 rounded-xl p-4 sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md border border-frost/30 bg-frost/10">
              <ScrollText className="size-4 text-frost" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-wide sm:text-lg">
                RANK LADDER
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Your current standing in the system
              </p>
            </div>
          </div>
          <ol className="mt-4 space-y-1.5">
            {RANKS.map((r, i) => {
              const isCurrent = r.name === rank.name;
              const reached = level.level >= r.minLevel;
              return (
                <li
                  key={r.name}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2 transition-all ${
                    isCurrent
                      ? `${r.badgeClass} shadow-[0_0_16px_-8px] shadow-amethyst/60`
                      : "border-border/50 bg-background/40"
                  }`}
                >
                  <span className="w-5 text-center text-xs font-black text-muted-foreground">
                    {i + 1}
                  </span>
                  <span className={`font-display text-sm font-bold tracking-wide ${isCurrent ? "" : "text-muted-foreground"}`}>
                    {r.name}
                  </span>
                  <span className="ml-auto text-[11px] font-semibold text-muted-foreground">
                    LV. {r.minLevel}+
                  </span>
                  <span
                    className={`size-1.5 rounded-full ${
                      reached ? "bg-amethyst" : "bg-muted-foreground/30"
                    }`}
                  />
                </li>
              );
            })}
          </ol>
        </section>

        <p className="pt-2 text-center text-[11px] text-muted-foreground">
          Progress is saved locally on this device · Level {level.level} ·{" "}
          {rank.name} · Streak {save.streak}d
        </p>
      </div>

      <RewardReveal reward={reward} onClose={closeReward} />

      {/* ------------------------------------------------- Level-up dialog */}
      <Dialog open={levelUp !== null} onOpenChange={(open) => !open && setLevelUp(null)}>
        <DialogContent className="panel panel-glow corner-frame max-w-xs rounded-xl border-amethyst/40 text-center sm:max-w-sm">
          <DialogTitle className="sr-only">Level up</DialogTitle>
          <DialogDescription className="sr-only">
            You reached level {levelUp?.newLevel}
            {levelUp?.rankUp ? ` and rank ${levelUp.rankUp}` : ""}.
          </DialogDescription>
          {levelUp && (
            <LevelUpCeremony payload={levelUp} onClose={() => setLevelUp(null)} />
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}

"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BarChart3,
  BookOpen,
  BookOpenText,
  Calculator,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Globe2,
  HelpCircle,
  Loader2,
  PenLine,
  RefreshCw,
  RotateCcw,
  Share2,
  Shuffle,
  Sparkles,
  Trash2,
  Trophy,
  WifiOff,
  Wrench,
  X,
  XCircle,
  ZoomIn,
} from "lucide-react";
import {
  DailyQuestion,
  Difficulty,
  EnemArea,
  OptionLetter,
  QuestionOption,
  QuestionProgress,
} from "@/app/types/question";
import { DAILY_QUESTIONS, EDITIONS, ENEM_AREAS } from "@/app/utils/questions";
import {
  ESSAY_AXES,
  getDailyEssayPrompt,
} from "@/app/utils/essayPrompts";
import { EssayEvaluation, SavedEssayState } from "@/app/types/essay";
import RedacaoEnem from "@/components/RedacaoEnem";
import ImageLightbox, { LightboxImageData } from "@/components/ImageLightbox";

type ActiveTab = EnemArea | "redacao";

const MAX_ATTEMPTS = 4;

interface DistributionBuckets {
  "1": number;
  "2": number;
  "3": number;
  "4": number;
  X: number;
}

interface PlayerStats {
  gamesPlayed: number;
  firstTryWins: number;
  currentStreak: number;
  maxStreak: number;
  distribution: DistributionBuckets;
  completedIds: string[];
}

interface DayActivity {
  completedQuestionIds: string[];
  solvedQuestionIds: string[];
  areas: EnemArea[];
}

interface PersistedState {
  progressByQuestion: Record<string, QuestionProgress>;
  stats: PlayerStats;
  statsByArea: Record<EnemArea, PlayerStats>;
  activityByDate: Record<string, DayActivity>;
  essaysByPromptId: Record<string, SavedEssayState>;
}

const STORAGE_KEY = "enem-diario:v1";

function createEmptyStats(): PlayerStats {
  return {
    gamesPlayed: 0,
    firstTryWins: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution: {
      "1": 0,
      "2": 0,
      "3": 0,
      "4": 0,
      X: 0,
    },
    completedIds: [],
  };
}

const DEFAULT_PERSISTED_STATE: PersistedState = {
  progressByQuestion: {},
  stats: createEmptyStats(),
  statsByArea: {
    natureza: createEmptyStats(),
    matematica: createEmptyStats(),
    humanas: createEmptyStats(),
    linguagens: createEmptyStats(),
  },
  activityByDate: {},
  essaysByPromptId: {},
};

const ENEM_AREA_META: Record<
  EnemArea,
  {
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: string;
    dot: string;
    activeTab: string;
    iconColor: string;
  }
> = {
  natureza: {
    label: "Ciências da Natureza",
    shortLabel: "Natureza",
    icon: Atom,
    badge: "bg-sky-500/12 text-sky-300 border-sky-500/25",
    dot: "bg-sky-400",
    activeTab:
      "bg-sky-500/14 border-sky-500/45 text-sky-200 shadow-[0_0_20px_-8px_rgba(56,189,248,0.45)]",
    iconColor: "text-sky-400",
  },
  matematica: {
    label: "Matemática",
    shortLabel: "Matemática",
    icon: Calculator,
    badge: "bg-amber-500/12 text-amber-300 border-amber-500/25",
    dot: "bg-amber-400",
    activeTab:
      "bg-amber-500/14 border-amber-500/45 text-amber-200 shadow-[0_0_20px_-8px_rgba(251,191,36,0.45)]",
    iconColor: "text-amber-400",
  },
  humanas: {
    label: "Ciências Humanas",
    shortLabel: "Humanas",
    icon: Globe2,
    badge: "bg-violet-500/12 text-violet-300 border-violet-500/25",
    dot: "bg-violet-400",
    activeTab:
      "bg-violet-500/14 border-violet-500/45 text-violet-200 shadow-[0_0_20px_-8px_rgba(167,139,250,0.45)]",
    iconColor: "text-violet-400",
  },
  linguagens: {
    label: "Linguagens",
    shortLabel: "Linguagens",
    icon: BookOpenText,
    badge: "bg-rose-500/12 text-rose-300 border-rose-500/25",
    dot: "bg-rose-400",
    activeTab:
      "bg-rose-500/14 border-rose-500/45 text-rose-200 shadow-[0_0_20px_-8px_rgba(251,113,133,0.45)]",
    iconColor: "text-rose-400",
  },
};

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  Fácil: "bg-emerald-500/10 text-emerald-300 border-emerald-500/25",
  Médio: "bg-zinc-800 text-zinc-300 border-zinc-700",
  Desafiador: "bg-rose-500/12 text-rose-300 border-rose-500/25",
};

function getPerformanceMeta(attemptCount: number, solved: boolean) {
  if (!solved) {
    return {
      title: "Fim das tentativas",
      subtitle: `Você usou todas as ${MAX_ATTEMPTS} chances. Confira a resolução abaixo!`,
      points: 0,
      accentClass: "text-red-400",
      badgeClass: "bg-red-500/15 text-red-300 border-red-500/35",
      ordinal: "X",
    };
  }
  if (attemptCount <= 1) {
    return {
      title: "Nota 1000!",
      subtitle: "Acerto perfeito na primeira tentativa!",
      points: 100,
      accentClass: "text-emerald-400",
      badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
      ordinal: "1ª",
    };
  }
  if (attemptCount === 2) {
    return {
      title: "Ótimo desempenho",
      subtitle: "Ajuste rápido de raciocínio!",
      points: 80,
      accentClass: "text-teal-400",
      badgeClass: "bg-teal-500/15 text-teal-300 border-teal-500/35",
      ordinal: "2ª",
    };
  }
  const pointsByAttempt: Record<number, number> = { 3: 60, 4: 40 };
  return {
    title: "Acertou com esforço",
    subtitle: "Cada distrator refinou sua leitura da questão.",
    points: pointsByAttempt[attemptCount] ?? 40,
    accentClass: "text-amber-400",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    ordinal: `${attemptCount}ª`,
  };
}

function buildEmojiRow(attempts: OptionLetter[], solved: boolean): string {
  const slots: string[] = [];
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    if (i < attempts.length) {
      const isLast = i === attempts.length - 1;
      slots.push(solved && isLast ? "🟩" : "🟥");
    } else {
      slots.push("⬜");
    }
  }
  return slots.join("");
}

function buildShareText(
  question: DailyQuestion,
  attempts: OptionLetter[],
  solved: boolean
): string {
  const count = attempts.length;
  const perf = getPerformanceMeta(count, solved);
  const squares = buildEmojiRow(attempts, solved);
  const areaLabel = ENEM_AREA_META[question.enemArea].label;

  if (!solved) {
    return [
      `ENEM Diário ${question.edition} (${areaLabel}) - X/${MAX_ATTEMPTS} ${squares}`,
      `🎓 ${perf.title} • ${question.discipline}`,
    ].join("\n");
  }
  return [
    `ENEM Diário ${question.edition} (${areaLabel}) - Acertei de ${perf.ordinal}! ${squares}`,
    `🎓 ${perf.title} (${perf.points} pts) • ${question.discipline}`,
  ].join("\n");
}

function getBucketKey(attemptCount: number): "1" | "2" | "3" | "4" {
  if (attemptCount <= 1) return "1";
  if (attemptCount === 2) return "2";
  if (attemptCount === 3) return "3";
  return "4";
}

function formatCountdownToMidnight(now: Date): string {
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0);
  const diffSeconds = Math.max(
    0,
    Math.floor((nextMidnight.getTime() - now.getTime()) / 1000)
  );
  const hours = String(Math.floor(diffSeconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((diffSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(diffSeconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

const WEEKDAY_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"] as const;

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function shiftLocalDateKey(dateKey: string, deltaDays: number): string {
  const base = parseLocalDateKey(dateKey);
  base.setDate(base.getDate() + deltaDays);
  return getLocalDateKey(base);
}

function formatDateBrShort(dateKey: string): string {
  const [, m, d] = dateKey.split("-");
  return `${d}/${m}`;
}

function getWeekdayLetter(dateKey: string): string {
  return WEEKDAY_LETTERS[parseLocalDateKey(dateKey).getDay()] ?? "";
}

function getActivityLevel(activity?: DayActivity): 0 | 1 | 2 | 3 | 4 {
  if (!activity) return 0;
  const count = Math.max(activity.areas.length, activity.completedQuestionIds.length);
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count === 3) return 3;
  return 4;
}

function getHeatmapCellClass(level: 0 | 1 | 2 | 3 | 4): string {
  switch (level) {
    case 1:
      return "bg-emerald-950/95 border-emerald-700/60 text-emerald-300";
    case 2:
      return "bg-emerald-700/75 border-emerald-500/60 text-emerald-100";
    case 3:
      return "bg-emerald-500/85 border-emerald-400/80 text-zinc-950";
    case 4:
      return "bg-[#22c55e] border-emerald-300 text-zinc-950 shadow-[0_0_8px_rgba(34,197,94,0.4)]";
    default:
      return "bg-zinc-900/90 border-zinc-800/90 text-zinc-500";
  }
}

function computeDayMetrics(
  activityByDate: Record<string, DayActivity>,
  todayKey: string | null
) {
  const activeDates = Object.entries(activityByDate)
    .filter(([, entry]) => entry.completedQuestionIds.length > 0)
    .map(([key]) => key)
    .sort();

  const totalActiveDays = activeDates.length;

  // Melhor sequência histórica de dias consecutivos
  let bestDayStreak = 0;
  let running = 0;
  for (let i = 0; i < activeDates.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const expectedNext = shiftLocalDateKey(activeDates[i - 1], 1);
      running = activeDates[i] === expectedNext ? running + 1 : 1;
    }
    if (running > bestDayStreak) bestDayStreak = running;
  }

  // Sequência atual (ativa se jogou hoje ou ontem)
  let currentDayStreak = 0;
  if (todayKey) {
    const activeSet = new Set(activeDates);
    let cursor = activeSet.has(todayKey)
      ? todayKey
      : shiftLocalDateKey(todayKey, -1);

    while (activeSet.has(cursor)) {
      currentDayStreak += 1;
      cursor = shiftLocalDateKey(cursor, -1);
    }
  }

  return { currentDayStreak, bestDayStreak, totalActiveDays };
}

function recordDayActivity(
  current: Record<string, DayActivity>,
  dateKey: string,
  questionId: string,
  area: EnemArea,
  solved: boolean
): Record<string, DayActivity> {
  const existing: DayActivity = current[dateKey] ?? {
    completedQuestionIds: [],
    solvedQuestionIds: [],
    areas: [],
  };

  const completedQuestionIds = existing.completedQuestionIds.includes(questionId)
    ? existing.completedQuestionIds
    : [...existing.completedQuestionIds, questionId];

  const solvedQuestionIds =
    solved && !existing.solvedQuestionIds.includes(questionId)
      ? [...existing.solvedQuestionIds, questionId]
      : existing.solvedQuestionIds;

  const areas = existing.areas.includes(area)
    ? existing.areas
    : [...existing.areas, area];

  return {
    ...current,
    [dateKey]: {
      completedQuestionIds,
      solvedQuestionIds,
      areas,
    },
  };
}

function normalizeActivityByDate(
  rawActivity?: Record<string, Partial<DayActivity>>,
  progressByQuestion?: Record<string, QuestionProgress>
): Record<string, DayActivity> {
  const result: Record<string, DayActivity> = {};

  if (rawActivity && typeof rawActivity === "object") {
    for (const [dateKey, entry] of Object.entries(rawActivity)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !entry) continue;
      result[dateKey] = {
        completedQuestionIds: Array.isArray(entry.completedQuestionIds)
          ? entry.completedQuestionIds
          : [],
        solvedQuestionIds: Array.isArray(entry.solvedQuestionIds)
          ? entry.solvedQuestionIds
          : [],
        areas: Array.isArray(entry.areas) ? entry.areas : [],
      };
    }
  }

  // Backfill de sessões já salvas anteriormente caso activityByDate estivesse vazio
  if (Object.keys(result).length === 0 && progressByQuestion) {
    for (const [qId, progress] of Object.entries(progressByQuestion)) {
      if (!progress?.solvedAt) continue;
      const q = DAILY_QUESTIONS.find((item) => item.id === qId);
      if (!q) continue;
      const dateKey = getLocalDateKey(new Date(progress.solvedAt));
      const updated = recordDayActivity(result, dateKey, q.id, q.enemArea, progress.solved);
      result[dateKey] = updated[dateKey];
    }
  }

  return result;
}

function MathText({ text }: { text: string }) {
  const inlineTokens = text.split(
    /(\*\*[^*]+\*\*|\*[^*\n]+\*|\^\{[^}]+\}|_\{[^}]+\})/g
  );
  return (
    <>
      {inlineTokens.map((token, idx) => {
        if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-zinc-50">
              {token.slice(2, -2)}
            </strong>
          );
        }
        if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
          return (
            <em key={idx} className="italic text-zinc-200">
              {token.slice(1, -1)}
            </em>
          );
        }
        if (token.startsWith("^{") && token.endsWith("}")) {
          return (
            <sup
              key={idx}
              className="text-[0.72em] leading-none font-mono tracking-tight ml-[0.5px]"
            >
              {token.slice(2, -1)}
            </sup>
          );
        }
        if (token.startsWith("_{") && token.endsWith("}")) {
          return (
            <sub
              key={idx}
              className="text-[0.72em] leading-none font-mono tracking-tight ml-[0.5px]"
            >
              {token.slice(2, -1)}
            </sub>
          );
        }
        return <React.Fragment key={idx}>{token}</React.Fragment>;
      })}
    </>
  );
}

function StatementBlocks({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (paragraphs.length <= 1) {
    return (
      <p className="text-[1.02rem] sm:text-[1.08rem] leading-[1.7] text-zinc-100 font-normal whitespace-pre-line">
        <MathText text={text} />
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {paragraphs.map((paragraph, idx) => (
        <p
          key={idx}
          className="text-[1.02rem] sm:text-[1.08rem] leading-[1.7] text-zinc-100 font-normal whitespace-pre-line"
        >
          <MathText text={paragraph} />
        </p>
      ))}
    </div>
  );
}

const API_YEARS = [2023, 2022, 2021, 2020, 2019, 2018, 2017] as const;

interface EnemBatchResponse {
  questions: Record<EnemArea, DailyQuestion>;
  source: "api" | "mixed" | "fallback";
}

const clientBatchCache = new Map<string, EnemBatchResponse>();

// ============================================================================
// PERSISTÊNCIA NO LOCALSTORAGE (ESTATÍSTICAS GLOBAIS + POR ÁREA)
// ============================================================================

function normalizeStats(raw?: Partial<PlayerStats>): PlayerStats {
  const rawDist = raw?.distribution as
    | Partial<Record<"1" | "2" | "3" | "4" | "4+" | "X", number>>
    | undefined;
  const d1 = rawDist?.["1"] ?? 0;
  const d2 = rawDist?.["2"] ?? 0;
  const d3 = rawDist?.["3"] ?? 0;
  const d4 = rawDist?.["4"] ?? rawDist?.["4+"] ?? 0;
  const inferredFailed = Math.max(
    0,
    (raw?.gamesPlayed ?? 0) - (d1 + d2 + d3 + d4)
  );
  return {
    ...createEmptyStats(),
    ...(raw ?? {}),
    distribution: {
      "1": d1,
      "2": d2,
      "3": d3,
      "4": d4,
      X: rawDist?.X ?? inferredFailed,
    },
    completedIds: Array.isArray(raw?.completedIds) ? raw.completedIds : [],
  };
}

function applyResultToStats(
  current: PlayerStats,
  questionId: string,
  solved: boolean,
  attemptCount: number
): PlayerStats {
  if (current.completedIds.includes(questionId)) return current;

  if (solved) {
    const bucket = getBucketKey(attemptCount);
    const nextStreak = current.currentStreak + 1;
    return {
      gamesPlayed: current.gamesPlayed + 1,
      firstTryWins: current.firstTryWins + (attemptCount === 1 ? 1 : 0),
      currentStreak: nextStreak,
      maxStreak: Math.max(current.maxStreak, nextStreak),
      distribution: {
        ...current.distribution,
        [bucket]: current.distribution[bucket] + 1,
      },
      completedIds: [...current.completedIds, questionId],
    };
  }

  return {
    ...current,
    gamesPlayed: current.gamesPlayed + 1,
    currentStreak: 0,
    distribution: {
      ...current.distribution,
      X: current.distribution.X + 1,
    },
    completedIds: [...current.completedIds, questionId],
  };
}

const storageListeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedParsedState: PersistedState = DEFAULT_PERSISTED_STATE;

function readStorageSnapshot(): PersistedState {
  if (typeof window === "undefined") return DEFAULT_PERSISTED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRawJson) return cachedParsedState;
    cachedRawJson = raw;
    if (!raw) {
      cachedParsedState = DEFAULT_PERSISTED_STATE;
      return cachedParsedState;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const normalizedProgress = parsed.progressByQuestion ?? {};
    cachedParsedState = {
      progressByQuestion: normalizedProgress,
      stats: normalizeStats(parsed.stats),
      statsByArea: {
        natureza: normalizeStats(parsed.statsByArea?.natureza),
        matematica: normalizeStats(parsed.statsByArea?.matematica),
        humanas: normalizeStats(parsed.statsByArea?.humanas),
        linguagens: normalizeStats(parsed.statsByArea?.linguagens),
      },
      activityByDate: normalizeActivityByDate(
        parsed.activityByDate,
        normalizedProgress
      ),
      essaysByPromptId: parsed.essaysByPromptId ?? {},
    };
    return cachedParsedState;
  } catch {
    cachedRawJson = null;
    cachedParsedState = DEFAULT_PERSISTED_STATE;
    return cachedParsedState;
  }
}

function writeStorageState(next: PersistedState) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRawJson = serialized;
    cachedParsedState = next;
  } catch {
    cachedParsedState = next;
  }
  storageListeners.forEach((listener) => listener());
}

function clearStorageState() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  cachedRawJson = null;
  cachedParsedState = DEFAULT_PERSISTED_STATE;
  storageListeners.forEach((listener) => listener());
}

function subscribeStorage(callback: () => void) {
  storageListeners.add(callback);
  const handleExternalStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleExternalStorage);
  }
  return () => {
    storageListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleExternalStorage);
    }
  };
}

function usePersistedGameState(): PersistedState {
  return useSyncExternalStore(
    subscribeStorage,
    readStorageSnapshot,
    () => DEFAULT_PERSISTED_STATE
  );
}

// ============================================================================
// CONTADOR REGRESSIVO ATÉ A MEIA-NOITE
// ============================================================================

let currentCountdownLabel = "--:--:--";
const countdownListeners = new Set<() => void>();
let countdownIntervalId: ReturnType<typeof setInterval> | null = null;

function subscribeCountdown(callback: () => void) {
  countdownListeners.add(callback);
  if (typeof window !== "undefined" && countdownIntervalId === null) {
    currentCountdownLabel = formatCountdownToMidnight(new Date());
    countdownIntervalId = setInterval(() => {
      const next = formatCountdownToMidnight(new Date());
      if (next !== currentCountdownLabel) {
        currentCountdownLabel = next;
        countdownListeners.forEach((fn) => fn());
      }
    }, 1000);
  }
  return () => {
    countdownListeners.delete(callback);
    if (countdownListeners.size === 0 && countdownIntervalId !== null) {
      clearInterval(countdownIntervalId);
      countdownIntervalId = null;
    }
  };
}

function getCountdownSnapshot(): string {
  if (typeof window === "undefined") return "--:--:--";
  if (currentCountdownLabel === "--:--:--") {
    currentCountdownLabel = formatCountdownToMidnight(new Date());
  }
  return currentCountdownLabel;
}

function useMidnightCountdown(): string {
  return useSyncExternalStore(
    subscribeCountdown,
    getCountdownSnapshot,
    () => "--:--:--"
  );
}

let currentTodayDateKey: string | null = null;
const todayListeners = new Set<() => void>();
let todayIntervalId: ReturnType<typeof setInterval> | null = null;

function subscribeTodayKey(callback: () => void) {
  todayListeners.add(callback);
  if (typeof window !== "undefined" && todayIntervalId === null) {
    currentTodayDateKey = getLocalDateKey(new Date());
    todayIntervalId = setInterval(() => {
      const next = getLocalDateKey(new Date());
      if (next !== currentTodayDateKey) {
        currentTodayDateKey = next;
        todayListeners.forEach((fn) => fn());
      }
    }, 30_000);
  }
  return () => {
    todayListeners.delete(callback);
    if (todayListeners.size === 0 && todayIntervalId !== null) {
      clearInterval(todayIntervalId);
      todayIntervalId = null;
    }
  };
}

function getTodayKeySnapshot(): string | null {
  if (typeof window === "undefined") return null;
  if (!currentTodayDateKey) {
    currentTodayDateKey = getLocalDateKey(new Date());
  }
  return currentTodayDateKey;
}

function useTodayDateKey(): string | null {
  return useSyncExternalStore(
    subscribeTodayKey,
    getTodayKeySnapshot,
    () => null
  );
}

// ============================================================================
// TRACK DE DIAS — HEATMAP 28 DIAS (MODAL) + FAIXA COMPACTA 7 DIAS (PRINCIPAL)
// ============================================================================

function DailyActivityHeatmap({
  activityByDate,
  todayKey,
}: {
  activityByDate: Record<string, DayActivity>;
  todayKey: string | null;
}) {
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const metrics = computeDayMetrics(activityByDate, todayKey);
  const days28 = todayKey
    ? Array.from({ length: 28 }, (_, idx) =>
      shiftLocalDateKey(todayKey, idx - 27)
    )
    : [];

  const activeDayKey = selectedDayKey ?? todayKey;
  const activeDayData = activeDayKey ? activityByDate[activeDayKey] : undefined;

  return (
    <div className="rounded-xl bg-zinc-950/60 border border-zinc-800/80 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-emerald-400" />
          Track de Dias (28 dias)
        </h4>
        <div className="flex items-center gap-2 text-[11px] font-mono">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Flame className="h-3 w-3 text-amber-400" />
            {metrics.currentDayStreak}{" "}
            {metrics.currentDayStreak === 1 ? "dia" : "dias"}
          </span>
          <span className="text-zinc-700">•</span>
          <span className="text-zinc-400">
            {metrics.totalActiveDays}{" "}
            {metrics.totalActiveDays === 1 ? "dia ativo" : "dias ativos"}
          </span>
        </div>
      </div>

      {/* Grade 4 semanas × 7 dias */}
      <div className="grid grid-cols-7 gap-1.5">
        {days28.length > 0
          ? days28.map((dateKey) => {
            const entry = activityByDate[dateKey];
            const level = getActivityLevel(entry);
            const isToday = dateKey === todayKey;
            const isSelected = dateKey === activeDayKey;

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => setSelectedDayKey(dateKey)}
                onMouseEnter={() => setSelectedDayKey(dateKey)}
                title={`${formatDateBrShort(dateKey)} — ${entry?.completedQuestionIds.length ?? 0
                  } ${(entry?.completedQuestionIds.length ?? 0) === 1
                    ? "questão"
                    : "questões"
                  }`}
                className={`h-8 rounded-lg border font-mono text-[10px] font-semibold flex flex-col items-center justify-center transition-all cursor-pointer ${getHeatmapCellClass(
                  level
                )} ${isSelected
                  ? "ring-2 ring-zinc-200 scale-[1.04]"
                  : isToday
                    ? "ring-1 ring-emerald-400/70"
                    : ""
                  }`}
              >
                <span>{dateKey.slice(8, 10)}</span>
              </button>
            );
          })
          : Array.from({ length: 28 }, (_, i) => (
            <div
              key={i}
              className="h-8 rounded-lg border border-zinc-800/70 bg-zinc-900/60"
            />
          ))}
      </div>

      {/* Detalhe do dia selecionado + Legenda */}
      <div className="pt-2 border-t border-zinc-800/70 flex flex-col gap-2">
        {activeDayKey && (
          <div className="flex items-center justify-between gap-2 text-[11px] flex-wrap">
            <span className="text-zinc-300 font-medium">
              <span className="font-mono text-zinc-100">
                {activeDayKey === todayKey
                  ? `Hoje (${formatDateBrShort(activeDayKey)})`
                  : formatDateBrShort(activeDayKey)}
              </span>
              {activeDayData && activeDayData.completedQuestionIds.length > 0 ? (
                <span className="text-zinc-400 ml-1.5">
                  • {activeDayData.completedQuestionIds.length}{" "}
                  {activeDayData.completedQuestionIds.length === 1
                    ? "questão"
                    : "questões"}{" "}
                  ({activeDayData.solvedQuestionIds.length}{" "}
                  {activeDayData.solvedQuestionIds.length === 1
                    ? "acerto"
                    : "acertos"}
                  )
                </span>
              ) : (
                <span className="text-zinc-500 ml-1.5">
                  • Sem questões registradas
                </span>
              )}
            </span>

            {activeDayData && activeDayData.areas.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                {activeDayData.areas.map((areaId) => (
                  <span
                    key={areaId}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${ENEM_AREA_META[areaId].badge}`}
                  >
                    {ENEM_AREA_META[areaId].shortLabel}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] text-zinc-500">
          <span>
            Recorde de frequência:{" "}
            <strong className="font-mono text-zinc-300">
              {metrics.bestDayStreak}{" "}
              {metrics.bestDayStreak === 1 ? "dia" : "dias"}
            </strong>
          </span>
          <div className="flex items-center gap-1">
            <span>Menos</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`h-2.5 w-2.5 rounded-[3px] border ${getHeatmapCellClass(
                  lvl
                )}`}
              />
            ))}
            <span>Mais</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ESTATÍSTICAS GLOBAIS + FILTRO POR ÁREA TEMÁTICA DO ENEM
// ============================================================================

function StatsOverview({
  globalStats,
  statsByArea,
  activityByDate,
  todayKey,
  showDayTracker = false,
  initialScope = "all",
  highlightArea,
  highlightBucket,
}: {
  globalStats: PlayerStats;
  statsByArea: Record<EnemArea, PlayerStats>;
  activityByDate: Record<string, DayActivity>;
  todayKey: string | null;
  showDayTracker?: boolean;
  initialScope?: "all" | EnemArea;
  highlightArea?: EnemArea | null;
  highlightBucket?: "1" | "2" | "3" | "4" | "X" | null;
}) {
  const [scope, setScope] = useState<"all" | EnemArea>(initialScope);

  const stats = scope === "all" ? globalStats : statsByArea[scope];
  const activeHighlight =
    scope === "all" || scope === highlightArea ? highlightBucket : null;

  const firstTryPct =
    stats.gamesPlayed > 0
      ? Math.round((stats.firstTryWins / stats.gamesPlayed) * 100)
      : 0;

  const buckets: Array<{
    key: "1" | "2" | "3" | "4" | "X";
    label: string;
    isError?: boolean;
  }> = [
      { key: "1", label: "1ª" },
      { key: "2", label: "2ª" },
      { key: "3", label: "3ª" },
      { key: "4", label: "4ª" },
      { key: "X", label: "Errou", isError: true },
    ];

  const maxBucketValue = Math.max(
    1,
    ...buckets.map((b) => stats.distribution[b.key])
  );

  return (
    <div className="space-y-4">
      {/* Filtro de escopo: Geral ou por Área do ENEM */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => setScope("all")}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${scope === "all"
            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
            : "bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
            }`}
        >
          Geral
        </button>
        {ENEM_AREAS.map((area) => {
          const meta = ENEM_AREA_META[area.id];
          const isSelected = scope === area.id;
          return (
            <button
              key={area.id}
              type="button"
              onClick={() => setScope(area.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${isSelected
                ? meta.badge
                : "bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                }`}
            >
              {area.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Cards de métricas */}
      <div className="grid grid-cols-4 gap-2">
        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-center">
          <div className="text-xl sm:text-2xl font-bold font-mono text-zinc-100">
            {stats.gamesPlayed}
          </div>
          <div className="text-[11px] leading-tight text-zinc-400 mt-1">
            Jogos
          </div>
        </div>
        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-center">
          <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-400">
            {firstTryPct}%
          </div>
          <div className="text-[11px] leading-tight text-zinc-400 mt-1">
            De 1ª
          </div>
        </div>
        <div
          title="Questões acertadas em sequência sem esgotar tentativas"
          className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-center"
        >
          <div className="text-xl sm:text-2xl font-bold font-mono text-amber-400 flex items-center justify-center gap-1">
            {stats.currentStreak}
          </div>
          <div className="text-[11px] leading-tight text-zinc-400 mt-1">
            Acertos seg.
          </div>
        </div>
        <div
          title="Maior sequência histórica de acertos consecutivos"
          className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-center"
        >
          <div className="text-xl sm:text-2xl font-bold font-mono text-zinc-100">
            {stats.maxStreak}
          </div>
          <div className="text-[11px] leading-tight text-zinc-400 mt-1">
            Melhor série
          </div>
        </div>
      </div>

      {/* Gráfico de distribuição */}
      <div className="rounded-xl bg-zinc-950/60 border border-zinc-800/80 p-3.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
          Distribuição de Tentativas{" "}
          <span className="text-zinc-500 font-normal normal-case">
            ({scope === "all" ? "Todas as áreas" : ENEM_AREA_META[scope].label})
          </span>
        </h4>
        <div className="space-y-2">
          {buckets.map((bucket) => {
            const count = stats.distribution[bucket.key];
            const widthPct =
              count === 0
                ? 7
                : Math.max(12, Math.round((count / maxBucketValue) * 100));
            const isHighlighted = activeHighlight === bucket.key;

            const barClass = bucket.isError
              ? isHighlighted
                ? "bg-[#ef4444] text-white"
                : count > 0
                  ? "bg-red-500/40 text-red-100"
                  : "bg-zinc-800/80 text-zinc-500"
              : isHighlighted
                ? "bg-[#22c55e] text-zinc-950"
                : count > 0
                  ? "bg-zinc-600 text-zinc-100"
                  : "bg-zinc-800/80 text-zinc-500";

            return (
              <div
                key={bucket.key}
                className={`flex items-center gap-2.5 text-xs ${bucket.isError ? "pt-1.5 mt-1.5 border-t border-zinc-800/80" : ""
                  }`}
              >
                <span
                  className={`w-10 font-mono font-semibold text-right shrink-0 ${bucket.isError ? "text-red-400" : "text-zinc-400"
                    }`}
                >
                  {bucket.label}
                </span>
                <div className="flex-1 h-6 bg-zinc-900/90 rounded-md overflow-hidden p-0.5">
                  <div
                    className={`h-full rounded flex items-center justify-end px-2 font-mono font-bold text-[11px] transition-all duration-500 ${barClass}`}
                    style={{ width: `${widthPct}%` }}
                  >
                    {count}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Track de dias (28 dias) */}
      {showDayTracker && (
        <DailyActivityHeatmap
          activityByDate={activityByDate}
          todayKey={todayKey}
        />
      )}

      {/* Resumo por área na visão Geral */}
      {scope === "all" && (
        <div className="grid grid-cols-2 gap-2">
          {ENEM_AREAS.map((area) => {
            const meta = ENEM_AREA_META[area.id];
            const Icon = meta.icon;
            const areaStat = statsByArea[area.id];
            const wins = areaStat.gamesPlayed - areaStat.distribution.X;
            const winRate =
              areaStat.gamesPlayed > 0
                ? Math.round((wins / areaStat.gamesPlayed) * 100)
                : 0;

            return (
              <button
                key={area.id}
                type="button"
                onClick={() => setScope(area.id)}
                className="text-left rounded-xl bg-zinc-950/60 hover:bg-zinc-900/80 border border-zinc-800/80 hover:border-zinc-700 p-2.5 transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-1.5 mb-1">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 truncate">
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${meta.iconColor}`} />
                    {area.shortLabel}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400 shrink-0">
                    {areaStat.gamesPlayed} {areaStat.gamesPlayed === 1 ? "jogo" : "jogos"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500">
                  <span>Aproveitamento</span>
                  <span className="font-mono font-semibold text-zinc-300">
                    {areaStat.gamesPlayed > 0 ? `${winRate}%` : "—"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL — ENEM DIÁRIO
// ============================================================================

export default function FisicaDiaria({ devMode = false }: { devMode?: boolean }) {
  const persisted = usePersistedGameState();
  const countdown = useMidnightCountdown();
  const todayKey = useTodayDateKey();
  const dayMetrics = computeDayMetrics(persisted.activityByDate, todayKey);
  const last7Days = todayKey
    ? Array.from({ length: 7 }, (_, idx) => shiftLocalDateKey(todayKey, idx - 6))
    : [];

  const [activeTab, setActiveTab] = useState<ActiveTab>("natureza");
  const selectedArea: EnemArea =
    activeTab === "redacao" ? "natureza" : activeTab;
  const isEssayTab = activeTab === "redacao";
  const [editionIndex, setEditionIndex] = useState<number>(0);
  const [apiSeed, setApiSeed] = useState<string>("daily");
  const [essaySeed, setEssaySeed] = useState<string>("daily");
  const [essayAxisFilter, setEssayAxisFilter] = useState<string>("all");
  const [selectedYear, setSelectedYear] = useState<number | "auto">("auto");
  const [loadedBatch, setLoadedBatch] = useState<{
    key: string;
    data: EnemBatchResponse;
  } | null>(null);
  const [activeModal, setActiveModal] = useState<
    "none" | "help" | "stats" | "result"
  >("none");
  const [shakingLetter, setShakingLetter] = useState<OptionLetter | null>(null);
  const [pulsingLetter, setPulsingLetter] = useState<OptionLetter | null>(null);
  const [copied, setCopied] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<LightboxImageData | null>(
    null
  );
  const lightboxOpenRef = useRef(false);
  useEffect(() => {
    lightboxOpenRef.current = Boolean(lightboxImage);
  }, [lightboxImage]);

  const modalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentEdition = EDITIONS[editionIndex] ?? EDITIONS[0];
  const effectiveDate = todayKey ?? "2026-12-10";
  const batchRequestKey = `${effectiveDate}|${currentEdition}|${apiSeed}|${selectedYear}`;

  // Busca as 4 questões da edição na API oficial do ENEM (/api/enem -> api.enem.dev)
  useEffect(() => {
    if (!todayKey) return;

    const cached = clientBatchCache.get(batchRequestKey);
    if (cached) {
      let active = true;
      Promise.resolve().then(() => {
        if (active) setLoadedBatch({ key: batchRequestKey, data: cached });
      });
      return () => {
        active = false;
      };
    }

    const controller = new AbortController();
    const search = new URLSearchParams({
      date: todayKey,
      edition: currentEdition,
      seed: apiSeed,
    });
    if (selectedYear !== "auto") {
      search.set("year", String(selectedYear));
    }

    fetch(`/api/enem?${search.toString()}`, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<EnemBatchResponse>;
      })
      .then((data) => {
        if (data?.questions) {
          if (data.source !== "fallback") {
            clientBatchCache.set(batchRequestKey, data);
          }
          setLoadedBatch({ key: batchRequestKey, data });
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        const fallbackQuestions = {} as Record<EnemArea, DailyQuestion>;
        for (const areaObj of ENEM_AREAS) {
          fallbackQuestions[areaObj.id] =
            DAILY_QUESTIONS.find(
              (q) => q.enemArea === areaObj.id && q.edition === currentEdition
            ) ??
            DAILY_QUESTIONS.find((q) => q.enemArea === areaObj.id) ??
            DAILY_QUESTIONS[0];
        }
        setLoadedBatch({
          key: batchRequestKey,
          data: { questions: fallbackQuestions, source: "fallback" },
        });
      });

    return () => controller.abort();
  }, [apiSeed, batchRequestKey, currentEdition, selectedYear, todayKey]);

  const activeBatch =
    loadedBatch && loadedBatch.key === batchRequestKey ? loadedBatch.data : null;
  const isLoadingQuestion = Boolean(todayKey) && !activeBatch;

  const fallbackQuestion =
    DAILY_QUESTIONS.find(
      (q) => q.enemArea === selectedArea && q.edition === currentEdition
    ) ??
    DAILY_QUESTIONS.find((q) => q.enemArea === selectedArea) ??
    DAILY_QUESTIONS[0];

  const question = activeBatch?.questions[selectedArea] ?? fallbackQuestion;

  const progress: QuestionProgress = persisted.progressByQuestion[question.id] ?? {
    attempts: [],
    solved: false,
  };

  const attempts = progress.attempts;
  const isSolved = progress.solved;
  const isFailed = !isSolved && attempts.length >= MAX_ATTEMPTS;
  const isFinished = isSolved || isFailed;
  const attemptCount = attempts.length;
  const perfMeta = getPerformanceMeta(Math.max(1, attemptCount), isSolved);

  // Status das 4 áreas na edição atual
  const editionAreaStatuses = ENEM_AREAS.map((area) => {
    const q =
      activeBatch?.questions[area.id] ??
      DAILY_QUESTIONS.find(
        (item) => item.enemArea === area.id && item.edition === currentEdition
      );
    const p = q ? persisted.progressByQuestion[q.id] : undefined;
    const solved = Boolean(p?.solved);
    const failed = !solved && (p?.attempts.length ?? 0) >= MAX_ATTEMPTS;
    return {
      areaId: area.id,
      solved,
      failed,
      finished: solved || failed,
    };
  });

  const completedAreasInEdition = editionAreaStatuses.filter(
    (s) => s.finished
  ).length;

  const currentEssayPrompt = getDailyEssayPrompt(
    effectiveDate,
    currentEdition,
    essaySeed,
    essayAxisFilter
  );
  const isDailyEssayTheme = essaySeed === "daily" && essayAxisFilter === "all";
  const currentEssayState: SavedEssayState = persisted.essaysByPromptId[
    currentEssayPrompt.id
  ] ?? {
    title: "",
    text: "",
    customTheme: "",
    evaluation: null,
  };
  const isEssayEvaluated = Boolean(currentEssayState.evaluation);
  const completedTasksInEdition =
    completedAreasInEdition + (isEssayEvaluated ? 1 : 0);

  const nextPendingArea = editionAreaStatuses.find(
    (s) => s.areaId !== selectedArea && !s.finished
  )?.areaId;

  const clearTimers = useCallback(() => {
    if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
    if (animTimerRef.current) clearTimeout(animTimerRef.current);
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [clearTimers]);

  // Seleção de alternativa
  const handleSelectOption = (option: QuestionOption) => {
    if (isFinished || attempts.includes(option.letter)) return;

    const nextAttempts = [...attempts, option.letter];
    const solvedNow = option.isCorrect;
    const failedNow = !solvedNow && nextAttempts.length >= MAX_ATTEMPTS;

    const nextProgressByQuestion: Record<string, QuestionProgress> = {
      ...persisted.progressByQuestion,
      [question.id]: {
        attempts: nextAttempts,
        solved: solvedNow,
        solvedAt: solvedNow || failedNow ? new Date().toISOString() : undefined,
      },
    };

    let nextGlobalStats = persisted.stats;
    let nextStatsByArea = persisted.statsByArea;
    let nextActivityByDate = persisted.activityByDate;

    if (solvedNow || failedNow) {
      const localDateKey = getLocalDateKey(new Date());
      nextGlobalStats = applyResultToStats(
        persisted.stats,
        question.id,
        solvedNow,
        nextAttempts.length
      );
      nextStatsByArea = {
        ...persisted.statsByArea,
        [question.enemArea]: applyResultToStats(
          persisted.statsByArea[question.enemArea],
          question.id,
          solvedNow,
          nextAttempts.length
        ),
      };
      nextActivityByDate = recordDayActivity(
        persisted.activityByDate,
        localDateKey,
        question.id,
        question.enemArea,
        solvedNow
      );
    }

    writeStorageState({
      ...persisted,
      progressByQuestion: nextProgressByQuestion,
      stats: nextGlobalStats,
      statsByArea: nextStatsByArea,
      activityByDate: nextActivityByDate,
    });

    if (animTimerRef.current) clearTimeout(animTimerRef.current);

    if (solvedNow) {
      setShakingLetter(null);
      setPulsingLetter(option.letter);
      animTimerRef.current = setTimeout(() => setPulsingLetter(null), 800);

      if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
      modalTimerRef.current = setTimeout(() => {
        setActiveModal("result");
      }, 720);
    } else {
      setPulsingLetter(null);
      setShakingLetter(option.letter);
      animTimerRef.current = setTimeout(() => setShakingLetter(null), 500);

      if (failedNow) {
        if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
        modalTimerRef.current = setTimeout(() => {
          setActiveModal("result");
        }, 850);
      }
    }
  };

  const selectOptionRef = useRef(handleSelectOption);
  useEffect(() => {
    selectOptionRef.current = handleSelectOption;
  });

  // Atalhos de teclado: A–E para responder, Esc para fechar modais
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (lightboxOpenRef.current) return;

      if (event.key === "Escape" && activeModal !== "none") {
        setActiveModal("none");
        return;
      }

      const target = event.target as HTMLElement | null;
      const isTypingField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        Boolean(target?.isContentEditable);

      if (
        isTypingField ||
        isEssayTab ||
        activeModal !== "none" ||
        isFinished ||
        isLoadingQuestion
      ) {
        return;
      }

      const key = event.key.toUpperCase();
      const mapNumberToLetter: Record<string, OptionLetter> = {
        "1": "A",
        "2": "B",
        "3": "C",
        "4": "D",
        "5": "E",
      };
      const targetLetter = (mapNumberToLetter[key] ?? key) as OptionLetter;
      const found = question.options.find((opt) => opt.letter === targetLetter);
      if (found) {
        selectOptionRef.current(found);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal, isEssayTab, isFinished, isLoadingQuestion, question.options]);

  // Trocar aba (áreas objetivas ou Redação)
  const handleSelectTab = (tab: ActiveTab) => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);
    setActiveTab(tab);
  };

  // Atualizar rascunho/avaliação da Redação no localStorage
  const handleUpdateEssayState = (nextEssay: SavedEssayState) => {
    writeStorageState({
      ...persisted,
      essaysByPromptId: {
        ...persisted.essaysByPromptId,
        [currentEssayPrompt.id]: nextEssay,
      },
    });
  };

  // Registrar conclusão da Redação no Track de Dias
  const handleEssayEvaluated = (evaluation: EssayEvaluation) => {
    const localDateKey = getLocalDateKey(new Date());
    const nextActivityByDate = recordDayActivity(
      persisted.activityByDate,
      localDateKey,
      currentEssayPrompt.id,
      "linguagens",
      evaluation.totalScore >= 600
    );
    writeStorageState({
      ...persisted,
      essaysByPromptId: {
        ...persisted.essaysByPromptId,
        [currentEssayPrompt.id]: {
          ...currentEssayState,
          evaluation,
        },
      },
      activityByDate: nextActivityByDate,
    });
  };

  // Compartilhar resultado (WhatsApp / X)
  const handleShare = async () => {
    const text = buildShareText(question, attempts, isSolved);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopied(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  // Modo Desenvolvedor: sortear novas questões da api.enem.dev
  const handleRollNewApiQuestions = () => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);
    setApiSeed(`roll-${Date.now()}`);
  };

  // Modo Desenvolvedor: trocar edição
  const handleSwitchEdition = (idx: number) => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);
    setApiSeed("daily");
    setEssaySeed("daily");
    setEditionIndex(idx);
  };

  // Modo Desenvolvedor: resetar apenas a questão ou redação atual
  const handleResetCurrentQuestion = () => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);

    if (isEssayTab) {
      const nextEssays = { ...persisted.essaysByPromptId };
      delete nextEssays[currentEssayPrompt.id];
      writeStorageState({
        ...persisted,
        essaysByPromptId: nextEssays,
      });
      return;
    }

    const nextProgress = { ...persisted.progressByQuestion };
    delete nextProgress[question.id];

    writeStorageState({
      ...persisted,
      progressByQuestion: nextProgress,
    });
  };

  // Modo Desenvolvedor: simular histórico de dias para testar o track
  const handleSimulateDayTrack = () => {
    const baseToday = getLocalDateKey(new Date());
    const samplePattern: Array<{
      offset: number;
      areas: EnemArea[];
      solved: number;
    }> = [
        { offset: -18, areas: ["natureza"], solved: 1 },
        { offset: -16, areas: ["natureza", "matematica"], solved: 2 },
        { offset: -15, areas: ["humanas"], solved: 0 },
        { offset: -11, areas: ["linguagens", "humanas", "natureza"], solved: 3 },
        { offset: -9, areas: ["matematica", "linguagens"], solved: 2 },
        { offset: -5, areas: ["natureza", "matematica", "humanas", "linguagens"], solved: 4 },
        { offset: -4, areas: ["natureza", "humanas"], solved: 2 },
        { offset: -3, areas: ["matematica", "linguagens", "natureza"], solved: 2 },
        { offset: -2, areas: ["humanas"], solved: 1 },
        { offset: -1, areas: ["natureza", "matematica", "humanas", "linguagens"], solved: 3 },
      ];

    const nextActivity: Record<string, DayActivity> = {
      ...persisted.activityByDate,
    };

    for (const item of samplePattern) {
      const key = shiftLocalDateKey(baseToday, item.offset);
      const qIds = item.areas.map((a, i) => `sim-${key}-${a}-${i}`);
      nextActivity[key] = {
        completedQuestionIds: qIds,
        solvedQuestionIds: qIds.slice(0, item.solved),
        areas: item.areas,
      };
    }

    writeStorageState({
      ...persisted,
      activityByDate: nextActivity,
    });
  };

  // Modo Desenvolvedor: resetar todo o localStorage
  const handleResetAllStorage = () => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);
    clearStorageState();
  };

  const areaMeta = ENEM_AREA_META[question.enemArea];
  const difficultyStyle = DIFFICULTY_STYLES[question.difficulty];

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100 relative overflow-x-hidden">
      {/* ====================================================================
          CABEÇALHO
         ==================================================================== */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-1.5 w-24 sm:w-36">
            <button
              type="button"
              onClick={() => setActiveModal("help")}
              aria-label="Como Jogar"
              title="Como Jogar"
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <HelpCircle className="h-4.5 w-4.5" />
            </button>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2">
              <Image
                src="/logo.png"
                alt="Logo ENEM Diário"
                width={32}
                height={32}
                priority
                className="h-8 w-8 rounded-lg object-cover shrink-0"
              />
              <h1 className="font-heading font-bold tracking-[0.12em] text-base sm:text-lg text-zinc-50 uppercase">
                ENEM DIÁRIO
              </h1>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400">
                {question.edition}
              </span>
              {devMode && (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300">
                  DEV
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 w-24 sm:w-36">
            {dayMetrics.currentDayStreak > 0 && (
              <div className="relative group/streak hidden sm:block">
                <button
                  type="button"
                  onClick={() => setActiveModal("stats")}
                  aria-label={`Ofensiva diária: ${dayMetrics.currentDayStreak} ${
                    dayMetrics.currentDayStreak === 1 ? "dia seguido" : "dias seguidos"
                  }`}
                  className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-lg bg-amber-500/10 hover:bg-amber-500/18 border border-amber-500/25 hover:border-amber-500/45 text-amber-300 text-xs font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Flame className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                  <span>
                    {dayMetrics.currentDayStreak}{" "}
                    {dayMetrics.currentDayStreak === 1 ? "dia" : "dias"}
                  </span>
                </button>
                <div className="pointer-events-none opacity-0 group-hover/streak:opacity-100 transition-opacity absolute right-0 top-full mt-2 w-52 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-[11px] leading-snug text-zinc-300 shadow-xl z-40">
                  <strong className="text-amber-300 block mb-0.5">
                    Ofensiva diária
                  </strong>
                  Você respondeu o ENEM Diário por{" "}
                  <span className="font-mono text-zinc-100">
                    {dayMetrics.currentDayStreak}{" "}
                    {dayMetrics.currentDayStreak === 1 ? "dia seguido" : "dias seguidos"}
                  </span>
                  . Clique para ver o histórico.
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => setActiveModal("stats")}
              aria-label="Estatísticas"
              title="Estatísticas e Track de Dias"
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            >
              <BarChart3 className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          CONTEÚDO PRINCIPAL — ABAS DO ENEM + CARD DA QUESTÃO
         ==================================================================== */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-5 sm:py-7 flex flex-col justify-center gap-4">
        {/* Abas das 4 Áreas Temáticas + Redação ENEM */}
        <section aria-label="Áreas temáticas e Redação do ENEM" className="space-y-2.5">
          <div
            role="tablist"
            aria-label="Selecione uma área do ENEM ou Redação"
            className="grid grid-cols-2 sm:grid-cols-5 gap-2"
          >
            {ENEM_AREAS.map((area) => {
              const meta = ENEM_AREA_META[area.id];
              const Icon = meta.icon;
              const isSelected = activeTab === area.id;
              const status = editionAreaStatuses.find(
                (s) => s.areaId === area.id
              );

              return (
                <button
                  key={area.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(area.id)}
                  title={`${area.label} — ${area.description}`}
                  className={`relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${isSelected
                    ? meta.activeTab
                    : "bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900"
                    }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isSelected ? meta.iconColor : "text-zinc-500"
                        }`}
                    />
                    <span className="text-xs font-semibold truncate">
                      {area.shortLabel}
                    </span>
                  </span>

                  {/* Status da área na edição atual */}
                  {status?.solved ? (
                    <span
                      aria-label="Concluída com acerto"
                      className="h-4.5 w-4.5 rounded-full bg-[#22c55e]/20 border border-[#22c55e]/50 text-[#22c55e] flex items-center justify-center shrink-0"
                    >
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  ) : status?.failed ? (
                    <span
                      aria-label="Tentativas esgotadas"
                      className="h-4.5 w-4.5 rounded-full bg-[#ef4444]/20 border border-[#ef4444]/50 text-[#ef4444] flex items-center justify-center shrink-0"
                    >
                      <X className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span
                      aria-label="Pendente"
                      className={`h-2 w-2 rounded-full shrink-0 ${isSelected ? meta.dot : "bg-zinc-700"
                        }`}
                    />
                  )}
                </button>
              );
            })}

            {/* 5ª Aba: Redação ENEM com correção por IA */}
            <button
              type="button"
              role="tab"
              aria-selected={isEssayTab}
              onClick={() => handleSelectTab("redacao")}
              title={
                isEssayEvaluated && currentEssayState.evaluation
                  ? `Redação ENEM — Avaliada (${currentEssayState.evaluation.totalScore}/1000)`
                  : "Redação ENEM — Escreva e receba correção por IA nas 5 competências"
              }
              className={`col-span-2 sm:col-span-1 relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${isEssayTab
                ? "bg-emerald-500/14 border-emerald-500/45 text-emerald-200 shadow-[0_0_20px_-8px_rgba(34,197,94,0.45)]"
                : "bg-zinc-900/60 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 hover:bg-zinc-900"
                }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <PenLine
                  className={`h-4 w-4 shrink-0 ${isEssayTab ? "text-emerald-400" : "text-zinc-500"
                    }`}
                />
                <span className="text-xs font-semibold truncate">Redação</span>
              </span>

              {isEssayEvaluated ? (
                <span
                  aria-label="Redação avaliada"
                  className="h-4.5 w-4.5 rounded-full bg-[#22c55e]/20 border border-[#22c55e]/50 text-[#22c55e] flex items-center justify-center shrink-0"
                >
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              ) : (
                <span
                  aria-label="Pendente"
                  className={`h-2 w-2 rounded-full shrink-0 ${isEssayTab ? "bg-emerald-400" : "bg-zinc-700"
                    }`}
                />
              )}
            </button>
          </div>

          {/* Barra discreta de progresso diário entre as 4 áreas + Redação */}
          <div className="flex items-center justify-between gap-3 px-1">
            <span className="text-[11px] text-zinc-500">
              {isEssayTab ? (
                <>
                  Redação ENEM{" "}
                  <span className="hidden sm:inline text-zinc-600">
                    • Avaliação por IA nas 5 competências do INEP
                  </span>
                </>
              ) : (
                <>
                  {areaMeta.label}{" "}
                  <span className="hidden sm:inline text-zinc-600">
                    •{" "}
                    {
                      ENEM_AREAS.find((a) => a.id === question.enemArea)
                        ?.description
                    }
                  </span>
                </>
              )}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-16 h-1.5 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
                <div
                  className="h-full bg-[#22c55e] transition-all duration-500"
                  style={{ width: `${(completedTasksInEdition / 5) * 100}%` }}
                />
              </div>
              <span className="font-mono text-[11px] text-zinc-400">
                {completedTasksInEdition}/5 hoje
              </span>
            </div>
          </div>
        </section>

        {/* Conteúdo da Aba: Redação ou Questão Objetiva */}
        {isEssayTab ? (
          <RedacaoEnem
            prompt={currentEssayPrompt}
            savedState={currentEssayState}
            axes={ESSAY_AXES}
            selectedAxis={essayAxisFilter}
            isDailyTheme={isDailyEssayTheme}
            devMode={devMode}
            onSelectAxis={(axis) => {
              setEssayAxisFilter(axis);
              setEssaySeed(axis === "all" ? "daily" : `axis-${Date.now()}`);
            }}
            onRollTheme={() => setEssaySeed(`roll-${Date.now()}`)}
            onResetToDailyTheme={() => {
              setEssayAxisFilter("all");
              setEssaySeed("daily");
            }}
            onUpdateState={handleUpdateEssayState}
            onEvaluated={handleEssayEvaluated}
          />
        ) : (
          <article className="rounded-2xl border border-zinc-800/90 bg-zinc-900/65 shadow-2xl shadow-black/50 p-5 sm:p-7">
            {isLoadingQuestion ? (
              <div className="py-10 flex flex-col items-center justify-center gap-3 text-center">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    Carregando questão oficial do ENEM...
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5 font-mono">
                    api.enem.dev • {areaMeta.label}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${areaMeta.badge}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${areaMeta.dot}`} />
                      {question.discipline}
                    </span>
                    {question.source?.isFromApi ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono border bg-emerald-500/10 text-emerald-300 border-emerald-500/25">
                        ENEM Oficial
                      </span>
                    ) : (
                      <>
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${difficultyStyle}`}
                        >
                          {question.difficulty}
                        </span>
                        {activeBatch?.source === "fallback" && (
                          <button
                            type="button"
                            onClick={handleRollNewApiQuestions}
                            title="API indisponível no momento — clique para tentar novamente"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-mono border border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
                          >
                            <WifiOff className="h-3 w-3" />
                            Offline
                            <RefreshCw className="h-2.5 w-2.5 ml-0.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  <div
                    className="flex items-center gap-1.5"
                    aria-label={`Tentativas: ${attemptCount} de ${MAX_ATTEMPTS}`}
                  >
                    <span className="text-[11px] font-mono text-zinc-500 mr-1 hidden sm:inline">
                      {isSolved
                        ? `${attemptCount}/${MAX_ATTEMPTS}`
                        : isFailed
                          ? `X/${MAX_ATTEMPTS}`
                          : `TENTATIVA ${Math.min(attemptCount + 1, MAX_ATTEMPTS)}/${MAX_ATTEMPTS}`}
                    </span>
                    {[0, 1, 2, 3].map((slotIndex) => {
                      const isUsed = slotIndex < attempts.length;
                      const isCorrectSlot =
                        isSolved && slotIndex === attempts.length - 1;
                      const isCurrentSlot = !isFinished && slotIndex === attempts.length;

                      return (
                        <span
                          key={slotIndex}
                          className={`h-3.5 w-3.5 rounded-lg border transition-all duration-300 ${isCorrectSlot
                            ? "bg-[#22c55e] border-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.5)]"
                            : isUsed
                              ? "bg-[#ef4444] border-[#ef4444]/80"
                              : isCurrentSlot
                                ? "bg-zinc-800 border-zinc-500"
                                : "bg-zinc-900 border-zinc-800"
                            }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Enunciado + Imagens Oficiais + Comando */}
                <div className="mb-6 space-y-4">
                  <StatementBlocks text={question.statement} />

                  {question.images && question.images.length > 0 && (
                    <div className="space-y-3">
                      {question.images.map((imgUrl, idx) => (
                        <button
                          key={imgUrl}
                          type="button"
                          onClick={() =>
                            setLightboxImage({
                              src: imgUrl,
                              alt: `Imagem ${idx + 1} da ${question.discipline}`,
                              caption: `${question.discipline} — Imagem ${idx + 1}`,
                            })
                          }
                          title="Clique para ampliar a imagem"
                          className="group/img relative w-full rounded-xl bg-zinc-100 border border-zinc-700/60 hover:border-emerald-500/70 p-3 flex items-center justify-center overflow-hidden cursor-zoom-in transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgUrl}
                            alt={`Imagem ${idx + 1} da ${question.discipline}`}
                            loading="lazy"
                            className="max-h-96 w-auto object-contain rounded"
                          />
                          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-950/85 border border-zinc-700 text-zinc-100 text-[11px] font-medium opacity-85 group-hover/img:opacity-100 transition-opacity">
                            <ZoomIn className="h-3.5 w-3.5 text-emerald-400" />
                            Ampliar
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {question.command && (
                    <p className="text-[0.98rem] sm:text-[1.05rem] leading-relaxed font-medium text-zinc-50 pt-1">
                      <MathText text={question.command} />
                    </p>
                  )}
                </div>

                {/* Alternativas A–E */}
                <div className="space-y-2.5" role="radiogroup" aria-label="Alternativas">
                  {question.options.map((option) => {
                    const isTried = attempts.includes(option.letter);
                    const isWrongSelected = isTried && !option.isCorrect;
                    const isCorrectSelected = isTried && option.isCorrect;
                    const isRevealedCorrect = isFailed && option.isCorrect;
                    const isCorrectVisible = isCorrectSelected || isRevealedCorrect;
                    const isLockedUntouched =
                      isFinished && !isTried && !isRevealedCorrect;
                    const isShaking = shakingLetter === option.letter;
                    const isPulsing = pulsingLetter === option.letter;

                    let containerClass =
                      "border-zinc-800 bg-zinc-950/60 hover:bg-zinc-800/75 hover:border-zinc-600 text-zinc-100 cursor-pointer";
                    let badgeClass =
                      "bg-zinc-900 border-zinc-700 text-zinc-300 group-hover:border-zinc-500 group-hover:text-white";

                    if (isCorrectVisible) {
                      containerClass =
                        "border-[#22c55e] bg-[#22c55e]/14 text-zinc-50 cursor-default shadow-[0_0_24px_-6px_rgba(34,197,94,0.35)]";
                      badgeClass =
                        "bg-[#22c55e] border-[#22c55e] text-zinc-950 font-bold";
                    } else if (isWrongSelected) {
                      containerClass =
                        "border-[#ef4444]/70 bg-[#3f3f46]/45 text-zinc-300 cursor-not-allowed";
                      badgeClass =
                        "bg-[#ef4444]/20 border-[#ef4444]/60 text-[#ef4444]";
                    } else if (isLockedUntouched) {
                      containerClass =
                        "border-zinc-800/60 bg-zinc-950/35 text-zinc-500 opacity-45 cursor-not-allowed";
                      badgeClass = "bg-zinc-900/60 border-zinc-800 text-zinc-600";
                    }

                    return (
                      <div
                        key={option.letter}
                        className={`group rounded-xl border transition-all duration-200 ${containerClass} ${isShaking ? "animate-fd-shake" : ""
                          } ${isPulsing ? "animate-fd-success-pulse" : ""}`}
                      >
                        <button
                          type="button"
                          disabled={isTried || isFinished}
                          onClick={() => handleSelectOption(option)}
                          className="w-full text-left px-3.5 py-3.5 sm:px-4 sm:py-4 flex items-start gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70 rounded-xl disabled:cursor-inherit"
                        >
                          <span
                            className={`shrink-0 mt-0.5 h-7 w-7 rounded-lg border font-mono text-xs font-semibold flex items-center justify-center transition-colors ${badgeClass}`}
                          >
                            {isCorrectVisible ? (
                              <Check className="h-4 w-4 stroke-[2.75]" />
                            ) : isWrongSelected ? (
                              <X className="h-4 w-4 stroke-[2.5]" />
                            ) : (
                              option.letter
                            )}
                          </span>
                          <div className="flex-1 space-y-2 min-w-0">
                            {option.text && (
                              <span
                                className={`block text-sm sm:text-[0.95rem] leading-relaxed ${isWrongSelected
                                  ? "line-through decoration-[#ef4444]/55 text-zinc-400"
                                  : ""
                                  }`}
                              >
                                <MathText text={option.text} />
                              </span>
                            )}
                          </div>
                        </button>

                        {option.image && (
                          <div className="px-3.5 pb-3.5 pl-14 sm:px-4 sm:pb-4 sm:pl-[3.625rem]">
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxImage({
                                  src: option.image as string,
                                  alt: `Alternativa ${option.letter} — ${question.discipline}`,
                                  caption: `${question.discipline} — Alternativa ${option.letter}`,
                                })
                              }
                              title={`Ampliar imagem da alternativa ${option.letter}`}
                              className="group/optimg relative rounded-lg bg-zinc-100 p-2 inline-flex border border-zinc-700/60 hover:border-emerald-500/70 cursor-zoom-in transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={option.image}
                                alt={`Alternativa ${option.letter}`}
                                loading="lazy"
                                className="max-h-36 w-auto object-contain rounded"
                              />
                              <span className="absolute top-1.5 right-1.5 h-6 w-6 rounded-md bg-zinc-950/85 border border-zinc-700 text-emerald-400 flex items-center justify-center opacity-85 group-hover/optimg:opacity-100 transition-opacity">
                                <ZoomIn className="h-3.5 w-3.5" />
                              </span>
                            </button>
                          </div>
                        )}

                        {(isTried || isRevealedCorrect) && (
                          <div
                            className={`animate-fd-reveal mx-3.5 mb-3.5 sm:mx-4 sm:mb-4 px-3 py-2.5 rounded-lg border text-xs sm:text-[13px] leading-relaxed flex items-start gap-2.5 ${isCorrectVisible
                              ? "bg-[#22c55e]/12 border-[#22c55e]/35 text-emerald-100"
                              : "bg-[#ef4444]/10 border-[#ef4444]/30 text-zinc-200"
                              }`}
                          >
                            {isCorrectVisible ? (
                              <CheckCircle2 className="h-4 w-4 text-[#22c55e] shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="h-4 w-4 text-[#ef4444] shrink-0 mt-0.5" />
                            )}
                            <div>
                              <span
                                className={`font-semibold mr-1.5 ${isCorrectVisible
                                  ? "text-[#22c55e]"
                                  : "text-red-400"
                                  }`}
                              >
                                {isRevealedCorrect
                                  ? `Resposta correta (${option.letter}):`
                                  : isCorrectSelected
                                    ? "Resposta correta:"
                                    : `Por que ${option.letter} não está correta:`}
                              </span>
                              <MathText text={option.feedback} />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Rodapé do Card */}
                {!isFinished ? (
                  <div className="mt-5 pt-4 border-t border-zinc-800/70 flex items-center justify-between text-xs text-zinc-500">
                    <span>
                      {attemptCount === 0
                        ? `Você tem ${MAX_ATTEMPTS} tentativas — acertar de 1ª garante pontuação máxima.`
                        : `Restam ${MAX_ATTEMPTS - attemptCount} ${MAX_ATTEMPTS - attemptCount === 1
                          ? "tentativa"
                          : "tentativas"
                        }. Releia com atenção e tente novamente.`}
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-zinc-600">
                      Teclas A–E
                    </span>
                  </div>
                ) : (
                  <div className="animate-fd-reveal mt-5 pt-4 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${perfMeta.badgeClass}`}
                      >
                        {isSolved ? (
                          <Trophy className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {perfMeta.title}
                      </span>
                      <span className="text-sm tracking-widest select-none">
                        {buildEmojiRow(attempts, isSolved)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {nextPendingArea && (
                        <button
                          type="button"
                          onClick={() => handleSelectTab(nextPendingArea)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-medium text-xs sm:text-sm transition-colors cursor-pointer"
                        >
                          Ir para {ENEM_AREA_META[nextPendingArea].shortLabel}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveModal("result")}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-emerald-400 text-zinc-950 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4" />
                        Ver Gabarito
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </article>
        )}

        {/* Faixa compacta de Track dos últimos 7 dias */}
        <button
          type="button"
          onClick={() => setActiveModal("stats")}
          className="w-full rounded-xl border border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900/85 hover:border-zinc-700/90 px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer text-left"
          title="Abrir histórico completo de 28 dias"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="h-8 w-8 rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-zinc-200 flex items-center gap-2">
                <span>Frequência semanal</span>
                {dayMetrics.currentDayStreak > 0 && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/12 border border-amber-500/25 text-amber-300 font-mono text-[10px]">
                    <Flame className="h-2.5 w-2.5 text-amber-400" />
                    {dayMetrics.currentDayStreak}d
                  </span>
                )}
              </div>
              <div className="text-[11px] text-zinc-500 truncate">
                {dayMetrics.totalActiveDays === 0
                  ? "Conclua uma questão para iniciar seu track de dias"
                  : `${dayMetrics.totalActiveDays} ${dayMetrics.totalActiveDays === 1 ? "dia ativo" : "dias ativos"
                  } • Clique para ver 28 dias`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {last7Days.length > 0
              ? last7Days.map((dateKey) => {
                const entry = persisted.activityByDate[dateKey];
                const level = getActivityLevel(entry);
                const isToday = dateKey === todayKey;

                return (
                  <div
                    key={dateKey}
                    className="flex flex-col items-center gap-1"
                  >
                    <span
                      className={`text-[9px] font-mono ${isToday
                        ? "text-emerald-400 font-bold"
                        : "text-zinc-500"
                        }`}
                    >
                      {getWeekdayLetter(dateKey)}
                    </span>
                    <span
                      className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${getHeatmapCellClass(
                        level
                      )} ${isToday ? "ring-1 ring-emerald-400/70" : ""}`}
                    >
                      {level === 4 ? (
                        <Check className="h-3 w-3 stroke-[3]" />
                      ) : level > 0 ? (
                        <span className="font-mono text-[9px] font-bold">
                          {entry?.areas.length ?? level}
                        </span>
                      ) : null}
                    </span>
                  </div>
                );
              })
              : Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <span className="text-[9px] font-mono text-zinc-600">-</span>
                  <span className="h-5 w-5 rounded-md border border-zinc-800 bg-zinc-900" />
                </div>
              ))}
          </div>
        </button>
      </main>

      {/* ====================================================================
          RODAPÉ — MODO DESENVOLVEDOR (/dev)
         ==================================================================== */}
      {devMode && (
        <footer className="border-t border-zinc-900 bg-zinc-950/90 mt-auto">
          <div className="max-w-2xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-amber-400/90">
                <Wrench className="h-3.5 w-3.5 text-amber-400/80" />
                Modo Dev:
              </span>
              <div className="flex items-center gap-1">
                {EDITIONS.map((ed, idx) => {
                  const isCurrent = idx === editionIndex;
                  const editionQuestions = DAILY_QUESTIONS.filter(
                    (q) => q.edition === ed
                  );
                  const doneCount = editionQuestions.filter((q) => {
                    const p = persisted.progressByQuestion[q.id];
                    return (
                      p?.solved || (p?.attempts.length ?? 0) >= MAX_ATTEMPTS
                    );
                  }).length;

                  return (
                    <button
                      key={ed}
                      type="button"
                      onClick={() => handleSwitchEdition(idx)}
                      title={`Edição ${ed} (${doneCount}/${editionQuestions.length} áreas concluídas)`}
                      className={`relative px-2.5 py-1 rounded-md font-mono text-[11px] border transition-colors cursor-pointer ${isCurrent
                        ? "bg-zinc-800 border-zinc-600 text-zinc-100 font-semibold"
                        : "bg-zinc-900/70 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                        }`}
                    >
                      {ed}
                      {doneCount > 0 && (
                        <span
                          aria-label={`${doneCount} áreas concluídas`}
                          className={`absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full ring-2 ring-zinc-950 ${doneCount === editionQuestions.length
                            ? "bg-[#22c55e]"
                            : "bg-amber-400"
                            }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-center">
              <select
                aria-label="Filtrar ano da prova ENEM"
                value={selectedYear}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedYear(val === "auto" ? "auto" : Number(val));
                }}
                className="px-2 py-1 rounded-md border border-zinc-800 bg-zinc-900 text-zinc-300 font-mono text-[11px] focus:outline-none focus:border-zinc-600 cursor-pointer"
              >
                <option value="auto">Ano: Auto</option>
                {API_YEARS.map((y) => (
                  <option key={y} value={y}>
                    ENEM {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleRollNewApiQuestions}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-sky-900/80 bg-sky-950/30 text-sky-300/90 hover:text-sky-200 hover:border-sky-700/70 transition-colors cursor-pointer"
                title="Busca um novo conjunto de 4 questões reais da api.enem.dev"
              >
                <Shuffle className="h-3 w-3" />
                Sortear API
              </button>
              <button
                type="button"
                onClick={handleSimulateDayTrack}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-900/80 bg-emerald-950/30 text-emerald-300/90 hover:text-emerald-200 hover:border-emerald-700/70 transition-colors cursor-pointer"
                title="Popula dias anteriores fictícios para testar o track de frequência"
              >
                <CalendarDays className="h-3 w-3" />
                Simular dias
              </button>
              <button
                type="button"
                onClick={handleResetCurrentQuestion}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors cursor-pointer"
                title="Limpa apenas as tentativas desta questão"
              >
                <RotateCcw className="h-3 w-3" />
                Refazer atual
              </button>
              <button
                type="button"
                onClick={handleResetAllStorage}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-950/80 bg-red-950/30 text-red-400/90 hover:text-red-300 hover:border-red-800/70 transition-colors cursor-pointer"
                title="Limpa todo o progresso e estatísticas do localStorage"
              >
                <Trash2 className="h-3 w-3" />
                Resetar localStorage
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 transition-colors"
                title="Voltar para a versão normal do jogo"
              >
                <ArrowLeft className="h-3 w-3" />
                Sair
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* ====================================================================
          MODAL PÓS-JOGO (FEEDBACK PEDAGÓGICO & SOCIAL)
         ==================================================================== */}
      {activeModal === "result" && isFinished && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setActiveModal("none")}
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-modal-title"
        >
          <div
            className="animate-fd-modal-in w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-[#121215] shadow-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="font-mono text-xs text-zinc-400">
                    ENEM DIÁRIO {question.edition}
                  </span>
                  <span className="text-zinc-700">•</span>
                  <span className="text-xs font-medium text-zinc-300">
                    {areaMeta.label}
                  </span>
                </div>
                <h2
                  id="result-modal-title"
                  className={`text-xl sm:text-2xl font-bold flex items-center gap-2 ${perfMeta.accentClass}`}
                >
                  {isSolved ? (
                    <Sparkles className="h-5 w-5" />
                  ) : (
                    <XCircle className="h-5 w-5" />
                  )}
                  {perfMeta.title}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                  {perfMeta.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal("none")}
                aria-label="Fechar"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Placar Visual Estilo Termo */}
            <div className="rounded-xl bg-zinc-950/80 border border-zinc-800/90 p-4 mb-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-zinc-400">
                  {isSolved ? (
                    <>
                      Resolvido na{" "}
                      <strong className="text-zinc-100">
                        {perfMeta.ordinal}
                      </strong>{" "}
                      tentativa ({attemptCount}/{MAX_ATTEMPTS})
                    </>
                  ) : (
                    <>
                      Tentativas esgotadas{" "}
                      <strong className="text-red-400">
                        (X/{MAX_ATTEMPTS})
                      </strong>
                    </>
                  )}
                </div>
                <div className="text-xl tracking-[0.2em] mt-1.5 select-none">
                  {buildEmojiRow(attempts, isSolved)}
                </div>
              </div>
              <div className="text-right">
                <div
                  className={`text-2xl font-bold font-mono ${isSolved ? "text-emerald-400" : "text-zinc-500"
                    }`}
                >
                  {perfMeta.points}
                </div>
                <div className="text-[11px] uppercase tracking-wider text-zinc-500 font-mono">
                  pontos
                </div>
              </div>
            </div>

            {/* Resolução Comentada Completa */}
            <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/25 p-4 mb-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
                <BookOpen className="h-3.5 w-3.5" />
                Resolução Comentada
              </div>
              <div className="mb-2.5 px-3 py-1.5 rounded-lg bg-zinc-950/70 border border-emerald-500/20 font-mono text-xs sm:text-[13px] text-emerald-200 overflow-x-auto">
                <MathText text={question.keyConcept} />
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-200">
                <MathText text={question.fullExplanation} />
              </p>
            </div>

            {/* Estatísticas Acumuladas (Geral + Por Área) */}
            <div className="mb-5">
              <StatsOverview
                globalStats={persisted.stats}
                statsByArea={persisted.statsByArea}
                activityByDate={persisted.activityByDate}
                todayKey={todayKey}
                initialScope={question.enemArea}
                highlightArea={question.enemArea}
                highlightBucket={
                  isSolved ? getBucketKey(attemptCount) : isFailed ? "X" : null
                }
              />
            </div>

            {/* Ações Finais: Próxima área, Countdown e Compartilhar */}
            <div className="pt-4 border-t border-zinc-800 space-y-3">
              {nextPendingArea && (
                <button
                  type="button"
                  onClick={() => handleSelectTab(nextPendingArea)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Continuar para {ENEM_AREA_META[nextPendingArea].label}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-zinc-950/70 border border-zinc-800/80">
                  <Clock className="h-4 w-4 text-zinc-400 shrink-0" />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Próxima edição em
                    </div>
                    <div className="font-mono text-sm font-bold text-zinc-100 tabular-nums">
                      {countdown}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleShare}
                  className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all cursor-pointer ${copied
                    ? "bg-emerald-400 text-zinc-950"
                    : "bg-[#22c55e] hover:bg-emerald-400 text-zinc-950 shadow-lg shadow-emerald-500/15"
                    }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 stroke-[2.75]" />
                      Resultado Copiado!
                    </>
                  ) : (
                    <>
                      <Share2 className="h-4 w-4" />
                      Compartilhar Resultado
                    </>
                  )}
                </button>
              </div>
            </div>

            {copied && (
              <div className="animate-fd-reveal mt-3 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-[11px] font-mono text-zinc-400 flex items-start gap-2">
                <Copy className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <pre className="whitespace-pre-wrap font-mono leading-relaxed">
                  {buildShareText(question, attempts, isSolved)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL "COMO JOGAR"
         ==================================================================== */}
      {activeModal === "help" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setActiveModal("none")}
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-modal-title"
        >
          <div
            className="animate-fd-modal-in w-full max-w-md rounded-2xl border border-zinc-800 bg-[#121215] shadow-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2
                id="help-modal-title"
                className="text-lg font-bold text-zinc-100 flex items-center gap-2"
              >
                <HelpCircle className="h-5 w-5 text-emerald-400" />
                Como Jogar
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal("none")}
                aria-label="Fechar"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
              <p>
                Todo dia, enfrente 4 desafios inéditos — um para cada{" "}
                <strong className="text-zinc-100">
                  área temática do ENEM
                </strong>{" "}
                (Natureza, Matemática, Humanas e Linguagens), cada um com{" "}
                <strong className="text-zinc-100">5 alternativas (A–E)</strong>{" "}
                e até{" "}
                <strong className="text-zinc-100">
                  {MAX_ATTEMPTS} tentativas
                </strong>
                .
              </p>

              <div className="space-y-2.5">
                <div className="rounded-xl border border-[#ef4444]/60 bg-[#3f3f46]/40 p-3 flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-md bg-[#ef4444]/20 border border-[#ef4444]/50 text-[#ef4444] flex items-center justify-center shrink-0 mt-0.5">
                    <X className="h-3.5 w-3.5" />
                  </span>
                  <div className="text-xs leading-relaxed">
                    <strong className="text-zinc-100 block mb-0.5">
                      Alternativa incorreta
                    </strong>
                    Fica bloqueada e revela uma pista educativa explicando o
                    distrator para ajudar na próxima escolha.
                  </div>
                </div>

                <div className="rounded-xl border border-[#22c55e] bg-[#22c55e]/12 p-3 flex items-start gap-2.5">
                  <span className="h-6 w-6 rounded-md bg-[#22c55e] text-zinc-950 flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="h-3.5 w-3.5 stroke-[2.75]" />
                  </span>
                  <div className="text-xs leading-relaxed">
                    <strong className="text-zinc-100 block mb-0.5">
                      Alternativa correta
                    </strong>
                    Conclui a área do dia, libera a resolução comentada completa
                    e gera um resumo para compartilhar sem spoilers.
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/75 border border-zinc-800/80 p-3.5 space-y-2 text-xs">
                <div className="font-semibold uppercase tracking-wider text-zinc-400 text-[11px]">
                  Classificação & Pontuação
                </div>
                <div className="flex items-center justify-between">
                  <span>1ª tentativa (1/4) 🟩⬜⬜⬜</span>
                  <span className="font-semibold text-emerald-400">
                    Nota 1000 • 100 pts
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>2ª tentativa (2/4) 🟥🟩⬜⬜</span>
                  <span className="font-semibold text-teal-400">
                    Ótimo desempenho • 80 pts
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>3ª ou 4ª tentativa 🟥🟥🟩⬜</span>
                  <span className="font-semibold text-amber-400">
                    Acertou com esforço
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-400">
                  <span>4 erros (X/4) 🟥🟥🟥🟥</span>
                  <span className="font-semibold text-red-400">
                    Resposta revelada
                  </span>
                </div>
              </div>

              <p className="text-xs text-zinc-500">
                Dica: no computador, pressione as teclas{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                  A
                </kbd>{" "}
                a{" "}
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                  E
                </kbd>{" "}
                para responder.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL "ESTATÍSTICAS"
         ==================================================================== */}
      {activeModal === "stats" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          onClick={() => setActiveModal("none")}
          role="dialog"
          aria-modal="true"
          aria-labelledby="stats-modal-title"
        >
          <div
            className="animate-fd-modal-in w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-[#121215] shadow-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h2
                id="stats-modal-title"
                className="text-lg font-bold text-zinc-100 flex items-center gap-2"
              >
                <BarChart3 className="h-5 w-5 text-emerald-400" />
                Suas Estatísticas
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal("none")}
                aria-label="Fechar"
                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <StatsOverview
              globalStats={persisted.stats}
              statsByArea={persisted.statsByArea}
              activityByDate={persisted.activityByDate}
              todayKey={todayKey}
              showDayTracker
              initialScope="all"
              highlightArea={question.enemArea}
              highlightBucket={
                isSolved ? getBucketKey(attemptCount) : isFailed ? "X" : null
              }
            />

            <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Clock className="h-4 w-4 text-zinc-500" />
                <span>Próxima edição:</span>
                <span className="font-mono font-semibold text-zinc-200 tabular-nums">
                  {countdown}
                </span>
              </div>

              {isFinished && (
                <button
                  type="button"
                  onClick={() => setActiveModal("result")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22c55e] hover:bg-emerald-400 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Ver Resultado
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Lightbox de Zoom para imagens das questões e alternativas */}
      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}

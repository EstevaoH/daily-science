"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Atom,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  HelpCircle,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Trophy,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { DailyQuestion, Difficulty, OptionLetter, PhysicsArea, QuestionOption, QuestionProgress } from "@/app/types/question";
import { DAILY_QUESTIONS } from "@/app/utils/questions";


const MAX_ATTEMPTS = 4;

interface PlayerStats {
  gamesPlayed: number;
  firstTryWins: number;
  currentStreak: number;
  maxStreak: number;
  distribution: {
    "1": number;
    "2": number;
    "3": number;
    "4": number;
    X: number;
  };
  completedIds: string[];
}

interface PersistedState {
  progressByQuestion: Record<string, QuestionProgress>;
  stats: PlayerStats;
}

const STORAGE_KEY = "fisica-diaria:v1";

const DEFAULT_STATS: PlayerStats = {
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

const DEFAULT_PERSISTED_STATE: PersistedState = {
  progressByQuestion: {},
  stats: DEFAULT_STATS,
};

const AREA_STYLES: Record<
  PhysicsArea,
  { badge: string; dot: string }
> = {
  Mecânica: {
    badge: "bg-sky-500/12 text-sky-300 border-sky-500/25",
    dot: "bg-sky-400",
  },
  Termodinâmica: {
    badge: "bg-orange-500/12 text-orange-300 border-orange-500/25",
    dot: "bg-orange-400",
  },
  Eletromagnetismo: {
    badge: "bg-amber-500/12 text-amber-300 border-amber-500/25",
    dot: "bg-amber-400",
  },
  Óptica: {
    badge: "bg-violet-500/12 text-violet-300 border-violet-500/25",
    dot: "bg-violet-400",
  },
  "Física Moderna": {
    badge: "bg-fuchsia-500/12 text-fuchsia-300 border-fuchsia-500/25",
    dot: "bg-fuchsia-400",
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
      title: "Gênio da Física",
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
    subtitle: "Cada erro refinou sua intuição física.",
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
  if (!solved) {
    return [
      `Física Diária ${question.edition} - X/${MAX_ATTEMPTS} ${squares}`,
      `⚛️ ${perf.title} • ${question.area}`,
    ].join("\n");
  }
  return [
    `Física Diária ${question.edition} - Acertei de ${perf.ordinal}! ${squares}`,
    `⚛️ ${perf.title} (${perf.points} pts) • ${question.area}`,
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

/**
 * Renderiza texto com suporte a formatação matemática básica:
 * - Sobrescritos: `m/s^{2}`, `λ^{-4}`, `10^{8}`
 * - Subscritos: `f_{0}`, `E_{c,máx}`, `N_{2}`, `R_{eq}`
 */
function MathText({ text }: { text: string }) {
  const tokens = text.split(/(\^\{[^}]+\}|_\{[^}]+\})/g);
  return (
    <>
      {tokens.map((token, idx) => {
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
    const rawDist = parsed.stats?.distribution as
      | Partial<Record<"1" | "2" | "3" | "4" | "4+" | "X", number>>
      | undefined;
    const d1 = rawDist?.["1"] ?? 0;
    const d2 = rawDist?.["2"] ?? 0;
    const d3 = rawDist?.["3"] ?? 0;
    const d4 = rawDist?.["4"] ?? rawDist?.["4+"] ?? 0;
    const inferredFailed = Math.max(
      0,
      (parsed.stats?.gamesPlayed ?? 0) - (d1 + d2 + d3 + d4)
    );
    cachedParsedState = {
      progressByQuestion: parsed.progressByQuestion ?? {},
      stats: {
        ...DEFAULT_STATS,
        ...(parsed.stats ?? {}),
        distribution: {
          "1": d1,
          "2": d2,
          "3": d3,
          "4": d4,
          X: rawDist?.X ?? inferredFailed,
        },
        completedIds: Array.isArray(parsed.stats?.completedIds)
          ? parsed.stats.completedIds
          : [],
      },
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


function StatsOverview({
  stats,
  highlightBucket,
}: {
  stats: PlayerStats;
  highlightBucket?: "1" | "2" | "3" | "4" | "X" | null;
}) {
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
        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-center">
          <div className="text-xl sm:text-2xl font-bold font-mono text-amber-400 flex items-center justify-center gap-1">
            {stats.currentStreak}
          </div>
          <div className="text-[11px] leading-tight text-zinc-400 mt-1">
            Sequência
          </div>
        </div>
        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 text-center">
          <div className="text-xl sm:text-2xl font-bold font-mono text-zinc-100">
            {stats.maxStreak}
          </div>
          <div className="text-[11px] leading-tight text-zinc-400 mt-1">
            Recorde
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-zinc-950/60 border border-zinc-800/80 p-3.5">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
          Distribuição de Tentativas
        </h4>
        <div className="space-y-2">
          {buckets.map((bucket) => {
            const count = stats.distribution[bucket.key];
            const widthPct =
              count === 0 ? 7 : Math.max(12, Math.round((count / maxBucketValue) * 100));
            const isHighlighted = highlightBucket === bucket.key;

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
    </div>
  );
}

export default function FisicaDiaria({ devMode = false }: { devMode?: boolean }) {
  const persisted = usePersistedGameState();
  const countdown = useMidnightCountdown();

  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [activeModal, setActiveModal] = useState<
    "none" | "help" | "stats" | "result"
  >("none");
  const [shakingLetter, setShakingLetter] = useState<OptionLetter | null>(null);
  const [pulsingLetter, setPulsingLetter] = useState<OptionLetter | null>(null);
  const [copied, setCopied] = useState(false);

  const modalTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const animTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const question = DAILY_QUESTIONS[questionIndex] ?? DAILY_QUESTIONS[0];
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
  const handleSelectOption = useCallback(
    (option: QuestionOption) => {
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

      let nextStats = persisted.stats;

      if (
        (solvedNow || failedNow) &&
        !persisted.stats.completedIds.includes(question.id)
      ) {
        if (solvedNow) {
          const bucket = getBucketKey(nextAttempts.length);
          const nextStreak = persisted.stats.currentStreak + 1;
          nextStats = {
            gamesPlayed: persisted.stats.gamesPlayed + 1,
            firstTryWins:
              persisted.stats.firstTryWins + (nextAttempts.length === 1 ? 1 : 0),
            currentStreak: nextStreak,
            maxStreak: Math.max(persisted.stats.maxStreak, nextStreak),
            distribution: {
              ...persisted.stats.distribution,
              [bucket]: persisted.stats.distribution[bucket] + 1,
            },
            completedIds: [...persisted.stats.completedIds, question.id],
          };
        } else {
          nextStats = {
            ...persisted.stats,
            gamesPlayed: persisted.stats.gamesPlayed + 1,
            currentStreak: 0,
            distribution: {
              ...persisted.stats.distribution,
              X: persisted.stats.distribution.X + 1,
            },
            completedIds: [...persisted.stats.completedIds, question.id],
          };
        }
      }

      writeStorageState({
        progressByQuestion: nextProgressByQuestion,
        stats: nextStats,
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
    },
    [attempts, isFinished, persisted, question.id]
  );

  // Atalhos de teclado: A–E para responder, Esc para fechar modais
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "Escape" && activeModal !== "none") {
        setActiveModal("none");
        return;
      }

      if (activeModal !== "none" || isFinished) return;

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
        handleSelectOption(found);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeModal, handleSelectOption, isFinished, question.options]);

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

  // Modo Desenvolvedor: trocar questão
  const handleSwitchQuestion = (idx: number) => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);
    setQuestionIndex(idx);
  };

  // Modo Desenvolvedor: resetar apenas a questão atual
  const handleResetCurrentQuestion = () => {
    clearTimers();
    setShakingLetter(null);
    setPulsingLetter(null);
    setActiveModal("none");
    setCopied(false);

    const nextProgress = { ...persisted.progressByQuestion };
    delete nextProgress[question.id];

    writeStorageState({
      ...persisted,
      progressByQuestion: nextProgress,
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

  const areaStyle = AREA_STYLES[question.area];
  const difficultyStyle = DIFFICULTY_STYLES[question.difficulty];

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b] text-zinc-100 relative overflow-x-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(34,197,94,0.09),transparent)]"
      />
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-[#09090b]/85 backdrop-blur-md">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-1.5 w-24">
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
              <span className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <Atom className="h-4 w-4" />
              </span>
              <h1 className="font-heading font-bold tracking-[0.12em] text-base sm:text-lg text-zinc-50 uppercase">
                FÍSICA DIÁRIA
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

          <div className="flex items-center justify-end gap-2 w-24">
            {persisted.stats.currentStreak > 0 && (
              <div
                title="Sequência atual"
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono font-semibold"
              >
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                {persisted.stats.currentStreak}
              </div>
            )}
            <button
              type="button"
              onClick={() => setActiveModal("stats")}
              aria-label="Estatísticas"
              title="Estatísticas"
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white hover:border-zinc-700 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <BarChart3 className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 sm:py-8 flex flex-col justify-center">
        <article className="rounded-2xl border border-zinc-800/90 bg-zinc-900/65 shadow-2xl shadow-black/50 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${areaStyle.badge}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${areaStyle.dot}`} />
                {question.area}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${difficultyStyle}`}
              >
                {question.difficulty}
              </span>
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

          <div className="mb-6">
            <p className="text-[1.03rem] sm:text-[1.125rem] leading-[1.68] text-zinc-100 font-normal">
              <MathText text={question.statement} />
            </p>
          </div>
          <div className="space-y-2.5" role="radiogroup" aria-label="Alternativas">
            {question.options.map((option) => {
              const isTried = attempts.includes(option.letter);
              const isWrongSelected = isTried && !option.isCorrect;
              const isCorrectSelected = isTried && option.isCorrect;
              const isRevealedCorrect = isFailed && option.isCorrect;
              const isCorrectVisible = isCorrectSelected || isRevealedCorrect;
              const isLockedUntouched = isFinished && !isTried && !isRevealedCorrect;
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
                badgeClass =
                  "bg-zinc-900/60 border-zinc-800 text-zinc-600";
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
                    <span
                      className={`flex-1 text-sm sm:text-[0.95rem] leading-relaxed ${isWrongSelected ? "line-through decoration-[#ef4444]/55 text-zinc-400" : ""
                        }`}
                    >
                      <MathText text={option.text} />
                    </span>
                  </button>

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

          {!isFinished ? (
            <div className="mt-5 pt-4 border-t border-zinc-800/70 flex items-center justify-between text-xs text-zinc-500">
              <span>
                {attemptCount === 0
                  ? `Você tem ${MAX_ATTEMPTS} tentativas — acertar de 1ª garante pontuação máxima.`
                  : `Restam ${MAX_ATTEMPTS - attemptCount} ${MAX_ATTEMPTS - attemptCount === 1 ? "tentativa" : "tentativas"}. Use a dica acima para eliminar hipóteses.`}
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

              <button
                type="button"
                onClick={() => setActiveModal("result")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-emerald-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
                Ver Resolução e Compartilhar
              </button>
            </div>
          )}
        </article>
      </main>

      {devMode && (
        <footer className="border-t border-zinc-900 bg-zinc-950/90 mt-auto">
          <div className="max-w-2xl mx-auto px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-amber-400/90">
                <Wrench className="h-3.5 w-3.5 text-amber-400/80" />
                Modo Dev:
              </span>
              <div className="flex items-center gap-1">
                {DAILY_QUESTIONS.map((q, idx) => {
                  const isCurrent = idx === questionIndex;
                  const qProgress = persisted.progressByQuestion[q.id];
                  const qSolved = qProgress?.solved;
                  const qFailed =
                    !qSolved && (qProgress?.attempts.length ?? 0) >= MAX_ATTEMPTS;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => handleSwitchQuestion(idx)}
                      title={`${q.edition} — ${q.area} (${q.difficulty})`}
                      className={`relative px-2.5 py-1 rounded-md font-mono text-[11px] border transition-colors cursor-pointer ${isCurrent
                        ? "bg-zinc-800 border-zinc-600 text-zinc-100 font-semibold"
                        : "bg-zinc-900/70 border-zinc-800/80 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
                        }`}
                    >
                      {q.edition}
                      {qSolved && (
                        <span
                          aria-label="Concluída"
                          className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#22c55e] ring-2 ring-zinc-950"
                        />
                      )}
                      {qFailed && (
                        <span
                          aria-label="Esgotada"
                          className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[#ef4444] ring-2 ring-zinc-950"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-center">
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

      {activeModal === "result" && isFinished && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setActiveModal("none")}
          role="dialog"
          aria-modal="true"
          aria-labelledby="result-modal-title"
        >
          <div
            className="animate-fd-modal-in w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-[#121215] shadow-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header do Modal */}
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-zinc-400">
                    FÍSICA DIÁRIA {question.edition}
                  </span>
                  <span className="text-zinc-700">•</span>
                  <span className="text-xs font-medium text-zinc-400">
                    {question.area}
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
                <MathText text={question.keyFormula} />
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-200">
                <MathText text={question.fullExplanation} />
              </p>
            </div>

            <div className="mb-5">
              <StatsOverview
                stats={persisted.stats}
                highlightBucket={
                  isSolved ? getBucketKey(attemptCount) : isFailed ? "X" : null
                }
              />
            </div>

            <div className="pt-4 border-t border-zinc-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-zinc-950/70 border border-zinc-800/80">
                <Clock className="h-4 w-4 text-zinc-400 shrink-0" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Próxima questão em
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

            {/* Prévia discreta do texto copiado */}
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

      {activeModal === "help" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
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
                Todo dia, uma nova questão conceitual de Física com{" "}
                <strong className="text-zinc-100">5 alternativas (A–E)</strong>{" "}
                e até <strong className="text-zinc-100">{MAX_ATTEMPTS} tentativas</strong>.
                Leia com atenção e tente acertar na menor quantidade de chances.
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
                    Fica bloqueada e revela uma pista educativa explicando o erro
                    conceitual para ajudar na próxima escolha.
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
                    Conclui o desafio do dia, desbloqueia a resolução comentada
                    completa e libera o resultado para compartilhar sem spoilers.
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
                    Gênio da Física • 100 pts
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
                Dica: no computador, você também pode pressionar as teclas{" "}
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
      {activeModal === "stats" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setActiveModal("none")}
          role="dialog"
          aria-modal="true"
          aria-labelledby="stats-modal-title"
        >
          <div
            className="animate-fd-modal-in w-full max-w-md rounded-2xl border border-zinc-800 bg-[#121215] shadow-2xl p-5 sm:p-6"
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
              stats={persisted.stats}
              highlightBucket={
                isSolved ? getBucketKey(attemptCount) : isFailed ? "X" : null
              }
            />

            <div className="mt-5 pt-4 border-t border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Clock className="h-4 w-4 text-zinc-500" />
                <span>Próxima questão:</span>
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
    </div>
  );
}

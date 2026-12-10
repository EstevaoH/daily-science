import { NextRequest } from "next/server";
import {
  DailyQuestion,
  EnemArea,
  OptionLetter,
  QuestionOption,
} from "@/app/types/question";
import { DAILY_QUESTIONS, ENEM_AREAS } from "@/app/utils/questions";

const ENEM_API_BASE = "https://api.enem.dev/v1";
const AVAILABLE_YEARS = [2023, 2022, 2021, 2020, 2019, 2018, 2017] as const;

type ApiDiscipline =
  | "ciencias-natureza"
  | "matematica"
  | "ciencias-humanas"
  | "linguagens";

interface EnemApiAlternative {
  letter?: string;
  text?: string | null;
  file?: string | null;
  isCorrect?: boolean;
}

interface EnemApiQuestion {
  title?: string;
  index?: number;
  discipline?: string;
  language?: string | null;
  year?: number;
  context?: string | null;
  files?: string[];
  correctAlternative?: string;
  alternativesIntroduction?: string | null;
  alternatives?: EnemApiAlternative[];
}

interface EnemApiListResponse {
  metadata?: {
    limit?: number;
    offset?: number;
    total?: number;
    hasMore?: boolean;
  };
  questions?: EnemApiQuestion[];
}

const AREA_API_CONFIG: Record<
  EnemArea,
  {
    apiDiscipline: ApiDiscipline;
    label: string;
    minOffset: number;
    maxOffset: number;
    fallbackOffset: number;
  }
> = {
  linguagens: {
    apiDiscipline: "linguagens",
    label: "Linguagens e Códigos",
    minOffset: 10,
    maxOffset: 38,
    fallbackOffset: 10,
  },
  humanas: {
    apiDiscipline: "ciencias-humanas",
    label: "Ciências Humanas",
    minOffset: 52,
    maxOffset: 82,
    fallbackOffset: 46,
  },
  natureza: {
    apiDiscipline: "ciencias-natureza",
    label: "Ciências da Natureza",
    minOffset: 97,
    maxOffset: 127,
    fallbackOffset: 91,
  },
  matematica: {
    apiDiscipline: "matematica",
    label: "Matemática",
    minOffset: 142,
    maxOffset: 172,
    fallbackOffset: 136,
  },
};

// Cache em memória no servidor para evitar excesso de requisições à api.enem.dev
const editionCache = new Map<
  string,
  {
    expiresAt: number;
    payload: {
      questions: Record<EnemArea, DailyQuestion>;
      source: "api" | "mixed" | "fallback";
    };
  }
>();

const CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 horas

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function extractImagesAndCleanText(
  rawContext: string | null | undefined,
  files: string[] | undefined
): { text: string; images: string[] } {
  const imageSet = new Set<string>();
  const markdownImgRegex = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g;

  let cleaned = (rawContext ?? "").replace(/\r\n/g, "\n");
  cleaned = cleaned.replace(markdownImgRegex, (_match, url: string) => {
    if (url) imageSet.add(url.trim());
    return "";
  });

  if (Array.isArray(files)) {
    for (const fileUrl of files) {
      if (typeof fileUrl === "string" && fileUrl.startsWith("http")) {
        imageSet.add(fileUrl.trim());
      }
    }
  }

  cleaned = cleaned.replace(/\n{3,}/g, "\n\n").trim();

  return {
    text: cleaned,
    images: Array.from(imageSet),
  };
}

function isValidApiQuestion(
  q: EnemApiQuestion,
  targetDiscipline: ApiDiscipline
): boolean {
  if (q.discipline !== targetDiscipline) return false;
  if (!Array.isArray(q.alternatives) || q.alternatives.length !== 5) return false;

  const letters: OptionLetter[] = ["A", "B", "C", "D", "E"];
  const hasAllLetters = letters.every((l) =>
    q.alternatives?.some(
      (alt) => alt.letter?.toUpperCase() === l && (Boolean(alt.text?.trim()) || Boolean(alt.file))
    )
  );
  if (!hasAllLetters) return false;

  const correct = q.correctAlternative?.toUpperCase() as OptionLetter | undefined;
  if (!correct || !letters.includes(correct)) return false;

  const hasPrompt = Boolean(
    q.context?.trim() ||
      q.alternativesIntroduction?.trim() ||
      (Array.isArray(q.files) && q.files.length > 0)
  );
  if (!hasPrompt) return false;

  return true;
}

function mapApiQuestionToDaily(
  raw: EnemApiQuestion,
  enemArea: EnemArea,
  editionLabel: string,
  dateKey: string
): DailyQuestion {
  const year = raw.year ?? 2023;
  const index = raw.index ?? 1;
  const correctLetter = (raw.correctAlternative?.toUpperCase() ?? "A") as OptionLetter;
  const { text: cleanContext, images } = extractImagesAndCleanText(
    raw.context,
    raw.files
  );
  const command = raw.alternativesIntroduction?.trim() || undefined;
  const statement =
    cleanContext ||
    command ||
    `Analise a imagem abaixo referente à questão ${index} do ENEM ${year}.`;

  const letters: OptionLetter[] = ["A", "B", "C", "D", "E"];
  const options = letters.map((letter): QuestionOption => {
    const found = raw.alternatives?.find(
      (alt) => alt.letter?.toUpperCase() === letter
    );
    const isCorrect =
      typeof found?.isCorrect === "boolean"
        ? found.isCorrect
        : letter === correctLetter;
    const altText = found?.text?.trim() ?? "";

    return {
      letter,
      text: altText || (found?.file ? `Alternativa ${letter} (imagem)` : `Alternativa ${letter}`),
      image: found?.file ?? null,
      isCorrect,
      feedback: isCorrect
        ? `Gabarito oficial do ENEM ${year} (Questão ${index}) — alternativa ${letter}.`
        : `Alternativa ${letter} não corresponde ao gabarito oficial do ENEM ${year}. Releia o comando e elimine as demais hipóteses.`,
    };
  }) as DailyQuestion["options"];

  const correctOpt = options.find((o) => o.isCorrect);
  const languageTag =
    raw.language === "ingles"
      ? " • Inglês"
      : raw.language === "espanhol"
        ? " • Espanhol"
        : "";

  return {
    id: `enem-${year}-q${index}-${enemArea}`,
    edition: editionLabel,
    date: dateKey,
    enemArea,
    discipline: `ENEM ${year} • Q.${index}${languageTag}`,
    difficulty: "Médio",
    statement,
    command: cleanContext && command ? command : undefined,
    images,
    keyConcept: `Gabarito Oficial: Alternativa ${correctLetter} — ${
      raw.title ?? `Questão ${index} - ENEM ${year}`
    }`,
    options,
    fullExplanation: correctOpt?.text
      ? `De acordo com o gabarito oficial do INEP para a Questão ${index} do ENEM ${year} (${AREA_API_CONFIG[enemArea].label}), a resposta correta é a alternativa ${correctLetter}: "${correctOpt.text}".`
      : `De acordo com o gabarito oficial do INEP para a Questão ${index} do ENEM ${year} (${AREA_API_CONFIG[enemArea].label}), a resposta correta é a alternativa ${correctLetter}.`,
    source: {
      year,
      index,
      title: raw.title ?? `Questão ${index} - ENEM ${year}`,
      isFromApi: true,
    },
  };
}

async function fetchQuestionsPage(
  year: number,
  offset: number,
  limit: number
): Promise<EnemApiQuestion[]> {
  const url = `${ENEM_API_BASE}/exams/${year}/questions?limit=${limit}&offset=${offset}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`ENEM API HTTP ${response.status}`);
    }
    const data = (await response.json()) as EnemApiListResponse;
    return Array.isArray(data.questions) ? data.questions : [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchQuestionForArea(
  area: EnemArea,
  year: number,
  seedHash: number,
  editionLabel: string,
  dateKey: string
): Promise<DailyQuestion | null> {
  const cfg = AREA_API_CONFIG[area];
  const span = Math.max(1, cfg.maxOffset - cfg.minOffset);
  const offset = cfg.minOffset + (seedHash % span);

  // 1ª tentativa: página pequena (limit=10) no offset sorteado deterministicamente
  const firstBatch = await fetchQuestionsPage(year, offset, 10);
  const validFirst = firstBatch.filter((q) =>
    isValidApiQuestion(q, cfg.apiDiscipline)
  );

  if (validFirst.length > 0) {
    const picked = validFirst[seedHash % validFirst.length];
    return mapApiQuestionToDaily(picked, area, editionLabel, dateKey);
  }

  // 2ª tentativa (fallback de faixa): busca janela mais ampla (limit=30)
  const widerBatch = await fetchQuestionsPage(year, cfg.fallbackOffset, 30);
  const validWider = widerBatch.filter((q) =>
    isValidApiQuestion(q, cfg.apiDiscipline)
  );

  if (validWider.length > 0) {
    const picked = validWider[seedHash % validWider.length];
    return mapApiQuestionToDaily(picked, area, editionLabel, dateKey);
  }

  return null;
}

function getFallbackQuestion(
  area: EnemArea,
  editionLabel: string,
  dateKey: string
): DailyQuestion {
  const exact =
    DAILY_QUESTIONS.find(
      (q) => q.enemArea === area && q.edition === editionLabel
    ) ??
    DAILY_QUESTIONS.find((q) => q.enemArea === area) ??
    DAILY_QUESTIONS[0];

  return {
    ...exact,
    edition: editionLabel,
    date: dateKey,
    source: {
      year: 2026,
      index: 0,
      title: "Questão autoral (modo offline)",
      isFromApi: false,
    },
  };
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const dateParam = params.get("date") ?? new Date().toISOString().slice(0, 10);
  const editionParam = params.get("edition") ?? "#01";
  const seedParam = params.get("seed") ?? "daily";
  const yearParam = params.get("year");

  const parsedYear = yearParam ? Number(yearParam) : null;
  const forcedYear =
    parsedYear &&
    AVAILABLE_YEARS.includes(parsedYear as (typeof AVAILABLE_YEARS)[number])
      ? parsedYear
      : null;

  const cacheKey = `${dateParam}|${editionParam}|${seedParam}|${forcedYear ?? "auto"}`;
  const cached = editionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return Response.json(cached.payload, {
      headers: { "Cache-Control": "public, max-age=300" },
    });
  }

  const results = {} as Record<EnemArea, DailyQuestion>;
  let apiSuccessCount = 0;

  // Busca as 4 áreas em paralelo com fallback individual seguro
  await Promise.all(
    ENEM_AREAS.map(async (areaObj) => {
      const area = areaObj.id;
      const seedHash = hashString(`${dateParam}:${editionParam}:${seedParam}:${area}`);
      const chosenYear =
        forcedYear ?? AVAILABLE_YEARS[seedHash % AVAILABLE_YEARS.length];

      try {
        const fetched = await fetchQuestionForArea(
          area,
          chosenYear,
          seedHash,
          editionParam,
          dateParam
        );
        if (fetched) {
          results[area] = fetched;
          apiSuccessCount += 1;
          return;
        }
      } catch {
        // Fallback gracioso para o banco local caso a API esteja indisponível ou com rate limit
      }

      results[area] = getFallbackQuestion(area, editionParam, dateParam);
    })
  );

  const source: "api" | "mixed" | "fallback" =
    apiSuccessCount === 4
      ? "api"
      : apiSuccessCount > 0
        ? "mixed"
        : "fallback";

  const payload = { questions: results, source };

  // Só faz cache longo quando veio da API (se caiu no fallback offline, tenta novamente rápido)
  if (apiSuccessCount > 0) {
    editionCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      payload,
    });
  }

  return Response.json(payload, {
    headers: {
      "Cache-Control": apiSuccessCount > 0 ? "public, max-age=300" : "no-store",
    },
  });
}

import { NextRequest } from "next/server";
import {
  CompetencyEvaluation,
  CompetencyNumber,
  EssayEvaluation,
  InterventionElements,
} from "@/app/types/essay";

const COMPETENCY_NAMES: Record<CompetencyNumber, string> = {
  1: "Domínio da escrita formal da língua portuguesa",
  2: "Compreensão do tema e repertório sociocultural",
  3: "Organização e defesa do ponto de vista (argumentação)",
  4: "Coesão textual e mecanismos linguísticos",
  5: "Proposta de intervenção e direitos humanos",
};

const VALID_ENEM_SCORES = [0, 40, 80, 120, 160, 200] as const;

function snapToEnemScore(raw: unknown): number {
  const num = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(num)) return 0;
  const clamped = Math.max(0, Math.min(200, num));
  let closest: number = VALID_ENEM_SCORES[0];
  let minDiff = Math.abs(clamped - closest);
  for (const candidate of VALID_ENEM_SCORES) {
    const diff = Math.abs(clamped - candidate);
    if (diff < minDiff) {
      minDiff = diff;
      closest = candidate;
    }
  }
  return closest;
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  // Remove cercas markdown ```json ... ```
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    // Fallback: extrai do primeiro '{' ao último '}'
    const firstBrace = candidate.indexOf("{");
    const lastBrace = candidate.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("A resposta da IA não retornou um JSON válido.");
  }
}

interface RawAiEvaluation {
  competencies?: Array<{
    number?: number;
    score?: number;
    feedback?: string;
  }>;
  summary?: string;
  strengths?: string[];
  improvements?: string[];
  interventionElements?: Partial<InterventionElements>;
  zeroReason?: string | null;
}

function normalizeEvaluation(
  parsed: RawAiEvaluation,
  modelUsed: string
): EssayEvaluation {
  const zeroReason =
    typeof parsed.zeroReason === "string" && parsed.zeroReason.trim().length > 0
      ? parsed.zeroReason.trim()
      : null;

  const numbers: CompetencyNumber[] = [1, 2, 3, 4, 5];
  const competencies = numbers.map((num): CompetencyEvaluation => {
    const found = Array.isArray(parsed.competencies)
      ? parsed.competencies.find((c) => Number(c?.number) === num)
      : undefined;

    const score = zeroReason ? 0 : snapToEnemScore(found?.score ?? 80);
    const feedback =
      typeof found?.feedback === "string" && found.feedback.trim().length > 0
        ? found.feedback.trim()
        : "Avaliação registrada de acordo com os critérios oficiais do INEP.";

    return {
      number: num,
      name: COMPETENCY_NAMES[num],
      score,
      feedback,
    };
  }) as EssayEvaluation["competencies"];

  const totalScore = zeroReason
    ? 0
    : competencies.reduce((sum, item) => sum + item.score, 0);

  const rawInt = parsed.interventionElements ?? {};
  const interventionElements: InterventionElements = {
    agente: Boolean(rawInt.agente),
    acao: Boolean(rawInt.acao),
    meio: Boolean(rawInt.meio),
    finalidade: Boolean(rawInt.finalidade),
    detalhamento: Boolean(rawInt.detalhamento),
  };

  const strengths = Array.isArray(parsed.strengths)
    ? parsed.strengths
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .slice(0, 4)
    : [];

  const improvements = Array.isArray(parsed.improvements)
    ? parsed.improvements
        .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
        .slice(0, 5)
    : [];

  const summary =
    typeof parsed.summary === "string" && parsed.summary.trim().length > 0
      ? parsed.summary.trim()
      : "Sua redação foi analisada segundo a Matriz de Referência do ENEM nas 5 competências oficiais.";

  return {
    totalScore,
    competencies,
    summary,
    strengths,
    improvements,
    interventionElements,
    zeroReason,
    evaluatedAt: new Date().toISOString(),
    modelUsed,
  };
}

function resolveAiConfig(): {
  url: string;
  model: string;
  apiKey: string | null;
} {
  const customUrl = process.env.FREEAI_API_URL?.trim();
  const apiKey = process.env.FREEAI_API_KEY?.trim() || null;
  const customModel = process.env.FREEAI_MODEL?.trim();

  if (customUrl) {
    return {
      url: customUrl,
      model: customModel || (apiKey ? "qwen7b" : "free-ai"),
      apiKey,
    };
  }

  // Se houver API key configurada para free.ai / freeai.com, usa api.free.ai;
  // caso contrário, usa o endpoint gratuito sem chave (api.apiaifree.com).
  if (apiKey) {
    return {
      url: "https://api.free.ai/v1/chat/completions",
      model: customModel || "qwen7b",
      apiKey,
    };
  }

  return {
    url: "https://api.apiaifree.com/v1/chat/completions",
    model: customModel || "free-ai",
    apiKey: null,
  };
}

const SYSTEM_PROMPT = `Você é um corretor oficial especialista em Redação do ENEM (INEP).
Avalie rigorosa e pedagogicamente o texto dissertativo-argumentativo enviado pelo estudante seguindo exatamente a Matriz de Referência oficial do ENEM:

- Competência 1 (0, 40, 80, 120, 160 ou 200): Domínio da modalidade escrita formal da língua portuguesa (gramática, ortografia, acentuação, pontuação, concordância, regência, crase e escolha vocabular).
- Competência 2 (0, 40, 80, 120, 160 ou 200): Compreensão da proposta de redação, atendimento integral ao tema, estrutura dissertativo-argumentativa (introdução, desenvolvimento e conclusão) e uso produtivo de repertório sociocultural legitimado.
- Competência 3 (0, 40, 80, 120, 160 ou 200): Seleção, relação, organização e interpretação de informações, fatos, opiniões e argumentos em defesa de um ponto de vista (projeto de texto consistente).
- Competência 4 (0, 40, 80, 120, 160 ou 200): Conhecimento dos mecanismos linguísticos de coesão (operadores argumentativos interparágrafos e intraparágrafos, referenciação, ausência de repetições excessivas).
- Competência 5 (0, 40, 80, 120, 160 ou 200): Proposta de intervenção para o problema abordado, respeitando os direitos humanos. Avalie explicitamente os 5 elementos válidos (40 pts cada): Agente, Ação, Meio/Modo, Finalidade/Efeito e Detalhamento.

Regras de nota zero:
- Só defina "zeroReason" (texto curto explicando o motivo) se houver fuga total ao tema, texto não dissertativo-argumentativo, cópia integral ou texto extremamente insuficiente (menos de 7 linhas / menos de ~50 palavras). Caso contrário, use "zeroReason": null.

RETORNE APENAS UM OBJETO JSON VÁLIDO (sem texto fora do JSON) seguindo exatamente este formato:
{
  "zeroReason": null,
  "summary": "Resumo claro e construtivo de 2 a 3 frases sobre o desempenho geral da redação.",
  "competencies": [
    { "number": 1, "score": 160, "feedback": "Análise objetiva com exemplos do texto." },
    { "number": 2, "score": 160, "feedback": "Análise objetiva sobre tema, estrutura e repertório." },
    { "number": 3, "score": 160, "feedback": "Análise objetiva sobre o projeto de texto e argumentação." },
    { "number": 4, "score": 160, "feedback": "Análise objetiva sobre coesão e conectivos." },
    { "number": 5, "score": 160, "feedback": "Análise objetiva indicando quais dos 5 elementos da intervenção apareceram ou faltaram." }
  ],
  "interventionElements": {
    "agente": true,
    "acao": true,
    "meio": true,
    "finalidade": true,
    "detalhamento": false
  },
  "strengths": ["Ponto forte 1", "Ponto forte 2"],
  "improvements": ["Sugestão prática 1", "Sugestão prática 2", "Sugestão prática 3"]
}`;

export async function POST(request: NextRequest) {
  let body: { theme?: string; title?: string; text?: string };
  try {
    body = (await request.json()) as {
      theme?: string;
      title?: string;
      text?: string;
    };
  } catch {
    return Response.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  const theme = body.theme?.trim();
  const title = body.title?.trim() ?? "";
  const text = body.text?.trim() ?? "";

  if (!theme) {
    return Response.json(
      { error: "Informe o tema da redação antes de enviar." },
      { status: 400 }
    );
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount < 35) {
    return Response.json(
      {
        error:
          "Escreva pelo menos 35 palavras (cerca de 7 linhas) para que a IA possa avaliar sua redação nos critérios do ENEM.",
      },
      { status: 400 }
    );
  }

  if (text.length > 8000) {
    return Response.json(
      {
        error:
          "Texto muito longo para o limite de 30 linhas do ENEM (máximo de 8.000 caracteres).",
      },
      { status: 400 }
    );
  }

  const { url, model, apiKey } = resolveAiConfig();

  const userPrompt = [
    `TEMA DA PROPOSTA: ${theme}`,
    title ? `TÍTULO DO ESTUDANTE: ${title}` : "TÍTULO DO ESTUDANTE: (sem título — opcional no ENEM)",
    `CONTAGEM APROXIMADA: ${wordCount} palavras`,
    "",
    "TEXTO DA REDAÇÃO:",
    text,
  ].join("\n");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 2048,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      const statusHint =
        response.status === 401 || response.status === 403
          ? "Verifique se a variável FREEAI_API_KEY está configurada corretamente em .env.local."
          : response.status === 429
            ? "Limite temporário de requisições da API atingido. Aguarde alguns segundos e tente novamente."
            : `A API de IA retornou status ${response.status}.`;
      return Response.json(
        {
          error: statusHint,
          details: errorText.slice(0, 240),
        },
        { status: 502 }
      );
    }

    const data = (await response.json()) as {
      model?: string;
      choices?: Array<{
        message?: { content?: string | null };
      }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (!content || typeof content !== "string") {
      return Response.json(
        { error: "A API de IA retornou uma resposta vazia. Tente novamente." },
        { status: 502 }
      );
    }

    const parsed = extractJsonObject(content) as RawAiEvaluation;
    const evaluation = normalizeEvaluation(parsed, data.model ?? model);

    return Response.json({ evaluation });
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return Response.json(
        {
          error:
            "A correção demorou mais que o esperado (tempo limite excedido). Tente enviar novamente.",
        },
        { status: 504 }
      );
    }
    return Response.json(
      {
        error:
          "Não foi possível conectar à API de correção de IA no momento. Verifique sua conexão ou as variáveis FREEAI_API_URL / FREEAI_API_KEY.",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timeout);
  }
}

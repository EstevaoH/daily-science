import { inflateSync } from "node:zlib";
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
const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

// ============================================================================
// UTILITÁRIOS DE EXTRAÇÃO DE PDF (TEXTO SELECIONÁVEL E JPEGs EMBUTIDOS)
// ============================================================================

function decodePdfLiteralString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "\\" && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === "n") {
        out += "\n";
        i++;
      } else if (next === "r") {
        out += "\r";
        i++;
      } else if (next === "t") {
        out += "\t";
        i++;
      } else if (next === "b") {
        out += "\b";
        i++;
      } else if (next === "f") {
        out += "\f";
        i++;
      } else if (next === "(" || next === ")" || next === "\\") {
        out += next;
        i++;
      } else if (next === "\n" || next === "\r") {
        i++;
        if (next === "\r" && raw[i + 1] === "\n") i++;
      } else if (/[0-7]/.test(next)) {
        const octMatch = raw.slice(i + 1, i + 4).match(/^[0-7]{1,3}/);
        if (octMatch) {
          out += String.fromCharCode(parseInt(octMatch[0], 8));
          i += octMatch[0].length;
        }
      } else {
        out += next;
        i++;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function decodePdfHexString(hex: string): string {
  const clean = hex.replace(/\s+/g, "");
  if (clean.length < 2) return "";
  const padded = clean.length % 2 === 1 ? `${clean}0` : clean;
  const bytes: number[] = [];
  for (let i = 0; i < padded.length; i += 2) {
    bytes.push(parseInt(padded.slice(i, i + 2), 16));
  }
  // UTF-16BE BOM (FE FF)
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    let out = "";
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      out += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return out;
  }
  // Latin-1 / WinAnsi
  return Buffer.from(bytes).toString("latin1");
}

function extractTextOperators(contentStream: string): string {
  const chunks: string[] = [];
  const btRegex = /BT([\s\S]*?)ET/g;
  let btMatch: RegExpExecArray | null;

  while ((btMatch = btRegex.exec(contentStream)) !== null) {
    const block = btMatch[1];
    const lineParts: string[] = [];

    // Captura operadores Tj, TJ, ' e "
    const tokenRegex =
      /\[([\s\S]*?)\]\s*TJ|\(((?:\\.|[^\\)])*)\)\s*(?:Tj|'|"|\s*T\*)|<([0-9A-Fa-f\s]+)>\s*Tj/g;
    let tok: RegExpExecArray | null;

    while ((tok = tokenRegex.exec(block)) !== null) {
      if (tok[1] !== undefined) {
        // Array TJ: combina literais () e hex <>
        const arrayContent = tok[1];
        const innerRegex = /\(((?:\\.|[^\\)])*)\)|<([0-9A-Fa-f\s]+)>|(-?\d+(?:\.\d+)?)/g;
        let inner: RegExpExecArray | null;
        let joined = "";
        while ((inner = innerRegex.exec(arrayContent)) !== null) {
          if (inner[1] !== undefined) {
            joined += decodePdfLiteralString(inner[1]);
          } else if (inner[2] !== undefined) {
            joined += decodePdfHexString(inner[2]);
          } else if (inner[3] !== undefined) {
            const kerning = Number(inner[3]);
            if (kerning <= -140) joined += " ";
          }
        }
        if (joined) lineParts.push(joined);
      } else if (tok[2] !== undefined) {
        lineParts.push(decodePdfLiteralString(tok[2]));
      } else if (tok[3] !== undefined) {
        lineParts.push(decodePdfHexString(tok[3]));
      }
    }

    if (lineParts.length > 0) {
      chunks.push(lineParts.join(""));
    }
  }

  return chunks.join("\n");
}

function extractTextFromPdfBuffer(buffer: Buffer): string {
  const latin1 = buffer.toString("latin1");
  const collected: string[] = [];

  // Percorre todos os objetos `stream ... endstream`
  const streamKeyword = "stream";
  const endStreamKeyword = "endstream";
  let cursor = 0;

  while (cursor < latin1.length) {
    const streamIdx = latin1.indexOf(streamKeyword, cursor);
    if (streamIdx === -1) break;

    const endIdx = latin1.indexOf(endStreamKeyword, streamIdx + streamKeyword.length);
    if (endIdx === -1) break;

    // Olha o dicionário imediatamente anterior ao stream para checar FlateDecode
    const dictSlice = latin1.slice(Math.max(0, streamIdx - 320), streamIdx);
    const isFlate = /\/Filter\s*(?:\[[^\]]*)?\/FlateDecode/.test(dictSlice);
    const isImage = /\/Subtype\s*\/Image/.test(dictSlice);

    if (!isImage) {
      let dataStart = streamIdx + streamKeyword.length;
      if (latin1[dataStart] === "\r" && latin1[dataStart + 1] === "\n") {
        dataStart += 2;
      } else if (latin1[dataStart] === "\n" || latin1[dataStart] === "\r") {
        dataStart += 1;
      }

      const rawSlice = buffer.subarray(dataStart, endIdx);
      let decodedStream = "";

      if (isFlate) {
        try {
          decodedStream = inflateSync(rawSlice).toString("latin1");
        } catch {
          // Alguns PDFs têm bytes extras ao final do stream; tenta trim
          try {
            const trimmed = Buffer.from(
              rawSlice.toString("latin1").trimEnd(),
              "latin1"
            );
            decodedStream = inflateSync(trimmed).toString("latin1");
          } catch {
            decodedStream = "";
          }
        }
      } else {
        decodedStream = rawSlice.toString("latin1");
      }

      if (decodedStream.includes("BT") && decodedStream.includes("ET")) {
        const extracted = extractTextOperators(decodedStream);
        if (extracted.trim()) {
          collected.push(extracted);
        }
      }
    }

    cursor = endIdx + endStreamKeyword.length;
  }

  return collected
    .join("\n\n")
    .replace(/\u0000/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Em PDFs escaneados pelo celular/scanner, as páginas geralmente ficam embutidas
 * como streams JPEG (SOI FF D8 FF ... EOI FF D9). Extrai até 2 páginas JPEG.
 */
function extractEmbeddedJpegsFromPdf(buffer: Buffer, maxImages = 2): string[] {
  const images: string[] = [];
  let offset = 0;

  while (offset < buffer.length - 4 && images.length < maxImages) {
    // Procura assinatura JPEG SOI (FF D8 FF)
    const start = buffer.indexOf(Buffer.from([0xff, 0xd8, 0xff]), offset);
    if (start === -1) break;

    // Procura EOI (FF D9) correspondente
    const end = buffer.indexOf(Buffer.from([0xff, 0xd9]), start + 3);
    if (end === -1) break;

    const jpegBytes = buffer.subarray(start, end + 2);
    // Ignora miniaturas minúsculas (< 5 KB)
    if (jpegBytes.length >= 5000 && jpegBytes.length <= 4 * 1024 * 1024) {
      images.push(`data:image/jpeg;base64,${jpegBytes.toString("base64")}`);
    }

    offset = end + 2;
  }

  return images;
}

// ============================================================================
// NORMALIZAÇÃO DA AVALIAÇÃO ENEM
// ============================================================================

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
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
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
  transcribedText?: string | null;
}

function normalizeEvaluation(
  parsed: RawAiEvaluation,
  modelUsed: string,
  fallbackTranscribedText?: string | null,
  sourceFileName?: string | null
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

  const transcribedText =
    typeof parsed.transcribedText === "string" &&
    parsed.transcribedText.trim().length > 0
      ? parsed.transcribedText.trim()
      : fallbackTranscribedText ?? null;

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
    transcribedText,
    sourceFileName: sourceFileName ?? null,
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

Se o estudante enviar uma IMAGEM da redação (manuscrita ou digitalizada):
- Primeiro leia e transcreva fielmente todo o texto da redação da imagem no campo "transcribedText".
- Depois avalie o texto transcrito rigorosamente nas 5 competências acima.

Regras de nota zero:
- Só defina "zeroReason" (texto curto explicando o motivo) se houver fuga total ao tema, texto não dissertativo-argumentativo, cópia integral ou texto extremamente insuficiente (menos de 7 linhas / menos de ~50 palavras). Caso contrário, use "zeroReason": null.

RETORNE APENAS UM OBJETO JSON VÁLIDO (sem texto fora do JSON) seguindo exatamente este formato:
{
  "zeroReason": null,
  "transcribedText": null,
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

type ChatMessageContent =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    >;

export async function POST(request: NextRequest) {
  let theme = "";
  let title = "";
  let text = "";
  let uploadedFile: File | null = null;

  const contentType = request.headers.get("content-type") ?? "";

  try {
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      theme = String(formData.get("theme") ?? "").trim();
      title = String(formData.get("title") ?? "").trim();
      text = String(formData.get("text") ?? "").trim();
      const rawFile = formData.get("file");
      if (rawFile instanceof File && rawFile.size > 0) {
        uploadedFile = rawFile;
      }
    } else {
      const body = (await request.json()) as {
        theme?: string;
        title?: string;
        text?: string;
      };
      theme = body.theme?.trim() ?? "";
      title = body.title?.trim() ?? "";
      text = body.text?.trim() ?? "";
    }
  } catch {
    return Response.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  if (!theme) {
    return Response.json(
      { error: "Informe o tema da redação antes de enviar." },
      { status: 400 }
    );
  }

  let imageDataUrls: string[] = [];
  let extractedTextFromFile: string | null = null;
  let sourceFileName: string | null = null;

  if (uploadedFile) {
    sourceFileName = uploadedFile.name;

    if (uploadedFile.size > MAX_FILE_SIZE_BYTES) {
      return Response.json(
        { error: "O arquivo anexado ultrapassa o limite máximo de 8 MB." },
        { status: 400 }
      );
    }

    const mime = uploadedFile.type.toLowerCase();
    const isPdf =
      mime === "application/pdf" ||
      uploadedFile.name.toLowerCase().endsWith(".pdf");
    const isImage =
      ALLOWED_IMAGE_TYPES.has(mime) ||
      /\.(png|jpe?g|webp)$/i.test(uploadedFile.name);

    if (!isPdf && !isImage) {
      return Response.json(
        {
          error:
            "Formato não suportado. Envie um arquivo PDF ou imagem (PNG, JPG ou WEBP).",
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await uploadedFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (isImage) {
      const resolvedMime = ALLOWED_IMAGE_TYPES.has(mime)
        ? mime
        : uploadedFile.name.toLowerCase().endsWith(".png")
          ? "image/png"
          : uploadedFile.name.toLowerCase().endsWith(".webp")
            ? "image/webp"
            : "image/jpeg";
      imageDataUrls = [
        `data:${resolvedMime};base64,${buffer.toString("base64")}`,
      ];
    } else {
      // PDF: 1) tenta extrair texto selecionável; 2) fallback para JPEGs embutidos (PDF escaneado)
      const pdfText = extractTextFromPdfBuffer(buffer);
      const pdfWords = pdfText.split(/\s+/).filter(Boolean).length;

      if (pdfWords >= 35) {
        extractedTextFromFile = pdfText.slice(0, 8000);
      } else {
        const embeddedJpegs = extractEmbeddedJpegsFromPdf(buffer, 2);
        if (embeddedJpegs.length > 0) {
          imageDataUrls = embeddedJpegs;
        } else {
          return Response.json(
            {
              error:
                "Não foi possível extrair texto selecionável ou imagem legível deste PDF. Envie um PDF com texto selecionável ou anexe uma foto/print (PNG ou JPG) da redação.",
            },
            { status: 422 }
          );
        }
      }
    }
  }

  const finalText = extractedTextFromFile
    ? text
      ? `${text}\n\n${extractedTextFromFile}`
      : extractedTextFromFile
    : text;

  const wordCount = finalText.split(/\s+/).filter(Boolean).length;

  if (imageDataUrls.length === 0) {
    if (wordCount < 35) {
      return Response.json(
        {
          error:
            "Escreva pelo menos 35 palavras (cerca de 7 linhas) ou anexe uma imagem/PDF legível da redação.",
        },
        { status: 400 }
      );
    }

    if (finalText.length > 8000) {
      return Response.json(
        {
          error:
            "Texto muito longo para o limite de 30 linhas do ENEM (máximo de 8.000 caracteres).",
        },
        { status: 400 }
      );
    }
  }

  const { url, model, apiKey } = resolveAiConfig();

  let userContent: ChatMessageContent;

  if (imageDataUrls.length > 0) {
    const promptLines = [
      `TEMA DA PROPOSTA: ${theme}`,
      title
        ? `TÍTULO DO ESTUDANTE: ${title}`
        : "TÍTULO DO ESTUDANTE: (identifique na imagem, se houver — título é opcional no ENEM)",
      "INSTRUÇÃO: Leia cuidadosamente a redação nas imagens anexadas, transcreva integralmente o texto no campo 'transcribedText' e avalie-o rigorosamente nas 5 competências do ENEM.",
    ];
    if (finalText) {
      promptLines.push("", "OBSERVAÇÃO / TEXTO COMPLEMENTAR DO ESTUDANTE:", finalText);
    }

    userContent = [
      { type: "text", text: promptLines.join("\n") },
      ...imageDataUrls.map((dataUrl) => ({
        type: "image_url" as const,
        image_url: { url: dataUrl },
      })),
    ];
  } else {
    userContent = [
      `TEMA DA PROPOSTA: ${theme}`,
      title
        ? `TÍTULO DO ESTUDANTE: ${title}`
        : "TÍTULO DO ESTUDANTE: (sem título — opcional no ENEM)",
      `CONTAGEM APROXIMADA: ${wordCount} palavras`,
      sourceFileName ? `ORIGEM DO TEXTO: Arquivo anexado (${sourceFileName})` : "",
      "",
      "TEXTO DA REDAÇÃO:",
      finalText,
    ]
      .filter((line) => line !== "")
      .join("\n");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: 2600,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userContent },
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
            : imageDataUrls.length > 0 && response.status === 400
              ? "O modelo configurado na API de IA não aceitou o formato de imagem. Tente configurar um modelo multimodal em FREEAI_MODEL ou enviar um PDF com texto selecionável."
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
    const evaluation = normalizeEvaluation(
      parsed,
      data.model ?? model,
      extractedTextFromFile,
      sourceFileName
    );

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

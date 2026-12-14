"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  Paperclip,
  PenLine,
  RotateCcw,
  Send,
  Share2,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Upload,
  X,
  XCircle,
  ZoomIn,
} from "lucide-react";
import {
  EssayEvaluation,
  EssayPrompt,
  SavedEssayState,
} from "@/app/types/essay";
import ImageLightbox, { LightboxImageData } from "@/components/ImageLightbox";

interface RedacaoEnemProps {
  prompt: EssayPrompt;
  savedState: SavedEssayState;
  axes: string[];
  selectedAxis: string;
  isDailyTheme: boolean;
  devMode?: boolean;
  onSelectAxis: (axis: string) => void;
  onRollTheme: () => void;
  onResetToDailyTheme: () => void;
  onUpdateState: (next: SavedEssayState) => void;
  onEvaluated: (evaluation: EssayEvaluation) => void;
}

function getScoreMeta(score: number, zeroReason: string | null) {
  if (zeroReason || score === 0) {
    return {
      label: "Redação Zerada",
      accent: "text-red-400",
      badge: "bg-red-500/15 text-red-300 border-red-500/35",
      bar: "bg-[#ef4444]",
    };
  }
  if (score >= 920) {
    return {
      label: "Excelente — Nível Nota 1000",
      accent: "text-emerald-400",
      badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
      bar: "bg-[#22c55e]",
    };
  }
  if (score >= 800) {
    return {
      label: "Muito bom desempenho",
      accent: "text-teal-400",
      badge: "bg-teal-500/15 text-teal-300 border-teal-500/35",
      bar: "bg-teal-400",
    };
  }
  if (score >= 600) {
    return {
      label: "Bom caminho",
      accent: "text-amber-400",
      badge: "bg-amber-500/15 text-amber-300 border-amber-500/35",
      bar: "bg-amber-400",
    };
  }
  return {
    label: "Em evolução",
    accent: "text-orange-400",
    badge: "bg-orange-500/15 text-orange-300 border-orange-500/35",
    bar: "bg-orange-400",
  };
}

function getCompetencyBarColor(score: number): string {
  if (score >= 160) return "bg-[#22c55e]";
  if (score >= 120) return "bg-amber-400";
  return "bg-[#ef4444]";
}

function getCompetencyScoreColor(score: number): string {
  if (score >= 160) return "text-emerald-400";
  if (score >= 120) return "text-amber-300";
  return "text-red-400";
}

function buildEssayShareText(
  edition: string,
  evaluation: EssayEvaluation
): string {
  const breakdown = evaluation.competencies
    .map((c) => `C${c.number}: ${c.score}`)
    .join(" | ");
  return [
    `ENEM Diário ${edition} (Redação) — ${evaluation.totalScore}/1000 ✍️`,
    breakdown,
  ].join("\n");
}

const INTERVENTION_LABELS: Array<{
  key: keyof EssayEvaluation["interventionElements"];
  label: string;
}> = [
  { key: "agente", label: "Agente" },
  { key: "acao", label: "Ação" },
  { key: "meio", label: "Meio/Modo" },
  { key: "finalidade", label: "Finalidade" },
  { key: "detalhamento", label: "Detalhamento" },
];

const MAX_UPLOAD_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function optimizeImageIfNeeded(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 900 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(
            new File([blob], `${baseName}.jpg`, {
              type: "image/jpeg",
              lastModified: Date.now(),
            })
          );
        },
        "image/jpeg",
        0.86
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export default function RedacaoEnem({
  prompt,
  savedState,
  axes,
  selectedAxis,
  isDailyTheme,
  devMode = false,
  onSelectAxis,
  onRollTheme,
  onResetToDailyTheme,
  onUpdateState,
  onEvaluated,
}: RedacaoEnemProps) {
  const [showMotivating, setShowMotivating] = useState(false);
  const [useCustomTheme, setUseCustomTheme] = useState(
    Boolean(savedState.customTheme?.trim())
  );
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showTranscription, setShowTranscription] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<LightboxImageData | null>(
    null
  );

  const reportRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, [previewUrl]);

  const handleSelectFile = (file: File | null | undefined) => {
    if (!file) return;
    setErrorMessage(null);

    const mime = file.type.toLowerCase();
    const isPdf =
      mime === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isImage =
      mime === "image/jpeg" ||
      mime === "image/png" ||
      mime === "image/webp" ||
      /\.(png|jpe?g|webp)$/i.test(file.name);

    if (!isPdf && !isImage) {
      setErrorMessage(
        "Formato não suportado. Anexe um arquivo PDF ou imagem (PNG, JPG ou WEBP)."
      );
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setErrorMessage(
        "O arquivo selecionado ultrapassa o limite máximo de 8 MB."
      );
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setAttachedFile(file);
    setPreviewUrl(isImage ? URL.createObjectURL(file) : null);
  };

  const handleRemoveFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setAttachedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const activeTheme = useCustomTheme
    ? savedState.customTheme?.trim() || ""
    : prompt.theme;

  const textStats = useMemo(() => {
    const trimmed = savedState.text.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
    const chars = savedState.text.length;
    const paragraphs = trimmed
      ? trimmed
          .split(/\n+/)
          .map((p) => p.trim())
          .filter(Boolean).length
      : 0;
    // Estimativa prática de linhas manuscritas no ENEM (~11 palavras por linha)
    const estimatedLines = words === 0 ? 0 : Math.max(paragraphs, Math.ceil(words / 11));
    return { words, chars, paragraphs, estimatedLines };
  }, [savedState.text]);

  const handleFillSample = () => {
    setUseCustomTheme(false);
    setErrorMessage(null);
    onUpdateState({
      ...savedState,
      title: prompt.sampleEssay.title,
      text: prompt.sampleEssay.content,
      customTheme: "",
    });
  };

  const handleEvaluate = async () => {
    setErrorMessage(null);

    if (!activeTheme) {
      setErrorMessage("Informe o tema da redação antes de enviar para correção.");
      return;
    }
    if (!attachedFile && textStats.words < 35) {
      setErrorMessage(
        "Escreva pelo menos 35 palavras (aprox. 7 linhas) ou anexe um PDF/imagem da sua redação para avaliação nas 5 competências do ENEM."
      );
      return;
    }

    setIsEvaluating(true);
    try {
      let response: Response;

      if (attachedFile) {
        const preparedFile = await optimizeImageIfNeeded(attachedFile);
        const formData = new FormData();
        formData.append("theme", activeTheme);
        formData.append("title", savedState.title);
        formData.append("text", savedState.text);
        formData.append("file", preparedFile);

        response = await fetch("/api/redacao", {
          method: "POST",
          body: formData,
        });
      } else {
        response = await fetch("/api/redacao", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            theme: activeTheme,
            title: savedState.title,
            text: savedState.text,
          }),
        });
      }

      const payload = (await response.json()) as {
        evaluation?: EssayEvaluation;
        error?: string;
      };

      if (!response.ok || !payload.evaluation) {
        setErrorMessage(
          payload.error ||
            "Não foi possível concluir a correção agora. Tente novamente em instantes."
        );
        return;
      }

      const nextState: SavedEssayState = {
        ...savedState,
        evaluation: payload.evaluation,
      };
      onUpdateState(nextState);
      onEvaluated(payload.evaluation);

      setTimeout(() => {
        reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch {
      setErrorMessage(
        "Erro de conexão ao enviar a redação para a API de IA. Verifique sua internet e tente novamente."
      );
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleShare = async () => {
    if (!savedState.evaluation) return;
    const text = buildEssayShareText(prompt.edition, savedState.evaluation);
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

  const evaluation = savedState.evaluation ?? null;
  const scoreMeta = evaluation
    ? getScoreMeta(evaluation.totalScore, evaluation.zeroReason)
    : null;

  return (
    <div className="space-y-4">
      {/* Card da Proposta + Editor */}
      <article className="rounded-2xl border border-zinc-800/90 bg-zinc-900/65 shadow-2xl shadow-black/50 p-5 sm:p-7 space-y-5">
        {/* Cabeçalho da Proposta */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border bg-emerald-500/12 text-emerald-300 border-emerald-500/25">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {prompt.axis}
            </span>
            {prompt.themeNumber && prompt.totalThemes && !useCustomTheme && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono border bg-zinc-900 text-zinc-300 border-zinc-700">
                Tema #{String(prompt.themeNumber).padStart(3, "0")}/
                {prompt.totalThemes}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!useCustomTheme && (
              <>
                <select
                  aria-label="Filtrar eixo temático da redação"
                  value={selectedAxis}
                  onChange={(e) => onSelectAxis(e.target.value)}
                  className="px-2 py-1 rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300 text-xs focus:outline-none focus:border-zinc-600 cursor-pointer max-w-[170px]"
                >
                  <option value="all">Todos os eixos</option>
                  {axes.map((axis) => (
                    <option key={axis} value={axis}>
                      {axis}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={onRollTheme}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                  title="Sortear outro tema da base de temas do ENEM"
                >
                  <Shuffle className="h-3 w-3 text-emerald-400" />
                  Sortear
                </button>

                {!isDailyTheme && (
                  <button
                    type="button"
                    onClick={onResetToDailyTheme}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
                    title="Voltar para o tema oficial de hoje"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Hoje
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !useCustomTheme;
                setUseCustomTheme(next);
                if (!next) {
                  onUpdateState({ ...savedState, customTheme: "" });
                }
              }}
              className="text-xs font-medium text-zinc-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              {useCustomTheme ? "Usar banco de temas" : "Tema livre"}
            </button>
          </div>
        </div>

        {/* Tema da Redação */}
        <div className="rounded-xl bg-zinc-950/75 border border-zinc-800/90 p-4 space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
            {useCustomTheme
              ? "Tema livre escolhido por você"
              : isDailyTheme
                ? `Tema do dia • Edição ${prompt.edition}`
                : `Tema sorteado • Edição ${prompt.edition}`}
          </div>
          {useCustomTheme ? (
            <input
              type="text"
              value={savedState.customTheme ?? ""}
              onChange={(e) =>
                onUpdateState({ ...savedState, customTheme: e.target.value })
              }
              placeholder="Ex.: Desafios para a valorização da ciência no Brasil contemporâneo"
              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-emerald-500/70"
            />
          ) : (
            <h2 className="text-base sm:text-lg font-semibold leading-snug text-zinc-50">
              &ldquo;{prompt.theme}&rdquo;
            </h2>
          )}
          <p className="text-xs text-zinc-400 leading-relaxed">
            Redija um texto <strong className="text-zinc-200">dissertativo-argumentativo</strong>{" "}
            em modalidade escrita formal da língua portuguesa, apresentando proposta de intervenção que respeite os direitos humanos.
          </p>
        </div>

        {/* Textos Motivadores (Expansível) */}
        {!useCustomTheme && (
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/45 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowMotivating((prev) => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-300 hover:text-white hover:bg-zinc-900/60 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-emerald-400" />
                Textos motivadores ({prompt.motivatingTexts.length})
              </span>
              {showMotivating ? (
                <ChevronUp className="h-4 w-4 text-zinc-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-zinc-400" />
              )}
            </button>

            {showMotivating && (
              <div className="animate-fd-reveal px-4 pb-4 pt-1 space-y-3 border-t border-zinc-800/70">
                {prompt.motivatingTexts.map((mt) => (
                  <div
                    key={mt.title}
                    className="rounded-lg bg-zinc-900/70 border border-zinc-800/80 p-3 space-y-1"
                  >
                    <div className="text-xs font-semibold text-zinc-200">
                      {mt.title}
                    </div>
                    <p className="text-xs leading-relaxed text-zinc-300">
                      {mt.content}
                    </p>
                    <div className="text-[10px] text-zinc-500 italic">
                      {mt.source}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Editor da Redação */}
        <div className="space-y-3">
          <div>
            <label
              htmlFor="essay-title"
              className="block text-[11px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5"
            >
              Título (opcional)
            </label>
            <input
              id="essay-title"
              type="text"
              maxLength={120}
              value={savedState.title}
              onChange={(e) =>
                onUpdateState({ ...savedState, title: e.target.value })
              }
              placeholder="Digite um título se desejar..."
              className="w-full rounded-xl bg-zinc-950/70 border border-zinc-800 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/70 transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="essay-body"
                className="text-[11px] font-mono uppercase tracking-wider text-zinc-400"
              >
                Sua redação
              </label>
              {devMode && (
                <button
                  type="button"
                  onClick={handleFillSample}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-300/90 hover:text-amber-200 transition-colors cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  Preencher exemplo (Dev)
                </button>
              )}
            </div>
            <textarea
              id="essay-body"
              rows={12}
              value={savedState.text}
              onChange={(e) =>
                onUpdateState({ ...savedState, text: e.target.value })
              }
              placeholder="Comece sua introdução apresentando o tema e sua tese. Separe os parágrafos com uma linha em branco (Introdução, Desenvolvimento 1, Desenvolvimento 2 e Conclusão com proposta de intervenção)..."
              className="w-full rounded-xl bg-zinc-950/75 border border-zinc-800 px-4 py-3.5 text-sm sm:text-[0.95rem] leading-[1.7] text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/70 transition-colors resize-y"
            />
          </div>

          {/* Barra de Métricas do Texto */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-400 px-1">
            <div className="flex items-center gap-3 flex-wrap">
              <span>
                <strong className="text-zinc-200">{textStats.words}</strong> palavras
              </span>
              <span className="text-zinc-700">•</span>
              <span
                className={
                  textStats.estimatedLines > 30
                    ? "text-amber-400"
                    : textStats.estimatedLines >= 8
                      ? "text-emerald-400"
                      : "text-zinc-400"
                }
                title="Estimativa baseada na folha oficial do ENEM (mínimo 8, máximo 30 linhas)"
              >
                ~<strong>{textStats.estimatedLines}</strong>/30 linhas
              </span>
              <span className="text-zinc-700">•</span>
              <span>
                <strong className="text-zinc-200">{textStats.paragraphs}</strong>{" "}
                {textStats.paragraphs === 1 ? "parágrafo" : "parágrafos"}
              </span>
            </div>
            <span className="text-zinc-500">Rascunho salvo localmente</span>
          </div>

          {/* Anexo de Arquivo (PDF ou Imagem da Redação) */}
          <div className="pt-1">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
              onChange={(e) => handleSelectFile(e.target.files?.[0])}
              className="hidden"
            />

            {!attachedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleSelectFile(e.dataTransfer.files?.[0]);
                }}
                className={`rounded-xl border border-dashed px-4 py-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDragging
                    ? "border-emerald-400 bg-emerald-500/10"
                    : "border-zinc-800 bg-zinc-950/50 hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 flex items-center justify-center shrink-0">
                    <Upload className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-zinc-200">
                      Prefere enviar foto ou PDF da folha de redação?
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Arraste aqui ou selecione um arquivo (PDF, PNG, JPG ou WEBP • máx. 8 MB)
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-200 transition-colors cursor-pointer shrink-0"
                >
                  <Paperclip className="h-3.5 w-3.5 text-emerald-400" />
                  Anexar PDF / Imagem
                </button>
              </div>
            ) : (
              <div className="animate-fd-reveal rounded-xl border border-emerald-500/35 bg-emerald-950/15 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {previewUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: previewUrl,
                          alt: `Prévia da redação anexada (${attachedFile.name})`,
                          caption: `Anexo da Redação — ${attachedFile.name}`,
                        })
                      }
                      title="Clique para ampliar e conferir a nitidez da foto"
                      className="group/prev relative h-12 w-12 rounded-lg bg-zinc-100 border border-zinc-700/60 hover:border-emerald-400 overflow-hidden shrink-0 flex items-center justify-center cursor-zoom-in transition-colors"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt="Prévia da redação anexada"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-0 bg-black/45 opacity-0 group-hover/prev:opacity-100 flex items-center justify-center transition-opacity">
                        <ZoomIn className="h-4 w-4 text-white" />
                      </span>
                    </button>
                  ) : (
                    <span className="h-12 w-12 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                      <FileText className="h-5 w-5" />
                    </span>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-700 font-mono text-[10px] uppercase text-emerald-300 shrink-0">
                        {previewUrl ? (
                          <>
                            <ImageIcon className="h-2.5 w-2.5" />
                            Imagem
                          </>
                        ) : (
                          <>
                            <FileText className="h-2.5 w-2.5" />
                            PDF
                          </>
                        )}
                      </span>
                      <span className="text-xs font-medium text-zinc-100 truncate">
                        {attachedFile.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 font-mono">
                      {formatFileSize(attachedFile.size)} • Pronto para leitura e correção pela IA
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-[11px] font-medium text-zinc-300 transition-colors cursor-pointer"
                  >
                    Trocar
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    aria-label="Remover arquivo anexado"
                    title="Remover arquivo"
                    className="h-8 w-8 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-red-950/50 hover:border-red-800/70 text-zinc-400 hover:text-red-300 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Erro de validação ou API */}
        {errorMessage && (
          <div className="animate-fd-reveal rounded-xl border border-red-500/40 bg-red-950/35 px-3.5 py-3 text-xs sm:text-sm text-red-200 flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Ação de Enviar */}
        <div className="pt-2 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs text-zinc-500 flex items-center gap-1.5">
            <PenLine className="h-3.5 w-3.5 text-zinc-400" />
            Correção por IA nos 5 critérios oficiais do INEP (FreeAI)
          </span>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={handleEvaluate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#22c55e] hover:bg-emerald-400 disabled:opacity-60 disabled:cursor-not-allowed text-zinc-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {attachedFile
                  ? "Lendo anexo e avaliando..."
                  : "Avaliando nas 5 competências..."}
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {attachedFile
                  ? "Avaliar Anexo com IA"
                  : evaluation
                    ? "Reavaliar Redação"
                    : "Avaliar Redação com IA"}
              </>
            )}
          </button>
        </div>
      </article>

      {/* ====================================================================
          RELATÓRIO DE AVALIAÇÃO — 5 COMPETÊNCIAS DO ENEM
         ==================================================================== */}
      {evaluation && scoreMeta && (
        <section
          ref={reportRef}
          aria-label="Resultado da correção da redação"
          className="animate-fd-reveal rounded-2xl border border-zinc-800/90 bg-zinc-900/75 shadow-2xl shadow-black/50 p-5 sm:p-7 space-y-5"
        >
          {/* Cabeçalho do Placar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${scoreMeta.badge}`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {scoreMeta.label}
                </span>
                {evaluation.modelUsed && (
                  <span className="font-mono text-[10px] text-zinc-500">
                    via {evaluation.modelUsed}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-zinc-100">
                Resultado da Correção ENEM
              </h3>
            </div>

            <div className="flex items-baseline gap-1.5 sm:text-right">
              <span
                className={`text-4xl font-extrabold font-mono tabular-nums ${scoreMeta.accent}`}
              >
                {evaluation.totalScore}
              </span>
              <span className="text-sm font-mono text-zinc-500">/ 1000</span>
            </div>
          </div>

          {/* Motivo de nota zero (se aplicável) */}
          {evaluation.zeroReason && (
            <div className="rounded-xl border border-red-500/45 bg-red-950/35 p-3.5 text-xs sm:text-sm text-red-200 flex items-start gap-2.5">
              <XCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-red-300">Critério de anulação: </strong>
                {evaluation.zeroReason}
              </div>
            </div>
          )}

          {/* Parecer Geral */}
          <div className="rounded-xl bg-zinc-950/75 border border-zinc-800/80 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
              Parecer Geral da Banca
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-zinc-200">
              {evaluation.summary}
            </p>
          </div>

          {/* Texto transcrito/extraído do anexo (quando enviado por PDF ou Imagem) */}
          {evaluation.transcribedText && (
            <div className="rounded-xl border border-zinc-800/85 bg-zinc-950/55 overflow-hidden">
              <div className="px-4 py-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowTranscription((prev) => !prev)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Paperclip className="h-3.5 w-3.5 text-emerald-400" />
                  <span>
                    Texto lido do anexo
                    {evaluation.sourceFileName ? ` (${evaluation.sourceFileName})` : ""}
                  </span>
                  {showTranscription ? (
                    <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateState({
                      ...savedState,
                      text: evaluation.transcribedText ?? savedState.text,
                    });
                  }}
                  className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer shrink-0"
                >
                  Carregar no editor
                </button>
              </div>

              {showTranscription && (
                <div className="animate-fd-reveal px-4 pb-4 pt-2 border-t border-zinc-800/70">
                  <p className="text-xs leading-relaxed text-zinc-300 whitespace-pre-line">
                    {evaluation.transcribedText}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Grade das 5 Competências */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Desempenho por Competência (0 a 200 pts)
            </h4>
            <div className="space-y-2.5">
              {evaluation.competencies.map((comp) => (
                <div
                  key={comp.number}
                  className="rounded-xl bg-zinc-950/65 border border-zinc-800/85 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-bold text-zinc-400 mr-1.5">
                        C{comp.number}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-zinc-100">
                        {comp.name}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-sm font-bold shrink-0 tabular-nums ${getCompetencyScoreColor(
                        comp.score
                      )}`}
                    >
                      {comp.score}
                      <span className="text-zinc-600 text-xs font-normal">/200</span>
                    </span>
                  </div>

                  {/* Barra de progresso da competência */}
                  <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${getCompetencyBarColor(
                        comp.score
                      )}`}
                      style={{ width: `${(comp.score / 200) * 100}%` }}
                    />
                  </div>

                  <p className="text-xs leading-relaxed text-zinc-300">
                    {comp.feedback}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Checklist dos 5 Elementos da Proposta de Intervenção (C5) */}
          <div className="rounded-xl bg-zinc-950/65 border border-zinc-800/85 p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Elementos da Proposta de Intervenção (Competência 5)
            </div>
            <div className="flex flex-wrap gap-2">
              {INTERVENTION_LABELS.map((item) => {
                const present = evaluation.interventionElements[item.key];
                return (
                  <span
                    key={item.key}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium ${
                      present
                        ? "bg-[#22c55e]/12 border-[#22c55e]/40 text-emerald-300"
                        : "bg-zinc-900 border-zinc-800 text-zinc-500"
                    }`}
                  >
                    {present ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22c55e]" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-zinc-600" />
                    )}
                    {item.label}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Pontos Fortes e Sugestões de Melhoria */}
          {(evaluation.strengths.length > 0 ||
            evaluation.improvements.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {evaluation.strengths.length > 0 && (
                <div className="rounded-xl bg-emerald-950/20 border border-emerald-500/25 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Pontos fortes
                  </div>
                  <ul className="space-y-1.5 text-xs text-zinc-200 leading-relaxed">
                    {evaluation.strengths.map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-emerald-400 mt-0.5">•</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {evaluation.improvements.length > 0 && (
                <div className="rounded-xl bg-amber-950/15 border border-amber-500/25 p-3.5 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Como subir sua nota
                  </div>
                  <ul className="space-y-1.5 text-xs text-zinc-200 leading-relaxed">
                    {evaluation.improvements.map((imp, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-400 mt-0.5">•</span>
                        <span>{imp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Compartilhar Resultado da Redação */}
          <div className="pt-3 border-t border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">
              Você pode editar seu texto acima e reavaliar quantas vezes quiser.
            </span>

            <button
              type="button"
              onClick={handleShare}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer ${
                copied
                  ? "bg-emerald-400 text-zinc-950"
                  : "bg-[#22c55e] hover:bg-emerald-400 text-zinc-950"
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 stroke-[2.75]" />
                  Nota Copiada!
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Compartilhar Nota
                </>
              )}
            </button>
          </div>

          {copied && (
            <div className="animate-fd-reveal rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2 text-[11px] font-mono text-zinc-400 flex items-start gap-2">
              <Copy className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <pre className="whitespace-pre-wrap font-mono leading-relaxed">
                {buildEssayShareText(prompt.edition, evaluation)}
              </pre>
            </div>
          )}
        </section>
      )}
      {/* Lightbox de Zoom para conferir a foto da redação anexada */}
      <ImageLightbox
        image={lightboxImage}
        onClose={() => setLightboxImage(null)}
      />
    </div>
  );
}

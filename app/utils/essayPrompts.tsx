import { EssayPrompt, MotivatingText } from "../types/essay";
import rawTemas from "./temas.json";

export interface RawEssayTheme {
  id: number;
  eixo: string;
  tema: string;
}

export const ALL_ESSAY_THEMES: RawEssayTheme[] = rawTemas as RawEssayTheme[];

export const TOTAL_ESSAY_THEMES = ALL_ESSAY_THEMES.length;

export const ESSAY_AXES: string[] = Array.from(
  new Set(ALL_ESSAY_THEMES.map((item) => item.eixo))
);

const AXIS_CONTEXT: Record<
  string,
  {
    motivatingTexts: (tema: string) => MotivatingText[];
    repertoireHint: string;
  }
> = {
  "Tecnologia e Sociedade": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Transformação digital e direitos no Brasil",
        source: "Adaptado do Marco Civil da Internet (Lei nº 12.965/2014) e LGPD",
        content:
          "A expansão acelerada da conectividade e de sistemas algorítmicos remodelou o trabalho, a informação e as relações sociais no Brasil. Contudo, a proteção de dados pessoais, a inclusão digital e a ética tecnológica permanecem desafios centrais para assegurar a cidadania.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Ao analisar "${tema}", considere tanto os avanços proporcionados pela inovação quanto as assimetrias sociais, regulatórias e educacionais que afetam diferentes grupos populacionais no país.`,
      },
    ],
    repertoireHint:
      "Marco Civil da Internet, LGPD, Byung-Chul Han ('No Enxame') e Zygmunt Bauman ('Modernidade Líquida')",
  },
  "Meio Ambiente e Sustentabilidade": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Meio ambiente ecologicamente equilibrado",
        source: "Constituição Federal do Brasil de 1988 — Artigo 225",
        content:
          "Todos têm direito ao meio ambiente ecologicamente equilibrado, bem de uso comum do povo e essencial à sadia qualidade de vida, impondo-se ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo para as presentes e futuras gerações.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Ao refletir sobre "${tema}", avalie a relação entre modelo econômico, justiça socioambiental, fiscalização pública e responsabilidade coletiva na preservação dos biomas e recursos naturais.`,
      },
    ],
    repertoireHint:
      "Art. 225 da Constituição de 1988, Ailton Krenak ('Ideias para Adiar o Fim do Mundo') e Agenda 2030 da ONU",
  },
  "Sociedade e Direitos Humanos": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Dignidade da pessoa humana e igualdade",
        source: "Constituição Federal de 1988 (Art. 5º) e Declaração Universal dos Direitos Humanos",
        content:
          "Embora o ordenamento jurídico brasileiro assegure igualdade formal e direitos sociais universais, barreiras históricas, estruturais e socioeconômicas ainda limitam o pleno exercício da cidadania para parcelas vulneráveis da população.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Ao abordar "${tema}", observe as raízes históricas do problema, a omissão ou insuficiência de políticas públicas e os impactos concretos sobre a dignidade e a inclusão social.`,
      },
    ],
    repertoireHint:
      "Art. 5º e 6º da Constituição de 1988, Gilberto Dimenstein ('O Cidadão de Papel') e Djamila Ribeiro",
  },
  "Saúde e Bem-Estar": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Saúde como direito universal",
        source: "Constituição Federal de 1988 (Art. 196) e diretrizes do SUS",
        content:
          "A saúde é direito de todos e dever do Estado, garantido mediante políticas sociais e econômicas que visem à redução do risco de doenças e ao acesso universal e igualitário às ações e serviços de prevenção e recuperação.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Diante do tema "${tema}", reflita sobre determinantes sociais da saúde, acesso a diagnóstico e prevenção, papel do SUS e estratégias de conscientização populacional.`,
      },
    ],
    repertoireHint:
      "Art. 196 da Constituição de 1988, conceito ampliado de saúde da OMS e políticas de atenção básica do SUS",
  },
  "Educação e Ciência": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Educação e desenvolvimento científico",
        source: "Constituição Federal de 1988 (Art. 205 e 218) e LDB",
        content:
          "A educação visa ao pleno desenvolvimento da pessoa, seu preparo para o exercício da cidadania e sua qualificação para o trabalho, enquanto o incentivo à ciência e à pesquisa constitui pilar estratégico para a autonomia e o progresso social do país.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Sobre "${tema}", considere os desafios de financiamento, infraestrutura, valorização docente, equidade de acesso e impacto da educação na mobilidade social.`,
      },
    ],
    repertoireHint:
      "Art. 205 da Constituição de 1988, Paulo Freire ('Pedagogia da Autonomia') e Immanuel Kant",
  },
  "Cultura, Esporte e Identidade": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Direito à cultura e patrimônio brasileiro",
        source: "Constituição Federal de 1988 (Art. 215 e 216)",
        content:
          "O Estado garante a todos o pleno exercício dos direitos culturais e o acesso às fontes da cultura nacional, apoiando e valorizando a diversidade das manifestações populares, indígenas, afro-brasileiras e regionais.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `A partir do tema "${tema}", examine como a valorização simbólica, o fomento público e a democratização de espaços culturais e esportivos fortalecem a identidade e o pertencimento social.`,
      },
    ],
    repertoireHint:
      "Art. 215 da Constituição de 1988, Darcy Ribeiro ('O Povo Brasileiro') e Pierre Bourdieu (capital cultural)",
  },
  "Economia e Trabalho": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Valores sociais do trabalho e proteção econômica",
        source: "Constituição Federal de 1988 (Art. 1º e 7º) e dados do IBGE",
        content:
          "O mercado de trabalho brasileiro passa por intensas transformações tecnológicas e demográficas, nas quais coexistem inovação produtiva, altos índices de informalidade, desigualdade de renda e novos debates sobre proteção social.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Ao discutir "${tema}", analise o equilíbrio entre crescimento econômico, direitos trabalhistas, qualificação profissional e redução das vulnerabilidades socioeconômicas.`,
      },
    ],
    repertoireHint:
      "Art. 7º da Constituição de 1988, CLT, Ricardo Antunes ('O Privilégio da Servidão') e Amartya Sen",
  },
  "Cidadania, Política e Justiça": {
    motivatingTexts: (tema) => [
      {
        title: "Texto I — Estado Democrático de Direito e participação social",
        source: "Constituição Federal de 1988 (Art. 1º e 14)",
        content:
          "A consolidação da democracia brasileira depende não apenas da existência de instituições e leis, mas da participação ativa dos cidadãos, da transparência pública e da garantia equitativa de direitos e segurança.",
      },
      {
        title: "Texto II — Recorte temático para reflexão",
        source: "Proposta de apoio — ENEM Diário",
        content: `Considerando "${tema}", reflita sobre o papel das instituições públicas, da educação cidadã e do controle social para superar fragilidades democráticas e ampliar a justiça social.`,
      },
    ],
    repertoireHint:
      "Montesquieu ('O Espírito das Leis'), José Murilo de Carvalho ('Cidadania no Brasil') e Hannah Arendt",
  },
};

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash >>> 0);
}

function buildSampleEssay(item: RawEssayTheme, repertoireHint: string): {
  title: string;
  content: string;
} {
  const temaLower =
    item.tema.charAt(0).toLowerCase() + item.tema.slice(1);

  return {
    title: `Reflexões sobre ${item.eixo.toLowerCase()} no Brasil`,
    content: [
      `A Constituição Federal de 1988 assegura direitos fundamentais voltados à dignidade e ao bem-estar coletivo. Entretanto, na prática social contemporânea, ${temaLower} evidencia uma distância persistente entre o texto legal e a realidade cotidiana do país. Esse impasse decorre, principalmente, da insuficiência de políticas públicas contínuas e da carência de debate educativo qualificado sobre a questão.`,
      `Sob uma primeira análise, a fragilidade na atuação estatal contribui diretamente para a manutenção do problema. Quando iniciativas de fiscalização, investimento e planejamento estratégico não alcançam todas as regiões de forma equitativa, grupos historicamente vulneráveis sofrem de maneira mais aguda seus efeitos. Conforme destaca a reflexão associada a ${repertoireHint}, a efetivação de direitos exige instituições atuantes e compromisso permanente com o interesse público.`,
      `Além disso, a ausência de ações sistemáticas de conscientização limita a transformação cultural necessária. Sem informação acessível e espaços formativos nas escolas e nos meios de comunicação, parte da sociedade naturaliza desigualdades ou desconhece caminhos concretos de prevenção e participação cidadã. Dessa forma, perpetua-se um ciclo que enfraquece a coesão social e atrasa soluções sustentáveis.`,
      `Portanto, medidas articuladas são urgentes para enfrentar ${temaLower}. Cabe ao Governo Federal, por meio dos ministérios competentes em parceria com estados e municípios, ampliar programas estruturantes de prevenção, fiscalização e acesso igualitário, mediante destinação transparente de recursos públicos e criação de campanhas educativas em escolas e plataformas digitais, a fim de reduzir vulnerabilidades históricas e promover plena cidadania no Brasil.`,
    ].join("\n\n"),
  };
}

export function buildPromptFromTheme(
  item: RawEssayTheme,
  edition: string
): EssayPrompt {
  const ctx =
    AXIS_CONTEXT[item.eixo] ?? AXIS_CONTEXT["Sociedade e Direitos Humanos"];

  return {
    id: `tema-${item.id}`,
    themeNumber: item.id,
    totalThemes: TOTAL_ESSAY_THEMES,
    edition,
    axis: item.eixo,
    theme: item.tema,
    motivatingTexts: ctx.motivatingTexts(item.tema),
    sampleEssay: buildSampleEssay(item, ctx.repertoireHint),
  };
}

export function getDailyEssayPrompt(
  dateKey: string,
  edition: string,
  seed: string = "daily",
  axisFilter?: string | null
): EssayPrompt {
  const pool =
    axisFilter && axisFilter !== "all"
      ? ALL_ESSAY_THEMES.filter((item) => item.eixo === axisFilter)
      : ALL_ESSAY_THEMES;

  const safePool = pool.length > 0 ? pool : ALL_ESSAY_THEMES;
  const hash = hashString(`essay:${dateKey}:${edition}:${seed}:${axisFilter ?? "all"}`);
  const picked = safePool[hash % safePool.length] ?? ALL_ESSAY_THEMES[0];

  return buildPromptFromTheme(picked, edition);
}

export const ESSAY_PROMPTS: EssayPrompt[] = ALL_ESSAY_THEMES.slice(0, 3).map(
  (item, idx) => buildPromptFromTheme(item, `#0${idx + 1}`)
);

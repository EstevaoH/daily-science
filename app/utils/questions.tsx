import { DailyQuestion, EnemArea } from "../types/question";

export const ENEM_AREAS: Array<{
  id: EnemArea;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: "natureza",
    label: "Ciências da Natureza",
    shortLabel: "Natureza",
    description: "Física, Química e Biologia",
  },
  {
    id: "matematica",
    label: "Matemática",
    shortLabel: "Matemática",
    description: "Matemática e suas Tecnologias",
  },
  {
    id: "humanas",
    label: "Ciências Humanas",
    shortLabel: "Humanas",
    description: "História, Geografia, Filosofia e Sociologia",
  },
  {
    id: "linguagens",
    label: "Linguagens",
    shortLabel: "Linguagens",
    description: "Português, Literatura, Artes e Interpretação",
  },
];

export const EDITIONS = ["#01", "#02", "#03"] as const;

export const DAILY_QUESTIONS: DailyQuestion[] = [
  // ==========================================================================
  // CIÊNCIAS DA NATUREZA (Física, Química e Biologia)
  // ==========================================================================
  {
    id: "nat-01",
    edition: "#01",
    date: "2026-12-10",
    enemArea: "natureza",
    discipline: "Física • Mecânica",
    difficulty: "Médio",
    statement:
      "A Estação Espacial Internacional (ISS) orbita a Terra a cerca de 400 km de altitude, onde a aceleração da gravidade terrestre ainda vale g ≈ 8,7 m/s^{2} (cerca de 89% do valor na superfície). Ainda assim, os astronautas flutuam livremente em seu interior. Qual é a explicação física correta para esse fenômeno?",
    keyConcept: "F_{g} = m · v^{2} / R   ⇒   N = 0",
    options: [
      {
        letter: "A",
        text: "A atmosfera extremamente rarefeita nessa altitude anula a força peso sobre os astronautas.",
        isCorrect: false,
        feedback:
          "A ausência de ar não elimina a gravidade — a Lua orbita a Terra no vácuo justamente por causa da atração gravitacional.",
      },
      {
        letter: "B",
        text: "Os propulsores da estação geram continuamente uma força centrífuga que cancela o campo gravitacional.",
        isCorrect: false,
        feedback:
          "A ISS não mantém propulsores ligados para se sustentar em órbita; no referencial inercial da Terra, a única força relevante é a própria gravidade.",
      },
      {
        letter: "C",
        text: "Tanto a estação quanto os astronautas estão em queda livre contínua em torno da Terra, com a mesma aceleração centrípeta.",
        isCorrect: true,
        feedback:
          "Exato! Como astronauta e estação caem juntos com a mesma aceleração g, a força normal de contato com o piso é nula — é a imponderabilidade.",
      },
      {
        letter: "D",
        text: "A fuselagem metálica da estação funciona como blindagem que bloqueia o campo gravitacional terrestre.",
        isCorrect: false,
        feedback:
          "Diferente de campos elétricos em gaiolas de Faraday, não existe blindagem gravitacional: a gravidade atravessa qualquer material.",
      },
      {
        letter: "E",
        text: "A alta velocidade orbital reduz a massa efetiva dos astronautas a valores próximos de zero.",
        isCorrect: false,
        feedback:
          "A velocidade orbital da ISS (~7,66 km/s) é ínfima frente à da luz, e aumentar a velocidade nunca reduz a massa de um corpo a zero.",
      },
    ],
    fullExplanation:
      "A sensação de peso que sentimos na Terra vem da força normal (N) exercida pelo chão contra nossos pés, e não diretamente da gravidade. Na órbita da ISS, a gravidade continua intensa (g ≈ 8,7 m/s^{2}) e atua como força resultante centrípeta, curvando constantemente a trajetória da estação em torno do planeta. Como a estação e os astronautas aceleram juntos em direção ao centro da Terra em queda livre perpétua, não há força normal entre eles (N = 0), produzindo o estado de imponderabilidade.",
  },
  {
    id: "nat-02",
    edition: "#02",
    date: "2026-12-11",
    enemArea: "natureza",
    discipline: "Física • Termodinâmica",
    difficulty: "Fácil",
    statement:
      "Em uma sala climatizada a exatamente 22 °C, um bloco de alumínio e um bloco de madeira permanecem lado a lado por várias horas. Ao encostar uma mão em cada bloco, o alumínio parece nitidamente mais frio do que a madeira. Isso ocorre porque:",
    keyConcept: "Φ = ΔQ / Δt = k · A · (ΔT / L)",
    options: [
      {
        letter: "A",
        text: "O alumínio atinge uma temperatura de equilíbrio menor do que a madeira na mesma sala.",
        isCorrect: false,
        feedback:
          "Pela Lei Zero da Termodinâmica, após horas no mesmo ambiente fechado, ambos estão em equilíbrio térmico à mesma temperatura de 22 °C.",
      },
      {
        letter: "B",
        text: "O alumínio retira calor da mão muito mais rapidamente devido à sua alta condutividade térmica.",
        isCorrect: true,
        feedback:
          "Perfeito! Nossa pele percebe a taxa de perda de calor (ΔQ/Δt), e não a temperatura absoluta do objeto tocado.",
      },
      {
        letter: "C",
        text: "O alumínio possui calor específico muito maior que o da madeira, absorvendo mais energia por grau.",
        isCorrect: false,
        feedback:
          "Na verdade, o calor específico da madeira (~1700 J/(kg·K)) é quase o dobro do alumínio (~900 J/(kg·K)). O fator decisivo ao toque é a condutividade térmica k.",
      },
      {
        letter: "D",
        text: "A superfície metálica reflete a radiação infravermelha da pele de volta para a mão, esfriando-a.",
        isCorrect: false,
        feedback:
          "Refletir radiação infravermelha de volta para a pele reduz a perda de calor (princípio das mantas térmicas), e não provoca sensação de frio.",
      },
      {
        letter: "E",
        text: "A madeira libera energia térmica lentamente por ser orgânica, mantendo-se acima de 22 °C.",
        isCorrect: false,
        feedback:
          "Um bloco de madeira seca em equilíbrio ambiental é termicamente passivo e encontra-se exatamente a 22 °C.",
      },
    ],
    fullExplanation:
      "Após horas na sala a 22 °C, ambos os blocos estão exatamente à mesma temperatura pela Lei Zero da Termodinâmica. Contudo, os termorreceptores da nossa pele (a cerca de 36 °C) detectam a rapidez com que perdemos calor. Pela Lei de Fourier (ΔQ/Δt = k·A·ΔT/L), como a condutividade térmica k do alumínio (~205 W/(m·K)) é mais de mil vezes maior que a da madeira (~0,15 W/(m·K)), o metal drena calor da pele muito mais depressa, gerando a sensação de frio intenso.",
  },
  {
    id: "nat-03",
    edition: "#03",
    date: "2026-12-12",
    enemArea: "natureza",
    discipline: "Biologia • Imunologia",
    difficulty: "Médio",
    statement:
      "Campanhas de vacinação são estratégias preventivas fundamentais na saúde pública porque, ao contrário dos soros hiperimunes, proporcionam proteção duradoura. Qual mecanismo biológico explica essa proteção prolongada conferida pelas vacinas?",
    keyConcept: "Imunização ativa   ⇒   Antígenos + Células de memória (B e T)",
    options: [
      {
        letter: "A",
        text: "Elas injetam anticorpos prontos que permanecem circulando indefinidamente na corrente sanguínea.",
        isCorrect: false,
        feedback:
          "Injetar anticorpos prontos descreve o soro (imunização passiva), cujo efeito é imediato, porém temporário — os anticorpos são degradados em semanas.",
      },
      {
        letter: "B",
        text: "Elas alteram o DNA das hemácias para impedir que vírus consigam penetrar nas células do corpo.",
        isCorrect: false,
        feedback:
          "Vacinas não modificam o DNA humano nem atuam sobre hemácias (que inclusive são anucleadas em mamíferos); elas treinam o sistema imunológico.",
      },
      {
        letter: "C",
        text: "Elas estimulam a produção de linfócitos de memória, garantindo uma resposta secundária mais rápida e intensa em futuros contatos com o patógeno.",
        isCorrect: true,
        feedback:
          "Correto! A exposição controlada a antígenos gera células de memória (linfócitos B e T), acelerando drasticamente o combate em uma infecção real.",
      },
      {
        letter: "D",
        text: "Elas eliminam a flora bacteriana natural do organismo para evitar competição com os leucócitos.",
        isCorrect: false,
        feedback:
          "A microbiota natural é benéfica e protege o organismo; vacinas atuam de forma específica contra antígenos de patógenos-alvo, sem destruir a microbiota.",
      },
      {
        letter: "E",
        text: "Elas atuam como antibióticos de liberação lenta que destroem diretamente vírus e bactérias por anos.",
        isCorrect: false,
        feedback:
          "Antibióticos agem apenas contra bactérias e têm efeito terapêutico temporário. Vacinas são preventivas e ativam a defesa do próprio hospedeiro.",
      },
    ],
    fullExplanation:
      "A vacinação promove imunização ativa artificial: introduz antígenos atenuados, inativados ou fragmentos do patógeno que não causam a doença, mas ativam os linfócitos B e T. Além da produção inicial de anticorpos, o organismo forma células de memória imunológica. Caso o patógeno real invada o corpo meses ou anos depois, a resposta imune secundária é muito mais rápida, intensa e duradoura, impedindo o agravamento da infecção.",
  },

  // ==========================================================================
  // MATEMÁTICA E SUAS TECNOLOGIAS
  // ==========================================================================
  {
    id: "mat-01",
    edition: "#01",
    date: "2026-12-10",
    enemArea: "matematica",
    discipline: "Matemática • Porcentagem",
    difficulty: "Fácil",
    statement:
      "Uma loja de eletrônicos reajustou o preço de um fone de ouvido em +20% antes de uma campanha promocional. Na semana seguinte, anunciou um desconto de 20% sobre esse novo valor. Em comparação ao preço original antes do reajuste, o preço final do fone ficou:",
    keyConcept: "P_{final} = P_{0} · (1 + 0,20) · (1 − 0,20) = 0,96 · P_{0}",
    options: [
      {
        letter: "A",
        text: "Exatamente igual ao preço original, pois o aumento e o desconto de 20% se anulam.",
        isCorrect: false,
        feedback:
          "Aumentos e descontos sucessivos incidem sobre bases diferentes: o desconto de 20% é calculado sobre o valor já aumentado (120%), removendo mais do que foi somado.",
      },
      {
        letter: "B",
        text: "4% menor do que o preço original.",
        isCorrect: true,
        feedback:
          "Na mosca! Multiplicando os fatores 1,20 × 0,80 obtemos 0,96, o que representa uma redução líquida de 4% sobre o preço inicial.",
      },
      {
        letter: "C",
        text: "4% maior do que o preço original.",
        isCorrect: false,
        feedback:
          "Como 20% de 120% vale 24%, o desconto retira 24% do valor original (e não apenas 20%), deixando o preço final abaixo do inicial.",
      },
      {
        letter: "D",
        text: "2% menor do que o preço original.",
        isCorrect: false,
        feedback:
          "Pela identidade (1 + i)(1 − i) = 1 − i^{2}, com i = 0,20 temos i^{2} = 0,04 (4%), e não 2%.",
      },
      {
        letter: "E",
        text: "20% menor do que o preço original.",
        isCorrect: false,
        feedback:
          "20% menor ocorreria apenas se não houvesse o aumento prévio de 20%. Como houve reajuste antes, a queda líquida em relação ao preço inicial é bem menor.",
      },
    ],
    fullExplanation:
      "Em variações percentuais sucessivas, multiplicamos os fatores de variação. Supondo um preço inicial P_{0} = R$ 100,00: após o aumento de 20%, o valor passa para 100 × 1,20 = R$ 120,00. Ao aplicar 20% de desconto sobre R$ 120,00, retiramos R$ 24,00 (120 × 0,80 = R$ 96,00). Portanto, o preço final é 4% menor que o original — resultado geral do produto notável (1 + i)(1 − i) = 1 − i^{2}.",
  },
  {
    id: "mat-02",
    edition: "#02",
    date: "2026-12-11",
    enemArea: "matematica",
    discipline: "Matemática • Probabilidade",
    difficulty: "Médio",
    statement:
      "Em um jogo de tabuleiro, um jogador lança simultaneamente dois dados comuns e honestos, cada um com faces numeradas de 1 a 6. Qual é a probabilidade de que a soma dos números obtidos nas faces voltadas para cima seja exatamente igual a 7?",
    keyConcept: "P(E) = n(E) / n(Ω) = 6 / 36 = 1 / 6",
    options: [
      {
        letter: "A",
        text: "1 / 12 (aproximadamente 8,3%)",
        isCorrect: false,
        feedback:
          "1/12 seria o caso de apenas 3 pares favoráveis. Lembre-se de que (1, 6) e (6, 1) são resultados distintos no espaço amostral de dois dados.",
      },
      {
        letter: "B",
        text: "1 / 11 (aproximadamente 9,1%)",
        isCorrect: false,
        feedback:
          "Embora existam 11 somas possíveis (de 2 a 12), elas não são equiprováveis: somas como 2 e 12 só ocorrem de 1 maneira, enquanto o 7 ocorre de 6 maneiras.",
      },
      {
        letter: "C",
        text: "1 / 6 (aproximadamente 16,7%)",
        isCorrect: true,
        feedback:
          "Perfeito! Entre os 36 pares ordenados possíveis, exatamente 6 somam 7: (1,6), (2,5), (3,4), (4,3), (5,2) e (6,1), resultando em 6/36 = 1/6.",
      },
      {
        letter: "D",
        text: "7 / 36 (aproximadamente 19,4%)",
        isCorrect: false,
        feedback:
          "O número 7 é o valor da soma desejada, não a quantidade de combinações favoráveis. Como cada face vai de 1 a 6, há apenas 6 pares que somam 7.",
      },
      {
        letter: "E",
        text: "1 / 3 (aproximadamente 33,3%)",
        isCorrect: false,
        feedback:
          "1/3 equivaleria a 12 resultados favoráveis em 36. A soma 7 é a mais provável no lançamento de dois dados, mas corresponde a 6/36 = 1/6.",
      },
    ],
    fullExplanation:
      "O espaço amostral Ω do lançamento de dois dados honestos possui 6 × 6 = 36 pares ordenados igualmente prováveis. Os casos favoráveis em que a soma é 7 são: (1, 6), (2, 5), (3, 4), (4, 3), (5, 2) e (6, 1) — totalizando 6 possibilidades. Logo, a probabilidade é P = 6 / 36 = 1 / 6 (≈ 16,7%), fazendo do 7 a soma mais frequente em jogos com dois dados.",
  },
  {
    id: "mat-03",
    edition: "#03",
    date: "2026-12-12",
    enemArea: "matematica",
    discipline: "Matemática • Geometria Espacial",
    difficulty: "Desafiador",
    statement:
      "Uma indústria de tintas projeta uma nova embalagem cilíndrica dobrando simultaneamente o raio da base e a altura do modelo atual. Desprezando a espessura das paredes, o volume de tinta comportado pela nova embalagem será:",
    keyConcept: "V = π · r^{2} · h   ⇒   V' = π · (2r)^{2} · (2h) = 8 · V",
    options: [
      {
        letter: "A",
        text: "2 vezes maior do que o volume original.",
        isCorrect: false,
        feedback:
          "O volume só dobraria se apenas a altura fosse dobrada (mantendo o raio fixo). Aqui, todas as 3 dimensões espaciais (duas na base e a altura) dobraram.",
      },
      {
        letter: "B",
        text: "4 vezes maior do que o volume original.",
        isCorrect: false,
        feedback:
          "Multiplicar por 4 acontece com a área da base (2^{2} = 4) ou se apenas o raio dobrasse. Como a altura também dobrou, multiplicamos por mais um fator 2.",
      },
      {
        letter: "C",
        text: "6 vezes maior do que o volume original.",
        isCorrect: false,
        feedback:
          "Na relação de semelhança de sólidos, o volume cresce com o cubo da razão de semelhança (k^{3}), e não com 3·k.",
      },
      {
        letter: "D",
        text: "8 vezes maior do que o volume original.",
        isCorrect: true,
        feedback:
          "Exato! Ao dobrar todas as dimensões lineares de um sólido semelhante (razão k = 2), o volume é multiplicado por k^{3} = 2^{3} = 8.",
      },
      {
        letter: "E",
        text: "16 vezes maior do que o volume original.",
        isCorrect: false,
        feedback:
          "16 seria 2^{4}; como o volume depende do quadrado do raio e da primeira potência da altura (r^{2}·h), o expoente total do fator de escala é 2 + 1 = 3.",
      },
    ],
    fullExplanation:
      "O volume de um cilindro reto é dado por V = π · r^{2} · h. Ao substituir o raio por 2r e a altura por 2h, obtemos V' = π · (2r)^{2} · (2h) = π · 4r^{2} · 2h = 8 · (π · r^{2} · h) = 8V. De forma geral, na geometria espacial, se todas as dimensões lineares de qualquer sólido são multiplicadas por uma constante k, suas áreas são multiplicadas por k^{2} e seu volume por k^{3}.",
  },

  // ==========================================================================
  // CIÊNCIAS HUMANAS E SUAS TECNOLOGIAS
  // ==========================================================================
  {
    id: "hum-01",
    edition: "#01",
    date: "2026-12-10",
    enemArea: "humanas",
    discipline: "Geografia • Climatologia Urbana",
    difficulty: "Fácil",
    statement:
      "Em grandes metrópoles brasileiras, medições térmicas revelam que bairros centrais densamente edificados registram temperaturas vários graus acima das áreas periféricas arborizadas no mesmo horário. Esse fenômeno, conhecido como ilha de calor urbana, resulta diretamente:",
    keyConcept: "Ilha de calor = baixa cobertura vegetal + asfalto/concreto + calor antrópico",
    options: [
      {
        letter: "A",
        text: "Da concentração de superfícies impermeáveis (asfalto e concreto) que absorvem e retêm calor, somada à escassez de vegetação e emissões urbanas.",
        isCorrect: true,
        feedback:
          "Correto! Materiais urbanos escuros e impermeáveis têm baixo albedo e alta retenção térmica, além da menor evapotranspiração pela falta de áreas verdes.",
      },
      {
        letter: "B",
        text: "Do buraco na camada de ozônio, que se posiciona exclusivamente sobre as capitais industriais.",
        isCorrect: false,
        feedback:
          "A redução da camada de ozônio é um fenômeno estratosférico mais intenso sobre a Antártida e está ligada à radiação UV, não às ilhas de calor urbanas.",
      },
      {
        letter: "C",
        text: "Da aproximação da superfície das grandes cidades ao núcleo terrestre devido ao peso dos arranha-céus.",
        isCorrect: false,
        feedback:
          "O calor geotérmico do interior da Terra não é alterado por edificações urbanas; a ilha de calor é um microclima gerado na baixa troposfera.",
      },
      {
        letter: "D",
        text: "Da maior incidência de chuvas convectivas nas periferias rurais, que resfriam permanentemente apenas a zona agrícola.",
        isCorrect: false,
        feedback:
          "Na verdade, o ar quente ascendente das próprias ilhas de calor favorece chuvas convectivas intensas no centro urbano; o fator primário é o uso e ocupação do solo.",
      },
      {
        letter: "E",
        text: "Da altitude naturalmente menor de todas as regiões centrais em relação às áreas rurais vizinhas.",
        isCorrect: false,
        feedback:
          "Ilhas de calor ocorrem mesmo em cidades de relevo plano ou com centros em áreas mais elevadas, pois dependem da urbanização e não da altitude.",
      },
    ],
    fullExplanation:
      "As ilhas de calor urbanas são anomalias microclimáticas provocadas pela substituição da cobertura vegetal por asfalto, concreto e telhados que absorvem grande quantidade de radiação solar e irradiam calor lentamente à noite. A redução da evapotranspiração, a verticalização (que dificulta a circulação dos ventos) e o calor liberado por veículos, indústrias e aparelhos de ar-condicionado intensificam ainda mais esse aquecimento localizado.",
  },
  {
    id: "hum-02",
    edition: "#02",
    date: "2026-12-11",
    enemArea: "humanas",
    discipline: "Filosofia • Iluminismo",
    difficulty: "Médio",
    statement:
      "Em sua célebre obra 'O Espírito das Leis' (1748), o pensador iluminista Montesquieu formulou a teoria da tripartição dos poderes em Executivo, Legislativo e Judiciário. Qual era o princípio político central defendido por essa divisão?",
    keyConcept: "Freios e contrapesos: 'só o poder freia o poder'",
    options: [
      {
        letter: "A",
        text: "Reforçar o direito divino dos reis ao delegar tarefas administrativas a juízes nomeados vitaliciamente pela Igreja.",
        isCorrect: false,
        feedback:
          "O Iluminismo criticava frontalmente o absolutismo de direito divino; Montesquieu buscava limitar o poder monárquico, não legitimá-lo teologicamente.",
      },
      {
        letter: "B",
        text: "Abolir a existência de leis escritas, substituindo-as por decisões espontâneas em assembleias populares diretas.",
        isCorrect: false,
        feedback:
          "Montesquieu valorizava profundamente a constitucionalidade e o império das leis como garantia contra o arbítrio dos governantes.",
      },
      {
        letter: "C",
        text: "Impedir o abuso de autoridade pela concentração de poder, estabelecendo mecanismos mútuos de controle entre poderes independentes.",
        isCorrect: true,
        feedback:
          "Exato! Para Montesquieu, quem detém poder tende a abusar dele; por isso, os três poderes devem ser autônomos e fiscalizar-se mutuamente.",
      },
      {
        letter: "D",
        text: "Subordinar o Poder Legislativo ao Executivo para acelerar a cobrança de tributos mercantilistas.",
        isCorrect: false,
        feedback:
          "Se o Legislativo fosse subordinado ao Executivo, haveria justamente a concentração de poder que Montesquieu considerava incompatível com a liberdade.",
      },
      {
        letter: "E",
        text: "Eliminar completamente a participação política da burguesia e manter privilégios fiscais absolutos da nobreza.",
        isCorrect: false,
        feedback:
          "Embora fosse aristocrata, Montesquieu defendeu a limitação constitucional do despotismo e influenciou diretamente as constituições liberais modernas.",
      },
    ],
    fullExplanation:
      "Montesquieu partiu da observação de que 'todo homem que tem poder é tentado a abusar dele'. Para preservar a liberdade política contra o despotismo absolutista, propôs que as funções de elaborar leis (Legislativo), executá-las (Executivo) e julgar conflitos (Judiciário) fossem exercidas por órgãos distintos, autônomos e capazes de limitar uns aos outros — o sistema de freios e contrapesos adotado pelas democracias constitucionais modernas.",
  },
  {
    id: "hum-03",
    edition: "#03",
    date: "2026-12-12",
    enemArea: "humanas",
    discipline: "História • Brasil República",
    difficulty: "Médio",
    statement:
      "Em novembro de 1904, a cidade do Rio de Janeiro viveu a Revolta da Vacina. Embora a lei da vacinação obrigatória contra a varíola tenha sido o estopim, a historiografia destaca que o levante popular expressou também uma reação:",
    keyConcept: "Revolta da Vacina (1904) = higienismo autoritário + reforma 'Bota-Abaixo'",
    options: [
      {
        letter: "A",
        text: "Ao autoritarismo da reforma urbana ('Bota-Abaixo') que demoliu cortiços e expulsou a população pobre do centro sem diálogo ou política habitacional.",
        isCorrect: true,
        feedback:
          "Perfeito! A população já sofria com as remoções forçadas de Pereira Passos e a invasão arbitrária das casas pelas brigadas sanitárias sem esclarecimento prévio.",
      },
      {
        letter: "B",
        text: "À abolição imediata da escravidão, que havia gerado revolta entre os operários urbanos recém-chegados da Europa.",
        isCorrect: false,
        feedback:
          "A abolição ocorreu em 1888 (16 anos antes), e o conflito de 1904 foi protagonizado por trabalhadores e moradores pobres atingidos pelas reformas urbanas republicanas.",
      },
      {
        letter: "C",
        text: "À cobrança de altas taxas pelas doses da vacina, que eram vendidas exclusivamente em farmácias privadas.",
        isCorrect: false,
        feedback:
          "A vacinação promovida por Oswaldo Cruz era pública e gratuita; a revolta ligou-se à obrigatoriedade coercitiva, ao medo da desinformação e à exclusão urbana.",
      },
      {
        letter: "D",
        text: "À tentativa de militares monarquistas de impedir a industrialização das lavouras cafeeiras do Vale do Paraíba.",
        isCorrect: false,
        feedback:
          "Embora opositores políticos tentassem capitalizar o tumulto, o movimento teve base eminentemente popular urbana contra as medidas autoritárias do Estado.",
      },
      {
        letter: "E",
        text: "À proibição do voto feminino na Constituição de 1891, principal pauta das barricadas levantadas nos subúrbios cariocas.",
        isCorrect: false,
        feedback:
          "O sufrágio feminino foi uma luta importante da Primeira República, mas não constituiu o eixo motivador da Revolta da Vacina de 1904.",
      },
    ],
    fullExplanation:
      "No governo Rodrigues Alves (1902–1906), o prefeito Pereira Passos promoveu a modernização do Rio de Janeiro inspirada em Paris, demolindo cortiços e empurrando a população pobre para morros e subúrbios (o 'Bota-Abaixo'). Paralelamente, o sanitarista Oswaldo Cruz liderou o combate à febre amarela e à varíola. A imposição da vacina obrigatória — sem campanha educativa e com agentes autorizados a entrar à força nas residências — somou-se à insatisfação social acumulada, detonando a Revolta da Vacina.",
  },

  // ==========================================================================
  // LINGUAGENS, CÓDIGOS E SUAS TECNOLOGIAS
  // ==========================================================================
  {
    id: "lin-01",
    edition: "#01",
    date: "2026-12-10",
    enemArea: "linguagens",
    discipline: "Português • Funções da Linguagem",
    difficulty: "Fácil",
    statement:
      "Considere o slogan de uma campanha pública de trânsito: 'Não digite enquanto dirige. Escolha chegar bem — preserve vidas!'. De acordo com os estudos de Roman Jakobson, qual função da linguagem predomina nesse enunciado?",
    keyConcept: "Foco no receptor + verbos no imperativo = Função Conativa (Apelativa)",
    options: [
      {
        letter: "A",
        text: "Função metalinguística, pois o texto utiliza a língua para explicar as regras gramaticais do próprio código.",
        isCorrect: false,
        feedback:
          "Na função metalinguística o código fala sobre si mesmo (como em um dicionário ou poema sobre fazer poesia), o que não ocorre nesse slogan.",
      },
      {
        letter: "B",
        text: "Função emotiva (ou expressiva), pois prioriza os sentimentos íntimos do emissor em primeira pessoa.",
        isCorrect: false,
        feedback:
          "Não há foco na subjetividade do emissor em 1ª pessoa; o texto se dirige diretamente ao interlocutor para orientar sua conduta.",
      },
      {
        letter: "C",
        text: "Função fática, pois serve apenas para testar se o canal de comunicação está funcionando.",
        isCorrect: false,
        feedback:
          "A função fática testa ou mantém o contato no canal ('Alô?', 'Está me ouvindo?'). O slogan tem objetivo claro de convencimento.",
      },
      {
        letter: "D",
        text: "Função conativa (ou apelativa), pois centra-se no receptor e emprega o modo imperativo para persuadi-lo a agir.",
        isCorrect: true,
        feedback:
          "Na mosca! Verbos no imperativo ('Não digite', 'Escolha', 'preserve') buscando influenciar o comportamento do leitor caracterizam a função conativa.",
      },
      {
        letter: "E",
        text: "Função referencial pura, pois limita-se a apresentar dados estatísticos neutros sem intenção persuasiva.",
        isCorrect: false,
        feedback:
          "Embora trate de um tema real, o enunciado não é meramente informativo/neutro — ele interpela e aconselha diretamente o motorista.",
      },
    ],
    fullExplanation:
      "Segundo Roman Jakobson, cada função da linguagem corresponde à predominância de um elemento da comunicação. Em campanhas educativas e peças publicitárias, predomina a função conativa (ou apelativa), voltada para o receptor/interlocutor. Suas marcas clássicas são o uso de verbos no imperativo ('Não digite', 'Escolha', 'preserve') e vocativos, com o objetivo explícito de convencer ou induzir uma atitude.",
  },
  {
    id: "lin-02",
    edition: "#02",
    date: "2026-12-11",
    enemArea: "linguagens",
    discipline: "Português • Variação Linguística",
    difficulty: "Médio",
    statement:
      "Um falante de uma região do Brasil pronuncia 'mandioca', outro diz 'aipim' e um terceiro utiliza 'macaxeira'; igualmente, em conversas cotidianas, é comum ouvir 'a gente foi' no lugar de 'nós fomos'. Sob a ótica da Sociolinguística cobrada no ENEM, classificar usos informais ou regionais como 'erros absolutos' caracteriza:",
    keyConcept: "Adequação comunicativa vs. Preconceito linguístico",
    options: [
      {
        letter: "A",
        text: "Defesa necessária da unidade nacional, já que variações regionais impedem a compreensão entre brasileiros.",
        isCorrect: false,
        feedback:
          "A variação lexical e sintática faz parte da riqueza natural de toda língua viva e não ameaça a unidade nem a intercompreensão do português brasileiro.",
      },
      {
        letter: "B",
        text: "Preconceito linguístico, pois ignora que todas as variedades seguem sistemas próprios e que a escolha do registro depende da adequação ao contexto.",
        isCorrect: true,
        feedback:
          "Correto! A língua varia conforme região, grupo social e situação; não existe variedade 'inferior', e sim graus distintos de adequação a cada contexto.",
      },
      {
        letter: "C",
        text: "Aplicação correta da gramática histórica, porque línguas consolidadas não sofrem mudanças ao longo do tempo.",
        isCorrect: false,
        feedback:
          "Toda língua viva muda historicamente — o próprio português surgiu das transformações do latim vulgar falado no Império Romano.",
      },
      {
        letter: "D",
        text: "Exclusão legítima do vocabulário indígena, uma vez que 'macaxeira' e 'aipim' não pertencem à língua portuguesa.",
        isCorrect: false,
        feedback:
          "Palavras de origem tupi como 'mandioca', 'aipim' e 'macaxeira' estão plenamente incorporadas ao léxico oficial do português brasileiro.",
      },
      {
        letter: "E",
        text: "Prova de que a norma-padrão deve ser abandonada inclusive em redações formais e documentos jurídicos.",
        isCorrect: false,
        feedback:
          "A Sociolinguística não propõe abandonar a norma-padrão: ela defende dominá-la para contextos formais, sem estigmatizar os demais registros em situações cotidianas.",
      },
    ],
    fullExplanation:
      "A Sociolinguística demonstra que toda língua humana é heterogênea e apresenta variações geográficas (diatópicas), sociais (diastráticas), históricas (diacrônicas) e situacionais (diafásicas). Julgar uma variedade regional ou coloquial como 'errada' fora da análise de contexto constitui preconceito linguístico. O critério adequado é a adequação comunicativa: usar a norma-padrão em situações formais e reconhecer a legitimidade dos usos informais no cotidiano.",
  },
  {
    id: "lin-03",
    edition: "#03",
    date: "2026-12-12",
    enemArea: "linguagens",
    discipline: "Literatura • Modernismo Brasileiro",
    difficulty: "Médio",
    statement:
      "Realizada em fevereiro de 1922 no Theatro Municipal de São Paulo, a Semana de Arte Moderna inaugurou a primeira fase do Modernismo no Brasil. Qual conjunto de propostas sintetiza a ruptura promovida por esse movimento frente ao Parnasianismo vigente?",
    keyConcept: "Modernismo (1ª fase) = verso livre + linguagem coloquial + identidade nacional crítica",
    options: [
      {
        letter: "A",
        text: "Retorno rigoroso aos sonetos decassílabos, ao vocabulário raro e à idealização da Antiguidade Clássica.",
        isCorrect: false,
        feedback:
          "Essas eram justamente as características do Parnasianismo ('arte pela arte') que os modernistas combateram com ironia e irreverência.",
      },
      {
        letter: "B",
        text: "Cópia fiel e passiva dos modelos acadêmicos europeus, rejeitando qualquer tema ligado à cultura popular brasileira.",
        isCorrect: false,
        feedback:
          "Os modernistas dialogaram com as vanguardas europeias, mas propuseram a 'antropofagia' cultural: deglutir influências externas para criar arte autenticamente brasileira.",
      },
      {
        letter: "C",
        text: "Liberdade formal (como o verso livre), aproximação com a fala brasileira cotidiana e incorporação crítica das vanguardas para repensar a identidade nacional.",
        isCorrect: true,
        feedback:
          "Brilhante! A primeira geração modernista ('fase heroica') demoliu a rigidez acadêmica, valorizou a fala brasileira e buscou uma expressão nacional moderna.",
      },
      {
        letter: "D",
        text: "Exclusividade do romance regionalista de denúncia da seca nordestina, abandonando completamente a poesia e as artes plásticas.",
        isCorrect: false,
        feedback:
          "O romance regionalista de denúncia social marca sobretudo a segunda fase (geração de 1930); a Semana de 22 reuniu poesia, música, pintura e escultura.",
      },
      {
        letter: "E",
        text: "Submissão completa da literatura ao subjetivismo ultrarromântico e ao escapismo melancólico do século XIX.",
        isCorrect: false,
        feedback:
          "O escapismo melancólico pertence à segunda geração do Romantismo; o Modernismo de 22 privilegiou o humor, o cotidiano urbano e a crítica bem-humorada.",
      },
    ],
    fullExplanation:
      "A Semana de Arte Moderna de 1922 (com nomes como Mário de Andrade, Oswald de Andrade, Anita Malfatti, Tarsila do Amaral e Villa-Lobos) confrontou o academicismo parnasiano. Suas marcas principais foram a liberdade estética (verso livre e branco), a incorporação da língua falada no Brasil, o uso da paródia e do humor, e a síntese criativa entre vanguardas europeias e raízes culturais brasileiras.",
  },
];

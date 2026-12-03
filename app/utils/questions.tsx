import { DailyQuestion } from "../types/question";

export const DAILY_QUESTIONS: DailyQuestion[] = [
    {
        id: "q-01",
        edition: "#01",
        date: "2026-12-03",
        area: "Mecânica",
        difficulty: "Médio",
        statement:
            "A Estação Espacial Internacional (ISS) orbita a Terra a cerca de 400 km de altitude, onde a aceleração da gravidade terrestre ainda vale g ≈ 8,7 m/s^{2} (cerca de 89% do valor na superfície). Ainda assim, os astronautas flutuam livremente em seu interior. Qual é a explicação física correta para esse fenômeno?",
        keyFormula: "F_{g} = m · v^{2} / R   ⇒   N = 0",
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
        id: "q-02",
        edition: "#02",
        date: "2026-12-04",
        area: "Termodinâmica",
        difficulty: "Fácil",
        statement:
            "Em uma sala climatizada a exatamente 22 °C, um bloco de alumínio e um bloco de madeira permanecem lado a lado por várias horas. Ao encostar uma mão em cada bloco, o alumínio parece nitidamente mais frio do que a madeira. Isso ocorre porque:",
        keyFormula: "Φ = ΔQ / Δt = k · A · (ΔT / L)",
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
        id: "q-03",
        edition: "#03",
        date: "2026-12-05",
        area: "Eletromagnetismo",
        difficulty: "Médio",
        statement:
            "Duas lâmpadas incandescentes idênticas, cada uma com resistência constante R = 12 Ω, estão ligadas em paralelo a uma fonte ideal de tensão U = 12 V. Se uma das lâmpadas queimar (abrindo seu ramo do circuito), o que acontece com a corrente elétrica e o brilho da lâmpada restante?",
        keyFormula: "I = U / R = 1 A   •   P = U^{2} / R = 12 W",
        options: [
            {
                letter: "A",
                text: "A corrente nela dobra para 2 A e seu brilho aumenta, pois toda a corrente da fonte passa a ir só para ela.",
                isCorrect: false,
                feedback:
                    "Uma fonte ideal mantém a tensão U = 12 V constante, não a corrente total. Quando um ramo abre, a corrente total fornecida pela fonte cai de 2 A para 1 A.",
            },
            {
                letter: "B",
                text: "A corrente nela cai pela metade (0,5 A) e seu brilho diminui drasticamente.",
                isCorrect: false,
                feedback:
                    "A diferença de potencial sobre a lâmpada intacta continua sendo U = 12 V e sua resistência segue 12 Ω; nada reduz a corrente em seu ramo.",
            },
            {
                letter: "C",
                text: "Ela também se apaga imediatamente, porque o circuito elétrico foi interrompido.",
                isCorrect: false,
                feedback:
                    "Isso ocorreria em uma associação em série. Em paralelo, cada lâmpada possui um caminho fechado independente ligado diretamente à fonte.",
            },
            {
                letter: "D",
                text: "A corrente nela permanece igual a 1 A e seu brilho não se altera.",
                isCorrect: true,
                feedback:
                    "Na mosca! Em paralelo com uma fonte ideal, os ramos são independentes: U = 12 V, I = 1 A e P = 12 W permanecem inalterados.",
            },
            {
                letter: "E",
                text: "A corrente nela permanece 1 A, mas seu brilho dobra porque a resistência equivalente do circuito dobrou.",
                isCorrect: false,
                feedback:
                    "O brilho depende da potência dissipada na própria lâmpada (P = R·I^{2}). Se R e I nela não mudam, a potência luminosa permanece idêntica.",
            },
        ],
        fullExplanation:
            "Com as duas lâmpadas ligadas em paralelo à fonte ideal de 12 V, a resistência equivalente inicial é R_{eq} = 6 Ω e a fonte fornece I_{total} = 2 A (1 A para cada ramo). Quando uma lâmpada queima, R_{eq} passa a 12 Ω e a fonte reduz sua entrega para I_{total} = 1 A. Na lâmpada intacta, porém, a tensão continua sendo exatamente U = 12 V; logo, I = U/R = 12/12 = 1 A e a potência P = U^{2}/R = 12 W não mudam — razão pela qual instalações residenciais são ligadas em paralelo.",
    },
    {
        id: "q-04",
        edition: "#04",
        date: "2026-12-06",
        area: "Óptica",
        difficulty: "Médio",
        statement:
            "Em um dia sem nuvens, o céu parece azul ao meio-dia, mas ganha tons alaranjados e avermelhados no pôr do sol. Qual princípio físico explica simultaneamente essas duas cores?",
        keyFormula: "I_{espalhada} ∝ λ^{-4}   (Espalhamento de Rayleigh)",
        options: [
            {
                letter: "A",
                text: "O efeito Doppler desloca a luz solar para o azul ao meio-dia e para o vermelho quando a Terra gira no entardecer.",
                isCorrect: false,
                feedback:
                    "A velocidade de rotação da Terra (~465 m/s) é minúscula perto da velocidade da luz (c ≈ 3×10^{8} m/s), gerando um desvio Doppler invisível a olho nu.",
            },
            {
                letter: "B",
                text: "Os oceanos refletem sua cor azul para a atmosfera durante o dia, enquanto a poeira do solo avermelha o horizonte à tarde.",
                isCorrect: false,
                feedback:
                    "O céu é igualmente azul sobre desertos a milhares de quilômetros do oceano; na verdade, a superfície do mar reflete em grande parte a cor do céu.",
            },
            {
                letter: "C",
                text: "As moléculas da atmosfera espalham muito mais intensamente comprimentos de onda curtos (azul) do que longos (vermelho).",
                isCorrect: true,
                feedback:
                    "Correto! Pelo espalhamento de Rayleigh (I ∝ λ^{-4}), o azul se espalha pelo céu inteiro e, no pôr do sol, sobra o vermelho no feixe direto.",
            },
            {
                letter: "D",
                text: "A camada de ozônio emite luz azul por fluorescência quando aquecida pela radiação solar direta.",
                isCorrect: false,
                feedback:
                    "O ozônio absorve radiação ultravioleta, mas a cor azul diurna resulta do espalhamento elástico da luz visível por moléculas de N_{2} e O_{2}, não de fluorescência.",
            },
            {
                letter: "E",
                text: "A refração atmosférica funciona como um prisma, separando o azul no topo do céu e o vermelho próximo ao solo.",
                isCorrect: false,
                feedback:
                    "A refração atmosférica desvia ligeiramente a posição aparente do Sol no horizonte, mas não gera o azul difuso distribuído por toda a abóbada celeste.",
            },
        ],
        fullExplanation:
            "A luz branca do Sol reúne todos os comprimentos de onda do espectro visível. Ao atravessar a atmosfera, moléculas de N_{2} e O_{2} (muito menores que o comprimento de onda λ da luz) provocam o Espalhamento de Rayleigh, cuja intensidade é inversamente proporcional à quarta potência de λ (I ∝ λ^{-4}). Assim, a luz azul (λ ≈ 450 nm) é espalhada cerca de 5 a 6 vezes mais que a vermelha (λ ≈ 700 nm), tingindo o céu ao meio-dia. No pôr do sol, a luz cruza uma camada atmosférica bem mais espessa: quase todo o azul é desviado antes de chegar aos nossos olhos, deixando predominar os tons alaranjados e vermelhos.",
    },
    {
        id: "q-05",
        edition: "#05",
        date: "2026-12-07",
        area: "Física Moderna",
        difficulty: "Desafiador",
        statement:
            "Em um experimento de efeito fotoelétrico, um feixe de luz vermelha incide sobre uma placa metálica limpa e não arranca nenhum elétron, pois sua frequência está abaixo da frequência de corte f_{0} do metal. O que ocorrerá se aumentarmos em 10 vezes a intensidade (brilho) desse mesmo feixe vermelho?",
        keyFormula: "E_{fóton} = h · f   •   E_{c,máx} = h · f − Φ",
        options: [
            {
                letter: "A",
                text: "Elétrons passarão a ser ejetados com energia cinética 10 vezes maior.",
                isCorrect: false,
                feedback:
                    "A energia cinética máxima dos fotoelétrons depende apenas da frequência f da luz (E_{c,máx} = h·f − Φ), e não da intensidade do feixe.",
            },
            {
                letter: "B",
                text: "Elétrons serão ejetados após alguns segundos, assim que acumularem energia térmica e luminosa suficiente.",
                isCorrect: false,
                feedback:
                    "Essa era a previsão clássica ondulatória que falhou nos experimentos! Na interação quântica, cada elétron absorve um único fóton de energia discreta E = h·f.",
            },
            {
                letter: "C",
                text: "A frequência dos fótons aumentará proporcionalmente ao brilho, ultrapassando a frequência de corte f_{0}.",
                isCorrect: false,
                feedback:
                    "Aumentar a intensidade eleva o número de fótons emitidos por segundo, mas não muda a cor nem a frequência f individual de cada fóton.",
            },
            {
                letter: "D",
                text: "Apenas os elétrons das camadas mais internas do metal serão arrancados pela pressão de radiação.",
                isCorrect: false,
                feedback:
                    "Elétrons mais internos possuem energia de ligação ainda maior que a função trabalho Φ da superfície, sendo ainda mais difíceis de remover.",
            },
            {
                letter: "E",
                text: "Continuará não havendo ejeção de elétrons, pois cada fóton individual ainda possui energia menor que a função trabalho Φ.",
                isCorrect: true,
                feedback:
                    "Brilhante! Aumentar a intensidade envia 10× mais fótons por segundo, mas como cada fóton tem E = h·f < Φ, nenhum consegue arrancar um elétron.",
            },
        ],
        fullExplanation:
            "Em 1905, Albert Einstein explicou o efeito fotoelétrico propondo que a luz é quantizada em pacotes discretos de energia — os fótons — cada um com energia E = h·f (onde h é a constante de Planck). Para arrancar um elétron da superfície metálica, um único fóton precisa entregar energia no mínimo igual à função trabalho Φ do metal (h·f ≥ Φ, ou f ≥ f_{0}). Multiplicar a intensidade por 10 apenas envia 10 vezes mais fótons vermelhos por segundo, mas todos continuam abaixo do limiar energético. Para iniciar a ejeção, seria necessário aumentar a frequência da luz (por exemplo, usando luz azul ou ultravioleta).",
    },
];
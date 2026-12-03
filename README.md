<<<<<<< HEAD
⚛️ Física Diária (Protótipo)

Um jogo diário de perguntas e raciocínio lógico em Física com mecânica de eliminação progressiva, feedback pedagógico imediato e compartilhamento social — inspirado na experiência do Termo / Wordle.

🎯 Visão Geral do Projeto

O Física Diária transforma o estudo e a divulgação da Física em um hábito diário rápido e engajador. Todos os dias, uma nova questão conceitual ou de raciocínio físico é disponibilizada para todos os jogadores simultaneamente.

Diferente de quizzes tradicionais onde o erro apenas encerra a tentativa, o jogo utiliza distratores comentados: ao escolher uma alternativa incorreta, o jogador recebe uma micro-explicação imediata sobre por que aquela opção está errada antes de tentar novamente entre as alternativas restantes.

✨ Principais Funcionalidades

Desafio Único Diário: Uma questão curada por dia abrangendo diferentes áreas (Mecânica, Termodinâmica, Óptica, Eletromagnetismo e Física Moderna).

Múltipla Escolha com Eliminação (A–E): 5 alternativas por questão. Alternativas incorretas são bloqueadas e revelam dicas pedagógicas curtas.

Pontuação por Eficiência: O desempenho do jogador é medido pelo número de tentativas até encontrar a resposta correta (1/5 a 5/5).

Resolução Comentada: Ao concluir o desafio do dia, o jogador tem acesso à explicação física completa do fenômeno abordado.

Estatísticas Locais (localStorage): Acompanhamento de partidas jogadas, taxa de acerto de primeira, sequência atual (streak) e distribuição de tentativas.

Compartilhamento Social sem Spoilers: Geração automática de resumo visual em emojis para compartilhar resultados em redes sociais e grupos de estudo:

⚛️ Física Diária #01 — Acertei de 2ª!
🟥🟩⬜⬜⬜
Jogue em: [link-do-projeto]


🛠️ Stack Tecnológica (Protótipo)

Front-end: React (Hooks & Functional Components)

Estilização: Tailwind CSS (Dark Mode minimalista e responsivo)

Ícones: Lucide React

Persistência de Dados (MVP): localStorage do navegador

Formatação Matemática: Suporte a símbolos físicos e notação científica

🗂️ Estrutura de Dados das Questões

Cada desafio diário segue o seguinte esquema JSON para facilitar a manutenção e futura integração com um banco de dados ou CMS:

{
  "id": 1,
  "edition": "#01",
  "date": "2026-12-03",
  "area": "Mecânica",
  "difficulty": "Médio",
  "statement": "Enunciado completo da questão de Física...",
  "options": [
    {
      "letter": "A",
      "text": "Texto da alternativa A",
      "isCorrect": false,
      "feedback": "Micro-explicação pedagógica do porquê esta alternativa está incorreta."
    },
    {
      "letter": "B",
      "text": "Texto da alternativa B",
      "isCorrect": true,
      "feedback": "Correto! Explicação breve da confirmação."
    }
  ],
  "fullExplanation": "Resolução detalhada contextualizando as leis e princípios físicos envolvidos na questão."
}


🚀 Como Rodar Localmente

Clone o repositório:

git clone https://github.com/seu-usuario/fisica-diaria.git
cd fisica-diaria


Instale as dependências:

npm install


Inicie o servidor de desenvolvimento:

npm run dev


Acesse http://localhost:3000 no seu navegador.

🗺️ Roadmap de Evolução

[x] Definição da mecânica de jogo e design pedagógico

[ ] v0.1 (Protótipo): Interface funcional com 5 questões mockadas, sistema de tentativas, estatísticas locais e modo desenvolvedor.

[ ] v0.2 (Conteúdo & LaTeX): Integração com KaTeX para renderização avançada de equações e banco inicial com 30 questões diárias.

[ ] v0.3 (Back-end & Sincronização): Rotação automática de questões via API/Edge Functions baseada no fuso horário e ranking opcional entre turmas.

[ ] v1.0 (Lançamento Público): PWA (instalável no celular), notificações diárias e modo arquivo para jogar edições anteriores.

🤝 Contribuição e Curadoria de Questões

Sugestões de novas questões, melhorias na interface ou correções conceituais são muito bem-vindas! Abra uma Issue ou envie um Pull Request seguindo o modelo de estrutura JSON acima.

Desenvolvido por Estevão • Projeto voltado para educação e divulgação científica em Física.
=======
This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
>>>>>>> eeed303 (docs: adiciona README inicial do projeto)

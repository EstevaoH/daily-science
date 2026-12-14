# 🎓 ENEM Diário

Plataforma educativa de desafios diários para o **ENEM**, inspirada no ritmo, na estética minimalista em *dark mode* e no engajamento social do **Termo / Wordle**.

Todos os dias, o estudante enfrenta **4 questões objetivas oficiais do ENEM** (uma por área do conhecimento) e uma **proposta de Redação dissertativo-argumentativa** corrigida por inteligência artificial segundo a Matriz de Referência oficial do INEP.

---

## ✨ Principais Funcionalidades

### 📚 4 Áreas Temáticas Oficiais do ENEM
- **Ciências da Natureza** (Física, Química e Biologia)
- **Matemática** e suas Tecnologias
- **Ciências Humanas** (História, Geografia, Filosofia e Sociologia)
- **Linguagens**, Códigos e suas Tecnologias

### 🎯 Mecânica de Jogo (Estilo Termo)
- **5 alternativas (`A`–`E`) com limite de 4 tentativas:** acertar de 1ª garante pontuação máxima (*Nota 1000 — 100 pts*).
- **Feedback imediato e eliminação progressiva:** alternativas incorretas são bloqueadas e revelam feedback educativo; ao esgotar as 4 tentativas, o gabarito correto é revelado automaticamente.
- **Questões oficiais via API (`api.enem.dev`):** seleção diária determinística a partir das provas do ENEM (2017–2023), com suporte a imagens originais das provas/alternativas, cache no servidor e *fallback* automático para banco local caso a API esteja indisponível.
- **Atalhos de teclado:** teclas `A`–`E` (ou `1`–`5`) para responder e `Esc` para fechar modais.

### ✍️ Aba de Redação ENEM com Correção por IA
- **Banco com 150 temas** organizados em **8 eixos temáticos** (`app/utils/temas.json`), com tema do dia automático, filtro por eixo, sorteio de temas e opção de **Tema livre**.
- **Textos motivadores** expansíveis e editor com salvamento automático de rascunho no `localStorage`, além de **upload de PDF ou imagem** (foto/print da redação manuscrita ou digitalizada, até 8 MB) com extração/transcrição automática.
- **Métricas em tempo real:** contagem de palavras, parágrafos e estimativa de linhas na folha oficial do ENEM (`~linhas/30`).
- **Avaliação nas 5 Competências do ENEM (0 a 1000):** integração com API compatível com OpenAI (`/v1/chat/completions` — FreeAI), retornando:
  - Nota total (`0`–`1000`) e notas individuais (`0, 40, 80, 120, 160, 200`) para **C1, C2, C3, C4 e C5**.
  - **Checklist dos 5 elementos da Proposta de Intervenção (C5):** Agente, Ação, Meio/Modo, Finalidade e Detalhamento.
  - Parecer geral, pontos fortes e sugestões práticas para subir a nota.

### 📊 Estatísticas, Track de Dias & Compartilhamento
- **Track de Dias (Frequência Diária):** faixa semanal dos últimos 7 dias na tela principal e **heatmap interativo de 28 dias** no modal de Estatísticas (com sequência de dias ativos, recorde e detalhes por dia).
- **Estatísticas Globais + Filtro por Área:** jogos disputados, taxa de acerto de 1ª, sequência, recorde e distribuição de tentativas (`1ª`, `2ª`, `3ª`, `4ª` e `Errou`).
- **Compartilhamento sem spoilers** pronto para WhatsApp e X:

```text
ENEM Diário #01 (Ciências da Natureza) - Acertei de 2ª! 🟥🟩⬜⬜
🎓 Ótimo desempenho (80 pts) • ENEM 2022 • Q.114
```

```text
ENEM Diário #01 (Redação) — 880/1000 ✍️
C1: 160 | C2: 200 | C3: 160 | C4: 160 | C5: 200
```

### 🛠️ Modo Desenvolvedor (`/dev`)
Rota dedicada para testes e curadoria sem poluir a tela principal (`/`):
- Alternar entre edições (`#01`, `#02`, `#03`) e filtrar o ano da prova (`Auto` ou `2017`–`2023`).
- **Sortear API:** puxa um novo conjunto de 4 questões reais da `api.enem.dev`.
- **Preencher exemplo (Dev):** insere uma redação completa na aba de Redação para testar a correção da IA em 1 clique.
- **Simular dias:** popula histórico fictício no Track de Dias para testar o calendário de 7 e 28 dias.
- **Refazer atual** e **Resetar localStorage**.

---

## 🛠️ Stack Tecnológica

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router + Route Handlers + Turbopack)
- **Biblioteca de UI:** [React 19](https://react.dev/) + TypeScript
- **Estilização:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Ícones:** [Lucide React](https://lucide.dev/)
- **Persistência local:** `localStorage` via `useSyncExternalStore`
- **Integrações externas:**
  - [ENEM API (`api.enem.dev`)](https://docs.enem.dev/) — Questões oficiais de provas anteriores do ENEM
  - [FreeAI API](https://www.freeai.com/#api) (padrão OpenAI `/v1/chat/completions`) — Avaliação automatizada das redações

---

## 🗂️ Estrutura do Projeto

```text
├── app/
│   ├── api/
│   │   ├── enem/route.ts         # Proxy + cache das questões oficiais da api.enem.dev
│   │   └── redacao/route.ts      # Avaliação de redações via IA nos critérios do ENEM
│   ├── dev/page.tsx              # Rota do Modo Desenvolvedor (/dev)
│   ├── types/
│   │   ├── question.tsx          # Tipos das questões objetivas e áreas do ENEM
│   │   └── essay.tsx             # Tipos da redação e das 5 competências do INEP
│   ├── utils/
│   │   ├── questions.tsx         # Banco local de fallback (12 questões em 4 áreas)
│   │   ├── temas.json            # Base com 150 temas de redação em 8 eixos temáticos
│   │   └── essayPrompts.tsx      # Gerador de propostas diárias a partir do temas.json
│   ├── globals.css               # Estilos globais e micro-animações
│   ├── layout.tsx                # Layout raiz, fontes e metadados
│   └── page.tsx                  # Rota principal do jogo (/)
└── components/
    ├── FisicaDiaria.tsx          # Componente principal (abas ENEM, quiz, track e modais)
    └── RedacaoEnem.tsx           # Editor e relatório de correção da aba de Redação
```

---

## 🚀 Como Rodar Localmente

### Pré-requisitos
- Node.js 20+
- npm (ou pnpm/yarn)

### 1. Instale as dependências
```bash
npm install
```

### 2. (Opcional) Configure variáveis de ambiente para a API de IA
A correção de redações funciona sem chave usando o endpoint gratuito padrão. Caso queira utilizar uma chave ou modelo específico da FreeAI (ou outro provedor compatível com OpenAI), crie um arquivo `.env.local` na raiz do projeto:

```env
FREEAI_API_KEY=sk-free-sua-chave-aqui
FREEAI_API_URL=https://api.free.ai/v1/chat/completions
FREEAI_MODEL=qwen7b
```

### 3. Inicie o servidor de desenvolvimento
```bash
npm run dev
```

Acesse no navegador:
- **Versão do jogador:** `http://localhost:3000`
- **Modo Desenvolvedor:** `http://localhost:3000/dev`

### Scripts disponíveis
```bash
npm run dev    # Servidor local com Turbopack
npm run build  # Build de produção
npm run start  # Inicia o build de produção
npm run lint   # Verificação ESLint
```

---

## 🗺️ Roadmap

- [x] Mecânica de jogo diário com 4 tentativas, feedback por alternativa e animações
- [x] Expansão para as 4 áreas temáticas oficiais do ENEM + estatísticas globais e por área
- [x] Integração com a API oficial do ENEM (`api.enem.dev`) com suporte a imagens e fallback offline
- [x] Track de dias (faixa semanal + heatmap interativo de 28 dias)
- [x] Aba de Redação ENEM com 150 temas (`temas.json`) e correção por IA nas 5 competências
- [x] Rota dedicada de Modo Desenvolvedor (`/dev`)
- [ ] Compartilhamento unificado do dia completo (4 áreas + Redação)
- [x] Zoom/lightbox para imagens e gráficos das questões oficiais e fotos de redação
- [ ] Caderno de erros e modo revisão (`/revisao`)
- [ ] Autenticação e sincronização na nuvem (histórico entre dispositivos)

---

Desenvolvido por **Estevão** • Projeto educativo voltado para preparação diária e gamificada para o ENEM.

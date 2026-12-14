export interface MotivatingText {
  title: string;
  source: string;
  content: string;
}

export interface EssayPrompt {
  id: string;
  themeNumber?: number;
  totalThemes?: number;
  edition: string;
  axis: string;
  theme: string;
  motivatingTexts: MotivatingText[];
  sampleEssay: {
    title: string;
    content: string;
  };
}

export type CompetencyNumber = 1 | 2 | 3 | 4 | 5;

export interface CompetencyEvaluation {
  number: CompetencyNumber;
  name: string;
  score: number; // 0, 40, 80, 120, 160, 200
  feedback: string;
}

export interface InterventionElements {
  agente: boolean;
  acao: boolean;
  meio: boolean;
  finalidade: boolean;
  detalhamento: boolean;
}

export interface EssayEvaluation {
  totalScore: number; // 0..1000
  competencies: [
    CompetencyEvaluation,
    CompetencyEvaluation,
    CompetencyEvaluation,
    CompetencyEvaluation,
    CompetencyEvaluation
  ];
  summary: string;
  strengths: string[];
  improvements: string[];
  interventionElements: InterventionElements;
  zeroReason: string | null;
  evaluatedAt: string;
  modelUsed?: string;
  transcribedText?: string | null;
  sourceFileName?: string | null;
}

export interface SavedEssayState {
  title: string;
  text: string;
  customTheme?: string;
  evaluation?: EssayEvaluation | null;
}

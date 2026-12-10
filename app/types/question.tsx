export type OptionLetter = "A" | "B" | "C" | "D" | "E";

export type EnemArea = "natureza" | "matematica" | "humanas" | "linguagens";

export type Difficulty = "Fácil" | "Médio" | "Desafiador";

export interface QuestionOption {
  letter: OptionLetter;
  text: string;
  image?: string | null;
  isCorrect: boolean;
  feedback: string;
}

export interface QuestionSource {
  year: number;
  index: number;
  title: string;
  isFromApi: boolean;
}

export interface DailyQuestion {
  id: string;
  edition: string;
  date: string;
  enemArea: EnemArea;
  discipline: string;
  difficulty: Difficulty;
  statement: string;
  command?: string;
  images?: string[];
  keyConcept: string;
  options: [
    QuestionOption,
    QuestionOption,
    QuestionOption,
    QuestionOption,
    QuestionOption
  ];
  fullExplanation: string;
  source?: QuestionSource;
}

export interface QuestionProgress {
  attempts: OptionLetter[];
  solved: boolean;
  solvedAt?: string;
}

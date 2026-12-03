export type OptionLetter = "A" | "B" | "C" | "D" | "E";

export type PhysicsArea =
    | "Mecânica"
    | "Termodinâmica"
    | "Eletromagnetismo"
    | "Óptica"
    | "Física Moderna";

export type Difficulty = "Fácil" | "Médio" | "Desafiador";

export interface QuestionOption {
    letter: OptionLetter;
    text: string;
    isCorrect: boolean;
    feedback: string;
}

export interface DailyQuestion {
    id: string;
    edition: string;
    date: string;
    area: PhysicsArea;
    difficulty: Difficulty;
    statement: string;
    keyFormula: string;
    options: [
        QuestionOption,
        QuestionOption,
        QuestionOption,
        QuestionOption,
        QuestionOption
    ];
    fullExplanation: string;
}

export interface QuestionProgress {
    attempts: OptionLetter[];
    solved: boolean;
    solvedAt?: string;
}
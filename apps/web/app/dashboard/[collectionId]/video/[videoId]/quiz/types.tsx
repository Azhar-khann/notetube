export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type choice = {
  choiceIndex: number
  choice: string
}
 

export type Question = {
  id: number;
  question: string;
  choices: choice[];
  correctAnswer: number;
  userAnswer: number | null
};

export type quiz = {
  isSubmitted : boolean
  score: number
  questions: Question[]
  difficulty: Difficulty; 
}

export type QuestionAnswers = {
  [key: number]: number | null;
}


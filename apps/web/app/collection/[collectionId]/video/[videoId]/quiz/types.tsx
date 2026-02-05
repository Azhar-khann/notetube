export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Choice {
  choiceIndex: number;
  choice: string;
}

export interface Question {
  id: number;
  question: string;
  choices: Choice[];
  correctAnswer?: number; // Optional - only present after submission
  userAnswer: number | null;
}

export interface QuizTopic {
  name: string;
  questions: Question[];
}

export interface Quiz {
  title: string;
  isSubmitted: boolean;
  score: number;
  topics: QuizTopic[];
}

export interface QuestionAnswers {
  [questionId: number]: number;
}

export interface SubmitQuizRequest {
  answers: QuestionAnswers;
}

export interface SubmitQuizResponse {
  quiz: Quiz;
}
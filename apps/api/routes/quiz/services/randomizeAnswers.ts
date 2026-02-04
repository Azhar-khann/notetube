import type { QuestionWithCorrectAnswer } from '../types';

/**
 * Randomize answer positions using Fisher-Yates shuffle
 * Prevents predictable quiz patterns where correct answer is always in the same position
 *
 * Based on commit e9f8e58: "add answer randomization to prevent predictable quiz patterns"
 *
 * @param question Question with correct answer
 * @returns Question with shuffled choices and updated correctAnswer index
 */
export function randomizeAnswerPositions(
  question: QuestionWithCorrectAnswer
): QuestionWithCorrectAnswer {
  // Get the correct answer text before shuffling
  const correctAnswerText = question.choices[question.correctAnswer].choice;

  // Extract choice texts for shuffling
  const choiceTexts = question.choices.map((c) => c.choice);

  // Fisher-Yates shuffle algorithm
  for (let i = choiceTexts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [choiceTexts[i], choiceTexts[j]] = [choiceTexts[j], choiceTexts[i]];
  }

  // Find new position of correct answer after shuffle
  const newCorrectIndex = choiceTexts.findIndex((text) => text === correctAnswerText);

  // Rebuild choices array with new indices
  const shuffledChoices = choiceTexts.map((text, idx) => ({
    choiceIndex: idx,
    choice: text
  }));

  return {
    ...question,
    choices: shuffledChoices,
    correctAnswer: newCorrectIndex
  };
}

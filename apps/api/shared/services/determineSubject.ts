import { z } from 'zod';
import { generateStructured } from '../../lib/llm';

// Define the 6 allowed subjects
const ALLOWED_SUBJECTS = [
  'Mathematics',
  'Science',
  'Computer Science',
  'Engineering',
  'Humanities',
  'Social Science'
] as const;

export type Subject = typeof ALLOWED_SUBJECTS[number];

/** Structured output for subject classification (also used by subjectRecalculation). */
export const SubjectSchema = z.object({ subject: z.enum(ALLOWED_SUBJECTS) });

/**
 * Uses LLM to determine the most appropriate subject for a collection
 * based on its title and description
 */
export async function determineSubject(
  title: string,
  description: string
): Promise<Subject> {

  const prompt = `You are a learning content classifier. Your task is to classify a collection into ONE of these subjects:

1. Mathematics
2. Science
3. Computer Science
4. Engineering
5. Humanities
6. Social Science

Collection Information:
Title: "${title}"
Description: "${description}"

Instructions:
- Analyze the title and description
- Choose the SINGLE most appropriate subject
- Respond with ONLY the subject name (exact match from the list above)
- If unclear, make your best judgment based on keywords

Your response (subject name only):`;

  try {
    // Output is constrained to the allowed subjects, so no fuzzy matching is needed
    const { subject } = await generateStructured('subject', SubjectSchema, prompt, { name: 'subject' });
    return subject;

  } catch (error) {
    console.error('Error determining subject:', error);
    // Default to Computer Science on error
    return 'Computer Science';
  }
}

import { ChatOpenAI } from "@langchain/openai";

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

/**
 * Uses LLM to determine the most appropriate subject for a collection
 * based on its title and description
 */
export async function determineSubject(
  title: string,
  description: string
): Promise<Subject> {
  const llm = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-4.1-mini',
    temperature: 0, // Deterministic output
  });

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
    const response = await llm.invoke(prompt);
    const subject = response.content.toString().trim();

    // Validate the response is one of our allowed subjects
    if (ALLOWED_SUBJECTS.includes(subject as Subject)) {
      return subject as Subject;
    }

    // Fallback: try to find a partial match
    const matchedSubject = ALLOWED_SUBJECTS.find(s =>
      subject.toLowerCase().includes(s.toLowerCase())
    );

    if (matchedSubject) {
      return matchedSubject;
    }

    // Default fallback
    console.warn(`LLM returned invalid subject: "${subject}". Defaulting to "Computer Science"`);
    return 'Computer Science';
  } catch (error) {
    console.error('Error determining subject:', error);
    // Default to Computer Science on error
    return 'Computer Science';
  }
}

import { ChatOpenAI } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { loadSummarizationChain } from "langchain/chains";
import { fetchTranscriptAsString, getVideoDurationFromTranscript } from "../lib/utils";
import { PromptTemplate } from "@langchain/core/prompts";
import json5 from "json5";

export interface Choice {
  choiceIndex: number;
  choice: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  choices: Choice[];
  correctAnswer: number;
  userAnswer: null;
}

const DIFFICULTY_GUIDELINES = {
  Beginner: {
    description: 'Start your journey with foundational concepts',
    features: [
      'Basic concept questions',
      'Clear, straightforward answers',
      'Helpful explanations',
      'Perfect for learning'
    ]
  },
  Intermediate: {
    description: 'Challenge yourself with complex scenarios',
    features: [
      'Complex scenarios',
      'Detailed problem-solving',
      'Multiple concept integration',
      'Real-world applications'
    ]
  },
  Advanced: {
    description: 'Master the concepts with expert-level challenges',
    features: [
      'Expert-level questions',
      'Advanced topic coverage',
      'Edge case scenarios',
      'Deep technical challenges'
    ]
  }
};

export async function generateMapReduceSummary(transcript: string): Promise<string> {
  const llm = new ChatOpenAI({
    modelName: "gpt-4o-mini",
    temperature: 0.7  // Increased for more detailed output
  });

  // Reduce chunk size for more focused summaries
  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 8000,
    chunkOverlap: 200
  });
  const docs = await textSplitter.createDocuments([transcript]);

  // Map prompt: Generate a summary for each transcript chunk
  const combineMapPrompt = new PromptTemplate({
    template: `You are a technical content expert analyzing video transcripts.
    TASK: Summarize the transcript chunk below by extracting its core technical concepts, details, and challenges.
    Ensure your summary is detailed and technically accurate.

    Input Text:
    {text}

    Summary:`,
    inputVariables: ["text"]
  });

  // Combine prompt: Combine all chunk summaries into one comprehensive summary
  const combinePrompt = new PromptTemplate({
    template: `You are an expert technical summarizer.
    TASK: Combine the following chunk summaries into one cohesive and detailed technical summary.
    Requirements:
    - Preserve all key technical topics and concepts.
    - Ensure technical accuracy and clarity.
    - Create a logical flow between the summarized points.

    Input Summaries:
    {text}

    Detailed Technical Summary:`,
    inputVariables: ["text"]
  });

  // Create the map-reduce chain without explicitly passing a fallback for "summaries".
  const chain = loadSummarizationChain(llm, {
    type: "map_reduce",
    verbose: false,  // Enable verbose logging for debugging
    combineMapPrompt: combineMapPrompt,
    combinePrompt: combinePrompt
  });

  // Invoke the chain with only the input documents.
  // The chain will internally generate the array of summaries for the combine step.
  const result = await chain.invoke({
    input_documents: docs
  });
  
  return result.text;
}

function getMaxQuestions(durationInMinutes: number): number {
    if (durationInMinutes <= 10) return 5;
    if (durationInMinutes <= 40) return 10;
    return 15;
} 



export async function generateQuiz(youtube_video_id: string, videoId: string, difficulty: 'Beginner' | 'Intermediate' | 'Advanced') {
    // 1. Get transcript and generate summary
    const transcript = await fetchTranscriptAsString(youtube_video_id);
    const summary = await generateMapReduceSummary(transcript);
    const videoDurationMinutes = await getVideoDurationFromTranscript({youtubeVideoId: youtube_video_id});
    const maxQuestions = getMaxQuestions(videoDurationMinutes);

    // 2. Ask LLM: What are the key technical topics and concepts in this video?
    const keyConceptsSystemPrompt = `
    You are an expert technical content summarizer. Your task is to analyze a video summary and extract a list of key technical topics and concepts that will later be used to generate quiz questions. 

    IMPORTANT:
    • Exclude generic course information or meta details such as "Course Objective", "Learning Structure", as these do not represent the educational content itself, they are specific to the video.
    • Instead, focus on technical and educational topics.

    For example, if given these sample keypoints:
      Incorrect:
      [
        "Course Objective",
        "Learning Structure",
        "Conceptual Knowledge",
        "Programming Skills",
        "Problem-Solving Focus",
        "Introduction to Python",
        "Interactive Learning Environment",
        "Coding Principles",
        "Control Flow",
        "Output Display",
        "Expressions and Operators",
        "Declarative Knowledge",
        "Imperative Knowledge",
        "Memory Management",
        "Variable Binding and Rebinding",
        "Debugging"
      ]
      
      Preferred:
      [
        "Programming Knowledge",
        "Programming Skills",
        "Problem Solving",
        "Control Flow",
        "Efficiency",
        "Basic Functions of Computers",
        "Python Constructs",
        "Code Readability and Style",
        "Error Handling",
        "Declarative Knowledge",
        "Imperative Knowledge",
        "Historical Context of Computing",
        "Basic Computer Architecture",
        "Expressions and Operators",
        "Operator Precedence",
        "Anaconda IDE"
      ]

    Return ONLY a JSON array containing exactly ${maxQuestions} strings (each string representing a key technical topic or concept relevant to generating quiz questions) with no additional explanation or markdown formatting.
    `;
    const keyConceptsUserPrompt = `
    Video Summary:
    ${summary}
    `;
    const llmConcepts = new ChatOpenAI({
        modelName: "gpt-4.1-mini"
    });
    const keyConceptsResponse = await llmConcepts.invoke([
        { role: "system", content: keyConceptsSystemPrompt },
        { role: "user", content: keyConceptsUserPrompt }
    ]);
    let keyConcepts: string[];
    try {
        keyConcepts = JSON.parse(keyConceptsResponse.content.toString());
    } catch (err) {
        throw new Error("Failed to parse key concepts from LLM response");
    }

    // 3. For each key concept, get relevant document chunks from Pinecone
    const embeddings = new OpenAIEmbeddings();
    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX!);
    const store = await PineconeStore.fromExistingIndex(embeddings, {
        pineconeIndex,
        namespace: videoId
    });

    let topicsDetails = "";
    for (const concept of keyConcepts) {
        const docs = await store.similaritySearch(concept, 2);
        const docsText = docs.map(doc => doc.pageContent).join("\n\n");
        topicsDetails += `Topic: ${concept}\nDetails: ${docsText}\n\n`;
    }

    // 4. Combine summary and key concepts details
    const finalContext = `
    Video Summary:
    ${summary}

    Key Topics and Details:
    ${topicsDetails}
    `;

    //system prompt to generate quiz according to difficulty level
    const systemPrompt = `
    You are an expert quiz generator creating educational assessments from video content.
    Your task is to generate exactly ${maxQuestions} multiple-choice questions that test deep understanding of key concepts.

    DIFFICULTY LEVEL: ${difficulty}
    ${DIFFICULTY_GUIDELINES[difficulty].description}

    QUESTION REQUIREMENTS:
    ${DIFFICULTY_GUIDELINES[difficulty].features.map(f => '• ' + f).join('\n')}

    GUIDELINES:
    • Each question must be conceptually deep and require critical reasoning.
    • Include challenging distractors appropriate to the ${difficulty} level.
    • Avoid rote memorization; focus on application and critical analysis of the technical content.
    • Questions must strictly focus on the educational and technical content of the video.
    • DO NOT generate meta questions such as:
       1. "What is the primary focus of the introductory programming course mentioned in the video?"
       2. "What the next video is gonna be about?"
       3. "What the previous video is about?"
       4. "What is the speaker's name in the video?"
    • Instead, target questions on concepts, methods, and technical details discussed in the video.
    • Follow the examples below as guidance:

    EXAMPLES:

    For Beginner level:
    1. "Which of the following best describes a variable in programming?"
       Choices: 
          0: "A storage for data values"
          1: "A fixed output value"
          2: "A type of loop structure"
          3: "None of the above"
       Correct Answer: 0

    For Intermediate level:
    2. "What is the primary advantage of using functions in programming?"
       Choices:
          0: "They allow for modular code reuse"
          1: "They increase the overall code length"
          2: "They store global variables"
          3: "They automatically debug code"
       Correct Answer: 0

    For Advanced level:
    3. "How does closure in JavaScript contribute to better module design?"
       Choices:
          0: "By allowing functions to access variables from an outer function even after that function has executed"
          1: "By enabling variable hoisting in block scopes"
          2: "By enforcing strict type-checking at runtime"
          3: "By simplifying asynchronous operations"
       Correct Answer: 0

    STRICT FORMATTING RULES:
    • Generate exactly ${maxQuestions} questions (no more, no less).
    • Each question must have exactly 4 choices indexed from 0 to 3.
    • Return ONLY raw JSON array with no markdown formatting, explanation, or extra text. The JSON must be parseable.


    Use KaTeX-compatible LaTeX for mathematical expressions:
        - Use $ for inline math
        - Use $$ for display math
        - Enforce Correct Math Delimiters
        - Correct common issues, for example:
         - Convert "\\( t_2 \\)" to "$t_2$"
         - Convert "\\[ x = y \\]" to "$$x = y$$"


    JSON RESPONSE FORMAT:
    [{
      "id": number,
      "question": string 
      "choices": [
        {
          "choiceIndex": number,
          "choice": string 
        }
      ],
      "correctAnswer": number,
      "userAnswer": null
    }]
    Important: Return only a single valid JSON object without any markdown formatting or code fences.
    `;

    const userPrompt = `
    Context for Quiz Generation:
    ${finalContext}
    Incorporate the video summary, key topics, and technical details above to generate challenging and well-structured quiz questions at the ${difficulty} level.
    `;

    // Call LLM with the updated prompts as before...
    const llmQuiz = new ChatOpenAI({
      modelName: "gpt-4.1-mini",
      temperature:0.5
    });

    const quizResponse = await llmQuiz.invoke([
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ]);

    // Parse raw JSON response
    let questions;
    try {
      questions = json5.parse(quizResponse.content.toString());
    } catch (err) {
      throw new Error("Failed to parse quiz questions from LLM response: " + err);
    }

    // Add validation and fixing of KaTeX math formatting
    const validatedQuestions = await validateAndFixQuizMath(questions);
 

    questions.forEach((q: any, idx: number) => {
      q.id = idx + 1;
      q.userAnswer = null;
    });

    return validatedQuestions;
}

// Add this new function for validation
async function validateAndFixQuizMath(questions: any[]): Promise<any[]> {
    const llmValidator = new ChatOpenAI({
      modelName: "gpt-4o-mini",
      temperature: 0.0 // Use lower temperature for more consistent formatting
    });
    
    const validationPrompt = `
    You are a quiz formatting validator. Your ONLY task is to check and fix the formatting of mathematical expressions in quiz questions.
    
    Guidelines for fixing KaTeX math:
    1. All mathematical expressions MUST use KaTeX syntax:
        - Ensure all math expressions follow KaTeX standards.
        - Use $ for inline math, e.g., $x^2$, $\sqrt{2}$, $\frac{1}{2}$
        - Use $$ for display math, e.g.:
            $$F = ma$$
            $$\frac{d}{dx}(x^2) = 2x$$
        - Use double backslashes for LaTeX commands.

    2. Common fixes needed:
    - Wrong: "x^2 + y^2 = r^2"
        Right: "$x^2 + y^2 = r^2$"
    
    - Wrong: "\\( \frac{dx}{dt} \\)"
        Right: "$\frac{dx}{dt}$"
    
    - Wrong: "$$\n\frac{1}{2}\n$$"
        Right: "$$\frac{1}{2}$$"
    
    - Wrong: "$ x + y $"  (extra spaces)
        Right: "$x + y$"
    
    DO NOT change:
    - The meaning of any question or answer
    - The correct answer designation
    - The structure of the JSON array
    

    3. RETURN ONLY:
       - The raw JSON array with the exact same structure but with fixed KaTeX formatting
       - No additional text whatsoever

    
    Quiz questions:
    ${JSON.stringify(questions, null, 2)}

    CRITICAL: Your entire response must be a valid JSON array that can be parsed directly. Do not include any text before or after the JSON.
    `;
    
    try {
      const validationResponse = await llmValidator.invoke([
        { role: "system", content: "You are a formatting specialist for educational content." },
        { role: "user", content: validationPrompt }
      ]);
      
      // Parse the validated questions
      const validatedQuestions = json5.parse(validationResponse.content.toString());
      // If parsing succeeded but didn't return an array, return original questions
    if (!Array.isArray(validatedQuestions)) {
        console.warn("Validation response was not an array, using original questions");
        return questions;
      }
      
      return validatedQuestions;
    } catch (err) {
      console.error("Error validating quiz math formatting:", err);
      // If validation fails, return the original questions
      return questions;
    }
}
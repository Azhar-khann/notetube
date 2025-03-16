import { ChatOpenAI } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { StructuredOutputParser, OutputFixingParser } from 'langchain/output_parsers';
import { z } from 'zod';
import { PromptTemplate } from '@langchain/core/prompts';

const CHUNK_SIZE = 8000;
const CHUNK_OVERLAP = 0;

interface Keypoint {
    time: string;
    title: string;
    description: string;
}

// Creates a parser that validates the output matches our Keypoint interface
const keypointParser = StructuredOutputParser.fromZodSchema(
    z.array(z.object({
        time: z.string(),
        title: z.string(),
        description: z.string(),
    }))
);

const keypointPrompt = PromptTemplate.fromTemplate(`
You are a skilled video content analyzer. Your task is to analyze the following video transcript chunk and identify the most significant moments and key insights.

Guidelines for keypoint selection:
- Focus on main topics, concepts, or theme transitions
- Include significant examples, demonstrations, or case studies
- Capture important definitions or explanations
- Note any crucial tips, warnings, or best practices
- Identify major conclusions or summary points
- Exclude redundant or minor details

For each keypoint:
- Use the exact timestamp [HH:MM:SS] from the transcript
- Write a clear, concise title (2-5 words)
- Provide a detailed description (10-25 words) that captures the core insight

Maintain chronological order and ensure each keypoint represents a distinct, valuable insight from the content.

Transcript:
{text}

{format_instructions}

Remember to focus only on the most important points that would help someone understand the key content and takeaways from this section of the video.
`);

export async function generateKeypoints(transcripts: string): Promise<Keypoint[]> {
    const llm = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini', // or the chat model of your choice
    });
    
    const textSplitter = new RecursiveCharacterTextSplitter({chunkSize: CHUNK_SIZE,chunkOverlap: CHUNK_OVERLAP});

    const chunks = await textSplitter.splitText(transcripts);
    const keypoints: Keypoint[] = [];
    
    const fixingParser = OutputFixingParser.fromLLM(llm, keypointParser);
    const formatInstructions = keypointParser.getFormatInstructions();
    const partialPrompt = await keypointPrompt.partial({ format_instructions: formatInstructions });
    
    for (const chunk of chunks) {
        const fullPrompt = await partialPrompt.format({ text: chunk });
        const response = await llm.invoke(fullPrompt);
        
        try {
            const chunkKeypoints = await fixingParser.parse(response.content.toString());
            keypoints.push(...chunkKeypoints);
        } catch (error) {
            console.error('Error parsing keypoints:', error);
            throw new Error('Failed to generate keypoints from transcript');
        }
    }
    
    return keypoints;
}
    
import { ChatOpenAI } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { fetchTranscriptAsString } from '../lib/utils';
import { ChatAnthropic } from "@langchain/anthropic";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { loadSummarizationChain } from "langchain/chains";
import { z } from "zod";

const CHUNK_SIZE = 5000;
const CHUNK_OVERLAP = 200;

interface NotesStructure {
    title: string;
    introduction: string;
    previousSubHeadings: Record<string, string>;
    currentSubHeading: {
        name: string;
        body: string;
    };
    conclusion: string;
}

interface NotesMetadata {
    title: string;
    introduction: string;
    conclusion: string;
}

const formattingGuidelines = `
    Guidelines for formatting:
    1. Use KaTeX-compatible LaTeX for all mathematical expressions:
        - Use $ for inline math
        - Use $$ for display math

    2. Make use of markdown features such as:
    - Lists with - or * for related points
    - Ensure Tables are used for structured data or for comparing concepts
    - **Bold** for emphasis
    - Blockquotes for tips and key takeaways. Blockqoutes should not be more than 50 words.
    - Code blocks with language specification
    - Use horizontal rules (---) to separate major sections
`
;


function basePrompt(formatting: string,previousSubHeadings: string,currentSubHeading: {name:string,body:string},chunk: string): string {
    return `
You are an expert content writer and educator tasked with creating comprehensive, rigorous, and well-structured notes from a video transcript. 
Your goal is to make complex concepts accessible while maintaining academic rigor. 

You will be processing the transcript chunk by chunk to generate the MAIN BODY of the notes. This involves:
    1. Creating clear, well-structured sub-headings
    2. Deciding when to create new sections or continue existing ones
    3. Writing detailed, educational content for each section
    4. Maintaining continuity between sections as if creating a cohesive learning document
    5. Maintaining academic rigor and clarity

IMPORTANT: Do not include a title, introduction, or conclusion. These will be generated separately later.


<formatting>
${formatting}
</formatting>


SUBHEADING CREATION GUIDELINES: 
    Even if slightly related to the current topic, prefer creating a new section if the chunk introduces:
        - A new methodology or technique
        - A different application of the same concept
        - A contrasting perspective or approach
        - A new example that deserves focused attention

WRITING STYLE REQUIREMENTS:
- Write in a direct academic style that focuses on the content itself
- Do not use phrases like "in this transcript," "in the video," or "the speaker mentions"
- Write as if creating a formal educational document from the lecture

For context, here are the previous sub-headings:

<previous_sub_headings>
${previousSubHeadings}
</previous_sub_headings>

The current Sub-heading is:

<current_sub_heading>
Current sub-heading name:
${currentSubHeading.name}

Current sub-heading content:
${currentSubHeading.body}
</current_sub_heading>

Now, please process the following transcript chunk:
 
<transcript_chunk>
${chunk}
</transcript_chunk>
 



IMPORTANT RESPONSE GUIDELINES:
1. If you decide to CONTINUE CURRENT Subheading:
   - Use the exact same heading name
   - DO NOT repeat any content that's already in the current section
   - Only write NEW content that builds upon what's already there
   - The system will automatically append your new content to the existing content
   - Focus exclusively on information from the current transcript chunk

2. If you decide to CREATE NEW Subheading:
   - Choose a clear, descriptive heading name
   - Write comprehensive content for this new section

3. For all responses:
   - Start the body content directly with the relevant information
   - Ensure formatting guidelines and WRITING STYLE are strictly followed
   - Use markdown features such as tables, lists, or code blocks where appropriate to enhance clarity and structure

Please provide your response in markdown format, starting with either the existing or new heading (as appropriate) as an H2 (##), followed by the content.

`; 
}
// This function generates the main body of notes from a YouTube video
export async function generateMainBody(youtubeVideoId: string): Promise<NotesStructure> {
    // Create the base model
   const baseModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4.1-mini'
    });  

   /*  const baseModel = new ChatGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_API_KEY, 
        model: 'gemini-1.5-flash-8b', 
    });  */
    
    // Define schema for section content
    const sectionSchema = z.object({
        name: z.string().describe("The sub-heading name (either new or current)"),
        body: z.string().describe("New content for this section using markdown formatting")
    }); 
    
    // Create structured output model
    const structuredModel = baseModel.withStructuredOutput(sectionSchema, {
        name: "section_content" 
    });

    const notes: NotesStructure = {
        title: '',
        introduction: '',
        previousSubHeadings: {},
        currentSubHeading: {
            name: '',
            body: '', 
        },
        conclusion: '',
    };

    const transcript = await fetchTranscriptAsString(youtubeVideoId);
    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: CHUNK_SIZE,
        chunkOverlap: CHUNK_OVERLAP,
    });

    const chunks = await textSplitter.splitText(transcript);

    for (const chunk of chunks) {
        const previousHeadings = Object.keys(notes.previousSubHeadings)
            .map(heading => `* ${heading}`)
            .join('\n');

        try {
            // Still use your basePrompt function
            const promptText = basePrompt(
                formattingGuidelines, 
                previousHeadings,  
                notes.currentSubHeading, 
                chunk
            );
            
            // Use the structured model instead of manual JSON parsing
            const result = await structuredModel.invoke(promptText);

            // Validate and fix the formatting of the body content
            //result.body = await validateAndFixFormatting(result.body);            
            
            if (!(result.name in notes.previousSubHeadings)) {
                notes.previousSubHeadings[result.name] = result.body;
                notes.currentSubHeading = {
                    name: result.name,
                    body: result.body,
                };
            } else {
                notes.previousSubHeadings[result.name] += '\n' + result.body;
                notes.currentSubHeading.body += '\n' + result.body;
            }
            
        } catch (error) { 
            console.error('Error generating section:', error);
            /* // Instead of failing completely, add a fallback section
            const fallbackName = "Content Section";
            const fallbackBody = "Content could not be generated for this section.";
            
            if (!(fallbackName in notes.previousSubHeadings)) {
                notes.previousSubHeadings[fallbackName] = fallbackBody;
            }
            notes.currentSubHeading = { name: fallbackName, body: fallbackBody }; */
        }
    }

    return notes;
}

async function generateNotesMetadata(youtube_video_id: string): Promise<NotesMetadata> {
    const baseModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini', 
    });
    
    // Define schema for metadata
    const metadataSchema = z.object({
        title: z.string().describe("A concise, descriptive title for the notes"),
        introduction: z.string().describe("The formatted introduction text with proper markdown"),
        conclusion: z.string().describe("The formatted conclusion text with proper markdown")
    });
    
    // Create structured output model
    const structuredModel = baseModel.withStructuredOutput(metadataSchema, {
        name: "notes_metadata"
    });

    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 20000,
        chunkOverlap: 200
    });
    const transcript = await fetchTranscriptAsString(youtube_video_id);
    const docs = await textSplitter.createDocuments([transcript]);

    try {
        const chain = loadSummarizationChain(baseModel, {type: "map_reduce", verbose: false});
        
        const result = await chain.invoke({input_documents: docs});
        const summary = result.text;
        
        // Create an updated prompt that works with structured output
        const promptContent = `
        You are an expert content organizer creating a title, introduction, and conclusion for technical notes.

        Based on this summary of video content:
        ${summary}

        Create:
        1. A compelling, concise title that accurately reflects the content
        2. An introduction that previews the main topics
        3. A conclusion that summarizes key takeaways

        Follow these guidelines:
        - Title: Keep it very short and descriptive,
        - Introduction: Preview main topics, set context, use formal academic style
        - Conclusion: Summarize key takeaways, make use of markdown lists, connect main concepts

        Writing Style:
        - Write in a direct, clear style
        - Avoid phrases like "in this transcript" or "the speaker mentions"
        - Focus on the content, not its source

        Use KaTeX-compatible LaTeX for mathematical expressions:
        - $ for inline math
        - $$ for display math
        `;
        
        // Get structured metadata directly
        const metadata = await structuredModel.invoke(promptContent);

        // validate content formatting if needed
        const validatedIntroduction = await validateAndFixFormatting(metadata.introduction);
        const validatedConclusion = await validateAndFixFormatting(metadata.conclusion);

        return {
            title: metadata.title,
            introduction: validatedIntroduction,
            conclusion: validatedConclusion
        };
    } catch (error) {
        console.error('Error generating metadata:', error);
        throw new Error('Failed to generate notes metadata');
    }
}

  
async function validateAndFixFormatting(content: string): Promise<string> {
    const baseModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini', 
    });
    
    // Define schema for validation results
    const validationSchema = z.object({
        isValid: z.boolean().describe("Whether the content has already properly formatted kaTeX"),
        fixedContent: z.string().describe("The content with fixed kaTeX issues")
    });
    
    // Create structured output model
    const structuredModel = baseModel.withStructuredOutput(validationSchema, {
        name: "formatting_validation"
    });

    try {
        // Create validation prompt
        const promptContent = `
        You are a formatting validator. Your only job is to Fix issues in KaTeX math expressions without changing content.

        Tasks:
        1. Fix KaTeX math expressions:
        - Ensure proper escaping of special characters
        - Convert "\\( t_2 \\)" to "$t_2$"
        - Fix common issues like missing closing $, no line breaks in math, etc.
        - Escape $ for dollar amounts (like \$5,000)
        - Use double backslashes for LaTeX commands

         - Some examples of fixing common issues are given below:  

        Wrong: \\[ F = ma \\] 
        Corrected: → $$F = ma$$

        Wrong: $E = mc^2 
        Correct: $E = mc^2$ (missing closing $)

        Wrong: 3.14159$
        Corrected: $3.14159$ (missing opening $)

        Wrong: ✗ $\\n x = y\\n$ 
        Corrected: $x = y$ (no line breaks in inline math)

        Wrong: $\\alpha + \beta$
        Corrected: $\\alpha + \\beta$ (use double backslashes for latex commands)

        Wrong: $$\\n F = ma\\n$$
        Corrected: $$F = ma$$ (no extra line breaks)

        Wrong: $x_ab$
        Corrected: $x_{ab}$ (use braces for multi-character subscripts)

        Wrong: $10 * 5$
        Corrected: $10 \\times 5$ (proper operators)

        Wrong: Annual budget of $5,000 to anywhere between $10,000 and $15,000
        Corrected: Annual budget of \$5,000 to anywhere between \$10,000 and \$15,000  (escape $ for dollar amounts)


        Content to validate:
        ${content}

        If the content has proper KaTeX, set isValid to true and return the original content.
        If you find issues, set isValid to false and return the content with fixed kaTex.
        `;

        // Get structured response
        const result = await structuredModel.invoke(promptContent);
        
        // Return fixed content if it's not valid, otherwise return original
        return result.isValid ? content : result.fixedContent;
    } catch (error) {
        console.error('Validation error:', error);
        return content; // Return original content if validation fails
    }
}

// Helper function to format notes into a string
function formatNotesToString(notes: NotesStructure): string {
    let formattedNotes = `# ${notes.title}\n\n`;
    formattedNotes += `## Introduction\n${notes.introduction}\n\n`;
    
    // Add each section with its content
    Object.entries(notes.previousSubHeadings).forEach(([heading, content]) => {
        formattedNotes += `## ${heading}\n${content}\n\n`;
    });
    
    formattedNotes += `## Conclusion\n${notes.conclusion}\n`;
    
    
    return formattedNotes

}




// Main function that orchestrates the entire process
export async function generateCompleteNotes(youtubeVideoId: string): Promise<string> {
    // Generate main body first
    const mainNotes = await generateMainBody(youtubeVideoId);
    
    // Generate metadata using the summary
    const metadata = await generateNotesMetadata(youtubeVideoId);
    
    // Combine everything into final notes
    const completeNotes = {
        ...mainNotes,
        title: metadata.title,
        introduction: metadata.introduction,
        conclusion: metadata.conclusion
    };

    // Convert to formatted string
    return formatNotesToString(completeNotes);
}






 



















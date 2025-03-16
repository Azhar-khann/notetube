    
import { ChatOpenAI } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { fetchTranscriptAsString } from '../lib/utils';
import json5 from 'json5';
import { loadSummarizationChain } from "langchain/chains";

const CHUNK_SIZE = 5000;
const CHUNK_OVERLAP = 100;

interface NotesStructure {
    title: string;
    introduction: string;
    previousSubHeadings: Record<string, string>;
    summaryOfPreviousSubHeadings: string;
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



    2. Make use of markdown features:
    - paragraphs
    - **Bold** for emphasis
    - Lists with - or * for related points
    - > Blockquotes for tips and key takeaways. Blockqoutes should not be more than 80 words.
    - Tables for structured data or for comparing concepts
    - Code blocks with language specification
    - Use horizontal rules (---) to separate major sections
    `
;

const mermaidCodeBlock = "```";
const mermaidDiagramGuidelines = `
1) Include Mermaid diagrams when they genuinely enhance understanding.
2) Avoid diagrams for simple text or when they do not add extra insight.
3) Be well-labeled and clearly map out the process or relationships described in the text.
4) Include clear node names and directed arrows indicating the flow.
5) Be integrated with a concise explanation of how the diagram ties to the written content.

Basic Rules:
   - Proper code block syntax for Mermaid diagrams
   - Use simple node names without special characters
   - Avoid spaces in node IDs (use underscore or camelCase)
   - Don't use mathematical expressions in node labels
   - Keep diagrams simple and focused

format Mermaid diagrams using the following syntax:
${mermaidCodeBlock}mermaid
// Diagram type and content here
${mermaidCodeBlock}

For example:
- For sequence diagrams:
${mermaidCodeBlock}mermaid
sequenceDiagram
    participant User
    participant System
    User->>System: Action
    System-->>User: Response
${mermaidCodeBlock}

- For flowcharts:
${mermaidCodeBlock}mermaid
flowchart LR
    A[Start] --> B{Decision}
    B -->|Yes| C[Action] 
    B -->|No| D[Other Action]
${mermaidCodeBlock}

- For state diagrams:
${mermaidCodeBlock}mermaid
stateDiagram-v2
    [*] --> State1
    State1 --> State2
    State2 --> [*]
${mermaidCodeBlock}

`;


function basePrompt(
    formatting: string,
    diagramRules: string,
    previousSubHeadings: string,
    summary: string,
    currentSubHeading: string,
    chunk: string
): string {
    const basePrompt = `
You are an expert content writer and educator tasked with creating comprehensive, easy-to-understand notes from a video transcript that is being processed chunk by chunk.
Your goal is to make complex concepts accessible while maintaining academic rigor. Your output should use rich markdown formatting to make the notes engaging and informative.

CURRENT TASK FOCUS:
You are currently working on generating the MAIN BODY of the notes. This means:
1. Creating clear, well-structured sub-headings
2. Writing detailed, educational content for each section
3. Maintaining continuity between sections
4. Building concepts progressively

(Note: Title, introduction, and conclusion will be generated separately later)


Guidelines for formatting:
${formatting}
(Critical: Pay close attention to the formatting guidelines to ensure your responses are correctly formatted)


Writing style:
- Avoid phrases like "in this transcript" or "the speaker mentions"
- Focus on the content, not its source
- Build concepts progressively


Current structure of the notes:

Title: Untitled
Introduction: 

Previous Sub-headings:
${previousSubHeadings}


Current Sub-heading: ${currentSubHeading}

conclusion:

Based on the following transcript chunk, either:
1. Generate a new sub-heading and its content if the chunk discusses a new topic, or
2. Expand the current sub-heading if the chunk continues the same topic


Transcript chunk:
${chunk}




Respond with only a valid JSON object containing exactly the following keys:
{{
    "name": The sub-heading name (either new or current),
    "body": The detailed content for this section (using rich markdown),
}}


IMPORTANT GUIDELINES FOR RESPONSES:
1. When continuing a section (new Sub-Heading: false):
   - Use exactly the same name as the current section
   - Do NOT add suffixes like "(continued)" or "(part 2)"
   - Do NOT repeat the heading name in the body content
2. When creating a new section (new Sub-Heading: true):
   - Choose a clear, concise heading name
   - Do NOT include the heading name in the body content
3. For all responses:
   - Start the body content directly with the relevant information
   - Ensure formatting guidelines are strictly followed.


Remember: Return only a single valid JSON object without any markdown formatting or code fences.
`;
return basePrompt
}

// Add this function after the basePrompt function
function metadataPromptTemplate(summary: string): string {
    const metadataPrompt = `
You are an expert content organizer tasked with creating a title, introduction, and conclusion for a set of technical notes.

CURRENT TASK:
Generate three components:
1. A compelling, concise title that accurately reflects the content
2. An introduction that previews the main topics
3. A conclusion that summarizes key takeaways

Content Guidelines:
1. Title:
   - Keep it short but descriptive, no longer than 100 words
   - Don't use unnecessary punctuation

2. Introduction:
   - Preview the main topics
   - Keep it concise
   - Set the context
   - Use a formal, academic style


3. Use KaTeX-compatible LaTeX for mathematical expressions:
   - Use $ for inline math
   - Use $$ for display math

4. Conclusion:
   - Summarize key takeaways
   - make use of markdown lists
   - Connect main concepts
   - Provide closure


5. Use Markdown features:
   - Lists with - or * for related points
   - **Bold** for key terms
   - Proper spacing and line breaks

Writing Style:
- Write in a direct, clear style
- Avoid phrases like "in this transcript" or "the speaker mentions"
- Present information as standalone facts
- Focus on the content, not its source

Content to summarize:
${summary}

Return a JSON object with exactly this structure:
{
    "title": "The concise, descriptive title",
    "introduction": "The formatted introduction text",
    "conclusion": "The formatted conclusion text"
}

Important:
- Return only the JSON object
- No additional text before or after
- No markdown fences around the response
- Ensure all math expressions are properly escaped
`;

    return metadataPrompt;
}



export async function generateMainBody(youtubeVideoId: string): Promise<NotesStructure> {
    const llm = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini',
        temperature: 0.6
    });

    const notes: NotesStructure = {
        title: '',
        introduction: '',
        previousSubHeadings: {},
        summaryOfPreviousSubHeadings: '',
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
            const fullPrompt = basePrompt(formattingGuidelines, mermaidDiagramGuidelines, previousHeadings, notes.summaryOfPreviousSubHeadings, JSON.stringify(notes.currentSubHeading), chunk);
            const response = await llm.invoke(fullPrompt);

            const result = json5.parse(response.content.toString());


            // Validate and fix the formatting of the body content
            result.body = await validateAndFixFormatting(result.body);            
            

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
            
            //notes.summaryOfPreviousSubHeadings = result.newSummary;

        } catch (error) { 
            if (error instanceof SyntaxError) {
                console.error('JSON parsing error:', error);
                throw new Error('Failed to parse LLM response as JSON');
            } else {
                console.error('Other error:', error);
                throw new Error('Failed to generate notes from transcript chunk');
            }
        }
    }

    return notes;
}

// Update the generateNotesMetadata function to use the new template
async function generateNotesMetadata(youtube_video_id: string): Promise<NotesMetadata> {
    const llm = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini',
        temperature:0.1
    });

    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 20000,
        chunkOverlap: 200
    });
    const transcript = await fetchTranscriptAsString(youtube_video_id);
    const docs = await textSplitter.createDocuments([transcript]);

    try {
        const chain = loadSummarizationChain(llm, {type: "map_reduce", verbose: false});
        
        const result = await chain.invoke({input_documents: docs});
        const summary = result.text
        const formattedPrompt = metadataPromptTemplate(summary);
        const response = await llm.invoke(formattedPrompt);
        const metadata = json5.parse(response.content.toString());

        // validate introduction and conclusion
        const validatedIntroduction = await validateAndFixFormatting(metadata.introduction);
        const validatedConclusion = await validateAndFixFormatting(metadata.conclusion);

        return {
            title: metadata.title, // Keep original title
            introduction: validatedIntroduction,
            conclusion: validatedConclusion
        };
    } catch (error) {
        console.error('Error generating metadata:', error);
        throw new Error('Failed to generate notes metadata');
    }
}


function formatValidationPromptTemplate(content: string, diagramRules: string): string {
    const formatValidationPrompt = `
  You are a formatting validator. Your sole responsibility is to fix formatting issues in KaTeX math expressions 
  and related markdown formatting. Do not change the underlying content.
  
  Your tasks:
  1. KaTeX Math Expressions: 
    - Ensure all math expressions are correctly formatted using KaTeX
    - Use proper escaping of special characters
    - Convert "\\( t_2 \\)" to "$t_2$"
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

        

  
  
  2. **Fix Markdown Formatting:**
     - Validate proper syntax for bold, italics, lists, and blockquotes.
     - Adjust line breaks and spacing for better readability.
     - Correct any broken markdown syntax.
  
  **Output Requirement:**
  Return **only** a JSON object with exactly this structure (no additional text or formatting):
  
    {
      "isValid": true or false,
      "fixedContent": "content with fixed formatting"
    }
  
  Do not include any markdown fences, backticks, or extra explanation.
  
  Content to fix:
  ${content}
  
  Important: Highly advised to take your time to ensure accuracy.
  `;
    return formatValidationPrompt;
}
  
async function validateAndFixFormatting(content: string): Promise<string> {

   
    const llm = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini', 
        temperature: 0,
    });


    try {
        // Format the prompt with the required parameters

        const formattedPrompt = formatValidationPromptTemplate(content, mermaidDiagramGuidelines);

        // Invoke LLM with the formatted prompt
        const response = await llm.invoke(formattedPrompt);

        const result = json5.parse(response.content.toString());

        if (!result.isValid) {
            return result.fixedContent;
        }
        return content;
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


























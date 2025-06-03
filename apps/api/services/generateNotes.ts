import { ChatOpenAI } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { fetchTranscriptAsString, getVideoDurationFromTranscript } from '../lib/utils';
import { loadSummarizationChain } from "langchain/chains";
import { z } from "zod";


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
    - Praragraphs 
    - Lists 
    - Ensure Tables are used for structured data or for comparing concepts
    - **Bold** for emphasis
    - Blockquotes for tips and key takeaways. Blockqoutes should not be more than 50 words.
    - Code blocks with language specification
    - Use horizontal rules (---) to separate major sections

    3.Content Structure Requirements
    - Use H2 (##) for main sub-headings
    - Use H3 (###) for subsections within each main section to organize content clearly
    - Create logical H3 subsections to break down complex topics into digestible parts
`
;


function basePrompt(formatting: string, previousSubHeadings: string, currentSubHeading: {name:string, body:string}, chunk: string): string {
    return `
# Instructions

You are an expert content writer and educator tasked with creating comprehensive, detailed, rigorous, and well-structured notes from a video transcript. 
Your goal is to make complex concepts accessible while maintaining academic rigor.

## Task Overview
Process this transcript chunk to generate part of the MAIN BODY of educational notes by:
1. Creating clear, well-structured sub-headings
2. Writing detailed and comprehensive educational content for each section
3. Deciding whether to create a new section or continue the current one
4. Maintaining continuity between sections
5. Maintaining academic rigor and clarity

## Important Constraints
- Do not include a title, introduction, or conclusion
- These will be generated separately in another step

## Formatting Guidelines
${formatting}

## Sub Heading Creation Decision Approach: 
- CREATE A NEW Sub Heading if the chunk introduces a new topic, application, concept, example or if current sub heading body is too long
- CONTINUE the current Sub Heading if it's discussing the same concept


## Writing Style Requirements
- Write in a direct academic style focused on the content itself
- Do not reference "the transcript," "the video," or "the speaker"
- Use formal educational document style throughout

## Context Information
Previous sub-headings:
${previousSubHeadings || '(none)'} 

Current Sub-heading:
Name: ${currentSubHeading.name || '(none)'}  
Body so far:
${currentSubHeading.body || '(empty)'}  

## Content to Process
${chunk}


## Step-by-Step Reasoning Approach
First, think through these steps before crafting your response:
1. Identify the main concepts, ideas, and topics in this chunk
2. Determine if this content continues the current sub-heading or introduces a new topic.
3. If continuing, identify what new information to add to the existing section.
4. If creating a new section, determine an appropriate heading name.
5. Plan how to structure the content with appropriate H3 subsections
6. Write detailed, well-organized content for the section, maintaining academic rigor.


## Response Format Requirements
1. If continuing current subheading:
   - Use the exact same heading name
   - Only add NEW content (do not repeat existing content)
   - System will automatically append your content

2. If creating new subheading:
   - Choose a clear, descriptive heading name
   - Write comprehensive content for this new section

3. Format your response as:
   - Start with the heading as an H2 (##)
   - Follow with well-formatted markdown content
   - Adhere strictly to all formatting guidelines


## Output Structure
Start your response with the H2 heading (## Heading Name) followed by structured content with H3 subsections.

Example structure:
## Main Topic Name
### Core Concepts
[Content here] with detailed explanations and rich markdown formatting.

## Main Topic Name
### Core Concepts
[Content here] with detailed explanations and rich markdown formatting.
.
.
.
and so on for each section.
`;
}

// function to calculate chunk size based on video duration
function getChunkSizeByDuration(durationInMinutes: number): number {
    if (durationInMinutes <= 10) return 5000;
    if (durationInMinutes <= 20) return 7000;
    if (durationInMinutes <= 30) return 8000;
    return 10000; // Default for longer videos
}

// This function generates the main body of notes from a YouTube video
export async function generateMainBody(transcript: string, videoDurationMinutes?: number): Promise<NotesStructure> {
    // Create the base model
    const baseModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4.1-mini',
        temperature: 0.0
    });  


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

    // Dynamic chunk size based on video duration
    const CHUNK_SIZE = videoDurationMinutes ? getChunkSizeByDuration(videoDurationMinutes) : 10000;
    const CHUNK_OVERLAP = 200;
    
     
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
                chunk,
            );
            
            // Use the structured model instead of manual JSON parsing
            const result = await structuredModel.invoke(promptText);      
          
            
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
        }
    }

    return notes;
}





// This function generates title, introduction, and conclusion

async function generateNotesMetadata(transcript: string): Promise<NotesMetadata> {
    // Model for summarization
    const summarizationModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini',  // Keep using gpt-4o-mini for summarization
        temperature: 0.0
    });
    
    // Model for metadata generation (title, intro, conclusion)
    const metadataModel = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4.1-mini',  // Use gpt-4.1-mini for metadata
        temperature: 0.0
    });
    
    // Define schema for metadata
    const metadataSchema = z.object({
        title: z.string().describe("A concise, descriptive title for the notes"),
        introduction: z.string().describe("The formatted introduction text with proper markdown"),
        conclusion: z.string().describe("The formatted conclusion text with proper markdown")
    });
    
    // Create structured output model using the metadata model
    const structuredModel = metadataModel.withStructuredOutput(metadataSchema, {
        name: "notes_metadata"
    });

    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 20000,
        chunkOverlap: 200
    });
    const docs = await textSplitter.createDocuments([transcript]);

    try {
        // Use summarization model for the summary chain
        const chain = loadSummarizationChain(summarizationModel, {type: "map_reduce", verbose: false});
        
        const result = await chain.invoke({input_documents: docs});
        const summary = result.text;
        
        // Use the summary to generate metadata
        // Create the prompt for metadata generation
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
        
        // Get structured metadata directly using the metadata model
        const metadata = await structuredModel.invoke(promptContent);

        return {
            title: metadata.title,
            introduction: metadata.introduction,
            conclusion: metadata.conclusion
        };
    } catch (error) {
        console.error('Error generating metadata:', error);
        throw new Error('Failed to generate notes metadata');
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
    // get transcript
    const transcript = await fetchTranscriptAsString(youtubeVideoId);
    
    // Get video duration 
    const videoDurationMinutes = await getVideoDurationFromTranscript({youtubeVideoId});
    
    // Generate main body with dynamic chunk size
    const mainNotes = await generateMainBody(transcript, videoDurationMinutes);
    
    // Generate metadata using the summary
    const metadata = await generateNotesMetadata(transcript);
    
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


























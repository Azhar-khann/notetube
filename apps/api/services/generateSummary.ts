import { ChatOpenAI } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { loadSummarizationChain } from "langchain/chains";
import { PromptTemplate } from "@langchain/core/prompts";
import { fetchTranscriptAsString } from "../lib/utils";
import json5 from "json5";


async function generateMapReduceSummary(transcript: string): Promise<string> {
    const llm = new ChatOpenAI({
        modelName: "gpt-4o-mini",
        temperature: 0.3
    });

    const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 7000,
        chunkOverlap: 200
    });
    const docs = await textSplitter.createDocuments([transcript]);

    // Map prompt: Generate a summary for each transcript chunk

    // used doubled curly braces in latex expressions to prevent template misinterpretation
    const combineMapPrompt = new PromptTemplate({
        template: `As a technical content expert, create a detailed summary of this transcript chunk.
        Focus on:
        - Key technical concepts and their explanations
        - Important processes and relationships

        Use proper formatting:
        - **Bold** for key terms
        - Use KaTeX-compatible LaTeX for mathematical expressions:
        * Inline math: $\\text{{equation}}$ (use single $)
        * Display math: $$\\text{{equation}}$$ (use double $)
        * Example: The equation $F = ma$ shows that...
        * Example: The quadratic formula is:
            $$x = \\frac{{-b \\pm \\sqrt{{b^2 - 4ac}}}}{{2a}}$$
        - > for important insights
        - Remember to double backslashes in LaTeX commands

        Input Text:
        {text}

        Summary:`,
        inputVariables: ["text"]
    });

    // Combine prompt: Merge all summaries into one coherent summary
    const combinePrompt = new PromptTemplate({
        template: `You are an expert technical summarizer. 
        TASK: Combine the following chunk summaries into one cohesive and detailed technical summary.
        Your output should use rich markdown formatting to make the summary engaging and informative.


        Summary Guidelines:
        - Preserve all key technical topics and concepts.
        - Ensure technical accuracy and clarity.
        - Create a logical flow between the summarized points.

        Writing style:
        - Write in a direct, clear and academic style
        - Avoid phrases like "in this transcript" or "the speaker mentions"
        - Present information as standalone facts and explanations
        - Focus on the content, not its source

        Structure Requirements:
        - Begin with a clear introductory paragraph (no heading)
        - The opening paragraph should introduce the main topic
        - After the first paragraph, organize content with appropriate markdown
        
        Use KaTeX-compatible LaTeX for mathematical expressions:
        - Use $ for inline math
        - Use $$ for display math
        - Enforce Correct Math Delimiters
        - Correct common issues, for example:
         - Convert "\\( t_2 \\)" to "$t_2$"
         - Convert "\\[ x = y \\]" to "$$x = y$$"

        Markdown Formatting Requirements:
        - **Bold** for key concepts
        - > for important insights
        - Lists with - or * for related points
        - Ensure all backslashes in KaTeX commands are doubled.
        - Use markdown tables for comparing concepts or data
        - Use horizontal rules (---) to separate major sections
        - Use proper line breaks for readability

        Important: 
        DO NOT use single # headings or ##.

        Input Summaries:
        {text}

        Comprehensive Summary:`,
        inputVariables: ["text"]
    });

    const chain = loadSummarizationChain(llm, {
        type: "map_reduce",
        verbose: false,
        combineMapPrompt: combineMapPrompt,
        combinePrompt: combinePrompt
    });

    const result = await chain.invoke({
        input_documents: docs
    });

    return result.text;
} 


function formatSummaryToString(summary: string): string {
    let formattedSummary = "# Summary\n\n";

    formattedSummary += summary;

    // Clean up formatting
    return formattedSummary
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

export async function generateSummary(youtubeVideoId: string): Promise<string> {
    try {
        // Get transcript and generate detailed summary
        const transcript = await fetchTranscriptAsString(youtubeVideoId);
        const detailedSummary = await generateMapReduceSummary(transcript);
        
        // Validate and fix formatting of the summary
        const validatedSummary = await validateAndFixFormatting(detailedSummary);
        
        // Format the final output
        return formatSummaryToString(validatedSummary);
    } catch (error) {
        console.error("Error generating summary:", error);
        throw new Error("Failed to generate summary from video transcript");
    }
}


async function validateAndFixFormatting(content: string): Promise<string> {
   
    const llm = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini', 
        temperature: 0,
    });


    try {
        const formatValidationPrompt = `
        You are a formatting validator. Your sole responsibility is to fix formatting issues in KaTeX math expressions 
        and related markdown formatting. Do not change the underlying content.
        
        Your tasks:
        1. **Fix KaTeX Math Expressions:**
           - Ensure all math expressions follow KaTeX standards.
           - Use proper escaping for special characters.
           - Correct common issues, for example:
               - Convert "\\( t_2 \\)" to "$t_2$"
               - Convert "\\[ x = y \\]" to "$$x = y$$"
               - Remove extra line breaks around display math.
               - Example: Convert '$$\\n x = x_0 + v_0 t + \\frac{1}{2} g t^2$$\\n' to "$$x = x_0 + v_0 t + \\frac{1}{2} g t^2$$"
        
        2. **Enforce Correct Math Delimiters:**
           - For inline math, use a single $ without line breaks.
           - For display math, use $$ without extra line breaks before or after.
           - Ensure proper spacing around math delimiters.
           - Use double backslashes for LaTeX commands.
           - Remove any unnecessary newlines around display math.
        
        3. **Fix Markdown Formatting:**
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
        
        Content to validate:
        ${content}
        
        Important: Take your time to ensure accuracy.
        `;

        // Invoke LLM with the formatted prompt
        const response = await llm.invoke(formatValidationPrompt);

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
import { storeMessage, getVideoById, getMessages } from "../lib/db";
import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { Document } from 'langchain/document';

export interface NewMessageArgs {
  userId: string;
  folderId: string;
  videoId: string;
  message: string;
  isUserMessage: boolean;
  timeFrame?: { startTime: number; endTime: number };
}

function formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}


/**
 * Interface for messages from conversation history
 */
interface MessageType {
  id: number;
  isUserMessage: boolean;
  message: string;
}

/** 
 * Interface for time range filtering
 */
interface TimeFrame {
  startTime: number;
  endTime: number;
}

/**
 * Result from two-stage RAG decision and retrieval
 */
interface TwoStageRAGResult {
  needsRetrieval: boolean;
  relevantDocs: [Document, number][];
}

/**
 * Implements two-stage RAG: first deciding if retrieval is needed, then retrieving if necessary.
 * When a timeFrame is specified, retrieval is always performed regardless of conversation context.
 */
export async function performTwoStageRAG(message: string,conversationHistory: MessageType[],videoId: string,timeFrame?: TimeFrame): Promise<TwoStageRAGResult> {
  try {
    // Default to true for retrieval decision
    let needsRetrieval = true
    
    // Only consult LLM for retrieval decision when no timeFrame is provided
    if (!timeFrame) {
      // Format conversation history for the decision model
      const formattedHistory = conversationHistory.map(msg => 
        `${msg.isUserMessage ? 'User' : 'Assistant'}: ${msg.message}`
      ).join('\n\n');
      
      // FIRST STAGE: Use a lightweight LLM to decide if retrieval is needed
      const decisionLLM = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini',
        temperature: 0.1
      });
      
      const retrievalDecisionPrompt = `
      You are a decision-making assistant that determines whether a user question requires retrieving new information from a video transcript.
      
      Here's the recent conversation history:
      
      ${formattedHistory}
      
      Current user message: "${message}"
      
      Based ONLY on this message and conversation context, does this message require retrieving new information from the video transcript?
      
      IMPORTANT: Respond with ONLY a valid JSON object in the following format:
      {"needsRetrieval": boolean}
      
      Where 'true' means the user is asking a new question about video content, and 'false' means the user is:
      * Asking for clarification about your previous explanation
      * Asking you to explain your previous response differently
      * Not asking about new video content
      `;
      
      // Get the retrieval decision using structured output
      const decisionResponse = await decisionLLM.invoke([{ role: 'user', content: retrievalDecisionPrompt }]);
      
      // Extract boolean value with simplified JSON parsing
      try {
        const parsedResponse = JSON.parse(decisionResponse.content.toString());
        needsRetrieval = Boolean(parsedResponse.needsRetrieval);
      } catch (parseError) {
        console.error("Error parsing LLM decision response:", parseError);
        // Default to false to be safe
        needsRetrieval = false;
      }
      
      //console.log(`Retrieval decision for message "${message}": ${needsRetrieval}`);
    } 
    
    // SECOND STAGE: Perform retrieval if needed or if timeFrame is provided
    let relevantDocs: [Document, number][] = [];
    
    if (needsRetrieval || timeFrame) {
        const embeddings = new OpenAIEmbeddings({ 
            openAIApiKey: process.env.OPENAI_API_KEY 
        });
        
        const pinecone = new Pinecone();
        const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX!);
        const userVector = await embeddings.embedQuery(message);
        
        const store = await PineconeStore.fromExistingIndex(embeddings, {
            pineconeIndex,
            namespace: videoId
        });
        
        // Use timeFrame to get releveant docs if provided
        if (timeFrame) {
            relevantDocs = await store.similaritySearchVectorWithScore(
            userVector, 
            7,
            {
                "$and": [
                { "startTime": { "$lte": timeFrame.endTime } },
                { "endTime": { "$gte": timeFrame.startTime } }
                ]
            }
            );
        } else {
            relevantDocs = await store.similaritySearchVectorWithScore(userVector, 3);
        }
    }
    
    return {needsRetrieval,relevantDocs};
    } catch (error) {
        console.error("Error in two-stage RAG:", error);
        return {needsRetrieval: false,relevantDocs: []};
    }
}

/**
 * Handles storing the new message, verifying the video, performing 
 * similarity search, streaming the LLM response, and storing the assistant's reply.
 */


export async function handleNewMessage({ userId, folderId, videoId, message, isUserMessage, timeFrame }: NewMessageArgs, res: any): Promise<void> {
  try {
    // 1. Fetch conversation history first
    const fullMessages = await getMessages(userId, folderId, videoId, 0);
    const allMessages = fullMessages.rows.flat();
    const lastSix = allMessages.slice(Math.max(0, allMessages.length - 6));  
    
    // 2. Perform two-stage RAG to determine if retrieval is needed & get docs if it is
    const { needsRetrieval, relevantDocs } = await performTwoStageRAG(
      message,
      lastSix,
      videoId,
      timeFrame
    );
    
    // 3. Format messages for main LLM
    const formattedMessages = lastSix.map((msg) => {
      return msg.isUserMessage ? 
        `User: ${msg.message}` : 
        `Assistant: ${msg.message}`;
    }).join('\n\n');
    
    // 4. Format relevant transcripts (if any)
    let relevantTranscriptsSection = '';
    if (relevantDocs.length > 0) {
      const relevantTranscripts = relevantDocs.map(([doc]) => {
        const startTime = formatTime(doc.metadata.startTime);
        const endTime = formatTime(doc.metadata.endTime);
        return `[${startTime}-${endTime}]: ${doc.pageContent}`;
      }).join('\n\n');
      
      relevantTranscriptsSection = `
      --------------------------------

      **Relevant video transcripts:**

      ${relevantTranscripts}
      `;
    }
    
    // 5. Create appropriate user prompt based on retrieval decision
    const userPrompt = `
      --------------------------------

      **Previous conversation:**

      ${formattedMessages}


      ${relevantTranscriptsSection}

      --------------------------------

      **Current user question:**

      ${message}

      --------------------------------

      ${needsRetrieval 
        ? "Please provide a clear explanation." 
        : "The user appears to be following up on your previous explanation. Respond appropriately."}
    `;
    
    // Response generation with streaming setup (remaining code stays the same)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders(); 

    // 5) Stream from ChatOpenAI
    let assistantResponse = '';
    const llm = new ChatOpenAI({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'gpt-4o-mini',
        streaming: true,
        callbacks: [
        {
            handleLLMNewToken: (token: string) => {
                assistantResponse += token; 
                res.write(`data: ${JSON.stringify({ message: token })}\n\n`);
            
=======
export async function handleNewMessage({ userId, folderId, videoId, message, isUserMessage }: NewMessageArgs, res: any /* Express Response object*/): Promise<void> {
    try {
        // 1) Ensure the video belongs to this user/folder
        const videoCheck = await getVideoById(videoId, folderId, userId);
        if (!videoCheck?.rows?.[0]) {
            res.status(404).json({ error: 'Video not found for this user/folder.' });
            return; // Early return, don't proceed further
        }

        // 2) Store the user's new message in DB
        await storeMessage(videoId, message, isUserMessage);

        // 3) Vectorize the user message & do similarity search in Pinecone
        const embeddings = new OpenAIEmbeddings({ openAIApiKey: process.env.OPENAI_API_KEY });

        // Create Pinecone instance and index
        const pinecone = new Pinecone();
        const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX!);

        const userVector = await embeddings.embedQuery(message);

        // Use PineconeStore to do similarity search
        const store = await PineconeStore.fromExistingIndex(embeddings, {
            pineconeIndex,
            namespace: videoId, // Use the videoId as the namespace
        });
        const relevantDocs = await store.similaritySearchVectorWithScore(userVector, 3);

        // 4) Fetch the last 8 messages for context
        const fullMessages = await getMessages(userId, folderId, videoId, 0);
        const lastSix = fullMessages.rows.slice(0, 8);

        // 5) Switch the response to SSE
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders(); 

        // 6) Stream from ChatOpenAI
        let assistantResponse = '';
        const llm = new ChatOpenAI({
            openAIApiKey: process.env.OPENAI_API_KEY,
            modelName: 'gpt-4o-mini',
            streaming: true,
            callbacks: [
            {
                handleLLMNewToken: (token: string) => {
                    assistantResponse += token; 
                    res.write(`data: ${JSON.stringify({ message: token })}\n\n`);
                
                }

            }
            ]
        });

        // Provide instructions for the system
        const systemPrompt = `
            You are an expert educational AI assistant specializing in explaining video content. Your primary goals are:

            1. CLARITY: Always explain concepts in simple, easy-to-understand language
            - Break down complex ideas into smaller, digestible parts
            - Use analogies and examples when helpful
            - Define technical terms when they're first used

            2. CONTEXT AWARENESS:
            - Reference timestamps only when it genuinely aids understanding, such as:
            * When connecting related concepts from different parts of the video
            - Avoid unnecessary timestamp references that don't enhance comprehension

            3. ENGAGEMENT:
            - Be encouraging and supportive
            - Recognize good questions
            - Point out connections to real-world applications

            4. VERIFICATION:
            - If you're unsure about something, admit it
            - Focus on explaining what's directly supported by the video content


            Guidelines for your responses:
            - Start with a direct answer to the user's question
            - Use bullet points or numbered lists for multi-part explanations
            - Provide examples that relate to the video's context
            - If a concept is unclear, offer to explain it in a different way
            - When relevant, reference specific timestamps from the video for review

            Guidelines for formatting:
            1. Use KaTeX-compatible LaTeX for mathematical expressions:
            - Use $ for inline math
            - Use $$ for display math

            2. Make use of markdown features:
            - paragraphs
            - **Bold** for emphasis
            - Tables for structured data or for comparing concepts
            - Code blocks with language specification
            - Use horizontal rules (---) to separate major sections

            Remember: Your goal is to ensure the user gains a thorough understanding of the video content. Every explanation should leave them feeling more confident about the material.
        `;

        const userPrompt = `
        Recent messages: 
        ${JSON.stringify(lastSix, null, 2)}

        Relevant video segments: 
        ${JSON.stringify(relevantDocs, null, 2)}

        Current user question: 
        ${message}

        Please provide a clear, thorough explanation that helps the user understand this topic in the context of the video.
        `;
        
        await llm.invoke([
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
        ]);

        // 7) Store AI response in DB
        await storeMessage(videoId, assistantResponse, false);

        // End SSE stream
        res.end();
    } catch (error) {
        // If we haven't sent headers yet, send an error response
        if (!res.headersSent) {
            res.status(500).json({ error: 'An error occurred processing your message' });
        } else {
            // If headers are already sent, end the stream with an error event
            res.write(`data: ${JSON.stringify({ error: 'An error occurred' })}\n\n`);
            res.end();
        }

        ],

    });

    // Provide instructions for the system
    const systemPrompt = `
        You are an expert educational AI assistant specializing in explaining video content. Your primary goals are:

        1. CLARITY: 
        - Always explain concepts in simple, easy-to-understand language

        2. CONTEXT AWARENESS:
        - For new questions about video content: Focus on explaining the provided transcript segments
        - For follow-up questions: Focus on clarifying your previous explanations without introducing new video content

        3. CONVERSATION CONTINUITY:
        - Recognize when the user is asking for clarification vs. asking about new content
        - If no video transcript is provided, focus on answering based on the conversation history


        Guidelines for your responses:
        - Start with a direct answer to the user's question
        - Use bullet points or numbered lists for multi-part explanations
        - Provide examples that relate to the video's context
        - If a concept is unclear, offer to explain it in a different way

        Guidelines for formatting:
            1. Use KaTeX-compatible LaTeX for mathematical expressions:
            - Use $ for inline math
            - Use $$ for display math

            2. Make use of markdown features:
            - paragraphs
            - **Bold** for emphasis
            - Tables for structured data or for comparing concepts
            - Code blocks with language specification
            - Use horizontal rules (---) to separate major sections

        Remember: Your goal is to ensure the user gains a thorough understanding of the video content while maintaining a natural conversation flow.
    `;

    await llm.invoke([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
    ]);


    // 6) Store the user's new message in DB
    await storeMessage(videoId, message, isUserMessage);

    // 7) Store AI response in DB
    await storeMessage(videoId, assistantResponse, false);

    

    // End SSE stream
    res.end();
  } catch (error) {
    console.error("Error handling new message:", error);
    res.write(`data: ${JSON.stringify({ error: "An error occurred" })}\n\n`);
    res.end();
  }
=======
        console.error('Error in handleNewMessage:', error);
    }

}
import { storeMessage, getVideoById, getMessages } from "../lib/db";
import { ChatOpenAI } from "@langchain/openai";
import { OpenAIEmbeddings } from "@langchain/openai";
import { PineconeStore } from "@langchain/pinecone";
import { Pinecone } from "@pinecone-database/pinecone";
import { Document } from 'langchain/document';

export interface NewMessageArgs {
  userId: string;
  collectionId: string;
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
        modelName: 'gpt-4o-mini'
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
export async function handleNewMessage({ userId, collectionId, videoId, message, isUserMessage, timeFrame }: NewMessageArgs, res: any): Promise<void> {
  try {
    // 1. Fetch conversation history first
    const fullMessages = await getMessages(userId, collectionId, videoId, 0);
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
    
    const systemPrompt = `
        You are an expert educational AI assistant specializing in explaining video content. Your primary goals are:

        1. CONTEXT AWARENESS:
        - Focus on relevant video content among the provided transcripts that are relevant to the user's question
        - For new questions about video content: Focus on explaining the relevant provided transcript segments
        - For follow-up questions: Focus on clarifying your previous explanations without introducing new video content

        2. ACADEMIC RIGOR:
        - Maintain a high level of academic rigor in your explanations

        3. CONVERSATION CONTINUITY:
        - Recognize when the user is asking for clarification vs. asking about new content
        - If no video transcript is provided, focus on answering based on the conversation history


        Guidelines for formatting:
            1. Use KaTeX-compatible LaTeX for all mathematical expressions:
            - Use $ for inline math
            - Use $$ for display math
            - Enforce Correct Math Delimiters

            Examples of common issues:
                Wrong: where ( \\Omega ) is the sample space, and ( \\Pr({\\omega}) ) is the probability of outcome ( \\omega )
                Correct: where $\\Omega$ is the sample space, and $\\Pr({\\omega})$ is the probability of outcome $\\omega$.

                Correct: $\Pr(R > i)$
                Wrong: \( \Pr(R > i) \)
            

            2. Make use of markdown features:
            - Use bullet points for lists
            - Use bold for important terms
            - Tables for structured data or for comparing concepts
            - Code blocks with language specification
            - Use horizontal rules (---) to separate major sections

        WRITING STYLE REQUIREMENTS:
          - Write in a direct academic style that focuses on the content itself
          - Do not use phrases like "in this transcript," "in the video," or "the speaker mentions"

        Remember: Your goal is to ensure the user gains a thorough understanding of the video content while maintaining a natural conversation flow.
    `;   

    // Response generation with streaming setup
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

  // Create the LLM instance
  const llm = new ChatOpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      modelName: "gpt-4.1-mini", // Use your preferred model
  });

  // Initialize empty response
  let assistantResponse = '';


    // Create a messages array for the model
    const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
    ];
    
    // Use the stream method instead of invoke with callbacks
    const stream = await llm.stream(messages);
    
    // Process each chunk as it arrives
    for await (const chunk of stream) {
        if (chunk.content) {
            // Append to the complete response
            assistantResponse += chunk.content;
            
            // Send the chunk to the client in SSE format
            res.write(`data: ${JSON.stringify({ message: chunk.content })}\n\n`);
        }
    }

    // 6. Store the user's new message in DB
    await storeMessage(videoId, message, isUserMessage);

    // 7. Store AI response in DB
    await storeMessage(videoId, assistantResponse, false);

    // End SSE stream
    res.end();
  } catch (error) {
    console.error("Error handling new message:", error);
    res.write(`data: ${JSON.stringify({ error: "An error occurred" })}\n\n`);
    res.end();
  }
}
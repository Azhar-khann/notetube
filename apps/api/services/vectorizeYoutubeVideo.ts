import { PineconeStore } from '@langchain/pinecone';
import { OpenAIEmbeddings } from '@langchain/openai';
import { Pinecone } from "@pinecone-database/pinecone";
import { fetchTranscript } from '../lib/utils';
import { Document } from 'langchain/document';

const CHUNK_SIZE = 2000;

export async function vectorizeYoutubeVideo(youtubeVideoId: string, videoId: number): Promise<void> {
  try {
    // Fetch transcript segments directly
    const transcript = await fetchTranscript(youtubeVideoId);
    if (!transcript || transcript.length === 0) {
      throw new Error('No transcript data available to vectorize');
    }
    
     
    // Group transcript segments into chunks with accurate timestamps
    const chunks: {
      text: string,
      startTime: number,
      endTime: number,
    }[] = [];
    
    let currentText = '';
    let currentSegments: typeof transcript = [];
    let segmentIndex = 0;
    
    while (segmentIndex < transcript.length) {
      // Start a new chunk
      currentText = '';
      currentSegments = [];
      
      // Build chunk until it reaches the target size
      while (currentText.length < CHUNK_SIZE && segmentIndex < transcript.length) {
        const segment = transcript[segmentIndex];
        currentSegments.push(segment);
        currentText += segment.text + ' ';
        segmentIndex++;
      }
      
      // If we have segments in this chunk
      if (currentSegments.length > 0) {
        // Calculate accurate start and end times - using actual timestamps from the video
        const startTime = currentSegments[0].offset;
        const lastSegment = currentSegments[currentSegments.length - 1];
        const endTime = lastSegment.offset + lastSegment.duration;
        
        // Add current chunk
        chunks.push({
          text: currentText.trim(),
          startTime,
          endTime,
        });
      } else {
        // Safety check to prevent infinite loop
        segmentIndex++;
      }
    }
    
    // Create documents with accurate metadata
    const docs = chunks.map(chunk => new Document({
      pageContent: chunk.text,
      metadata: {
        youtubeVideoId,
        videoId: videoId,
        startTime: chunk.startTime,
        endTime: chunk.endTime,
      }
    }));

    // Create embeddings and store them in Pinecone
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
    });

    const pinecone = new Pinecone();
    const pineconeIndex = pinecone.Index(process.env.PINECONE_INDEX!);

    await PineconeStore.fromDocuments(docs, embeddings, {
      pineconeIndex: pineconeIndex,
      namespace: videoId.toString(), 
    });
  } catch (error) {
    console.error("Error vectorizing video:", error);
    throw error;
  }
}
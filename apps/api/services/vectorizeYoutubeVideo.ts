import { PineconeStore } from '@langchain/pinecone';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { OpenAIEmbeddings } from '@langchain/openai';
import { fetchTranscriptAsString } from '../lib/utils';
import { Pinecone } from "@pinecone-database/pinecone";

const CHUNK_SIZE = 2000;
const CHUNK_OVERLAP = 200;



export async function vectorizeYoutubeVideo(youtubeVideoId: string, videoId: number): Promise<void> {
  try {
    // Fetch transcript as a single string
    const fullText = await fetchTranscriptAsString(youtubeVideoId);

    // Split transcript into chunks
    const textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: CHUNK_SIZE,
      chunkOverlap: CHUNK_OVERLAP,
    });
    const docs = await textSplitter.createDocuments([fullText], [{ youtubeVideoId, videoId }]);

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
    throw error;
  }
}
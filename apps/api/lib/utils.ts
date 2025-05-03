
import { Request, Response,  RequestHandler } from 'express';
import { z } from 'zod';


type AsyncRequestHandler = (req: Request,res: Response) => Promise<void | Response>;

export const tryCatchWrapper = (handler: AsyncRequestHandler): RequestHandler => {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof z.ZodError) {
        console.log('Zod error', error.errors)
        res.status(400).json({ error: error.errors });
        return;
      }
      console.error('Error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
};

   

export interface Transcript{
  text: string;
  duration: number;
  offset: number;
}
export async function fetchTranscript(youtubeVideoId: string): Promise<Transcript[] | null> {
    
    try {
        const response = await fetch(
            `https://api.scrapecreators.com/v1/youtube/video?url=https://www.youtube.com/watch?v=${youtubeVideoId}&get_transcript=true`, 
            {
            headers: { "x-api-key": process.env.SCRAPE_CREATORS_API_KEY! }
            }
        );
        
        if (!response.ok) {
            throw new Error(`API request failed with status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Check if transcript exists
        if (!data.transcript || !Array.isArray(data.transcript)) {
            return null;
        }
      
        // Convert API response to TranscriptResponse format
        const transcript = data.transcript.map((segment: any) => {
            const startMs = parseInt(segment.startMs);
            const endMs = parseInt(segment.endMs);
            const durationSeconds = (endMs - startMs) / 1000;
            
            return {text: segment.text, duration: durationSeconds, offset: startMs / 1000};
        });
        
        return transcript;
    } catch (error) {
        console.error('Error fetching transcript:', error);
        throw new Error('Failed to fetch transcript. Please try again or try a different video.');
    }
}

interface GetVideoDurationOptions {
    transcript?: Transcript[] | null;
    youtubeVideoId?: string;
  }
export async function getVideoDurationFromTranscript({transcript, youtubeVideoId} : GetVideoDurationOptions): Promise<number> {

    // If no transcript provided but video ID is available, fetch the transcript
    if (youtubeVideoId) {
      transcript = await fetchTranscript(youtubeVideoId);
    }
    
    // If we don't have a transcript, throw an error
    if (!transcript || transcript.length === 0) {
      throw new Error('No transcript data available to calculate duration');
    }
    
    // Find the last segment and calculate total duration
    const lastSegment = transcript[transcript.length - 1];
    const totalDurationSeconds = lastSegment.offset + lastSegment.duration;
    
    // Convert seconds to minutes and round to nearest minute
    const totalDurationMinutes = Math.round(totalDurationSeconds / 60);
      
    return totalDurationMinutes;
}



export async function fetchTranscriptAsString(youtubeVideoId: string): Promise<string> {
    try {
      // Fetch the transcript
      const transcript = await fetchTranscript(youtubeVideoId);
      
      // If we don't have a transcript, throw an error
      if (!transcript || transcript.length === 0) {
        throw new Error('No transcript data available to format');
      }
      
      // Format each segment with a timestamp
      const formattedSegments = transcript.map(segment => {
        // Format the timestamp as [HH:MM:SS]
        const totalSeconds = Math.floor(segment.offset);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        
        const timestamp = `[${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}]`;
        
        return `${timestamp} ${segment.text}`;
      });
      
      // Join all segments with newlines
      const transcriptString = formattedSegments.join('\n');
      return transcriptString;
    } catch (error) {
      console.error('Error formatting transcript:', error);
      throw new Error('Failed to format transcript. Please try again or try a different video.');
    }
}
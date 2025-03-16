
import { Request, Response, NextFunction, RequestHandler } from 'express';
import { z } from 'zod';
import { YoutubeTranscript } from 'youtube-transcript';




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



function formatTimestamp(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${hours.toString().padStart(2, '0')}:${minutes
    .toString()
    .padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
}




 
export function getVideoDurationFromTranscript(transcript: string): number {
  // Split into lines and find last timestamp from end
  const lines = transcript.split('\n').reverse();
  const lastTimestamp = lines
    .find(line => line.match(/\[\d{2}:\d{2}:\d{2}\]/))
    ?.match(/\[(\d{2}:\d{2}:\d{2})\]/)?.[1];
  
  if (!lastTimestamp) { 
    return 0;
  }

  // Extract hours, minutes, seconds from HH:MM:SS
  const [hours, minutes, seconds] = lastTimestamp.split(':').map(Number);

  // Convert to minutes (round up to nearest minute)
  return Math.ceil(hours * 60 + minutes + seconds / 60);
}

   

interface TranscriptResponse {
  text: string;
  duration: number;
  offset: number;
  lang?: string;
}
export async function fetchTranscriptAsString(youtubeVideoId: string): Promise<string> {
    let transcript: TranscriptResponse[] | undefined;
    try {
        transcript = await YoutubeTranscript.fetchTranscript(youtubeVideoId,  {lang: "en" });
    } catch (error) {
        console.error('Error fetching transcript:', error);
        throw new Error('Failed to fetch transcripts. Please try again later.');
    }

    if (!transcript || transcript.length === 0) {
        throw new Error('No transcript available for this YouTube video. Please ensure the video has closed captions enabled.');
    }

    // Convert transcript to string with timestamps
    const transcriptString = transcript
        .map((t) => `[${formatTimestamp(t.offset)}] ${t.text}`)
        .join('\n');

    // Check duration using the helper function
    const durationMinutes = getVideoDurationFromTranscript(transcriptString);
    if (durationMinutes > 120) { // 2 hours = 120 minutes
        throw new Error('Video length exceeds 2 hours, which is not allowed.');
    }

    return transcriptString;
}


/* async function rough(){
  const transcript = await fetchTranscriptAsString('LPZh9BOjkQs');
  console.log(transcript)
  const duration = getVideoDurationFromTranscript(transcript);
  console.log(duration)
  return duration
}
console.log(rough()) */
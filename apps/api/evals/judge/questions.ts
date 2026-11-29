/**
 * The 3 chat questions per video: generated once by the judge model from the
 * full transcript, cached, and asked to every model so answers are comparable.
 */
import { generateStructured } from '../../lib/llm';
import type { VideoDetails } from '../../routes/videos/types';
import { runStep, type StepRecord } from '../context';
import { cachePath, formatSegments, readJson, writeJson, type EvalVideo } from '../util';
import { chatQuestionsPrompt } from './prompts';
import { ChatQuestionsSchema } from './schemas';

export interface ChatQuestion {
  question: string;
  referenceAnswer: string;
  answerStartSec: number;
  answerEndSec: number;
}

interface QuestionsFile {
  videoId: string;
  generatedBy: string;
  generatedAt: string;
  questions: ChatQuestion[];
  step: StepRecord; // cost and latency of generating them
}

const questionsFile = (videoId: string) => cachePath('questions', `${videoId}.json`);

export const cachedQuestions = (videoId: string) => readJson<QuestionsFile>(questionsFile(videoId));

/** Keep spans inside the video and at least 10 seconds long. */
function cleanSpan(q: ChatQuestion, durationSec: number): ChatQuestion {
  let [start, end] = [q.answerStartSec, q.answerEndSec].sort((a, b) => a - b);
  start = Math.max(0, Math.min(start, durationSec));
  end = Math.max(0, Math.min(end, durationSec));
  if (end - start < 10) [start, end] = [Math.max(0, start - 5), Math.min(durationSec, end + 5)];
  return { ...q, answerStartSec: Math.round(start), answerEndSec: Math.round(end) };
}

export async function loadQuestions(video: EvalVideo, details: VideoDetails, judgeModel: string, opts: { regenerate?: boolean } = {}): Promise<QuestionsFile> {
  const cached = opts.regenerate ? undefined : cachedQuestions(video.id);
  if (cached) return cached;
  const prompt = chatQuestionsPrompt(details.title, details.duration, formatSegments(details.transcript));
  const step = await runStep({ videoId: video.id, model: judgeModel, step: 'chatQuestions' }, () =>
    generateStructured('evalQuestions', ChatQuestionsSchema, prompt, { name: 'chat_questions' })
  );
  if (!step.ok || !step.value) throw new Error(`could not generate chat questions for ${video.id}: ${step.error}`);
  const file: QuestionsFile = {
    videoId: video.id,
    generatedBy: judgeModel,
    generatedAt: new Date().toISOString(),
    questions: step.value.questions.map((q) => cleanSpan(q, details.duration)),
    step: { ...step, value: undefined },
  };
  writeJson(questionsFile(video.id), file);
  return file;
}

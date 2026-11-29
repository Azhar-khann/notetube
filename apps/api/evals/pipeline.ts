/**
 * Run Notetube's AI pipeline for one (video, model), calling the app's own
 * functions directly (no HTTP, no database), then run the automatic checks.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { generateVideoBreakdown } from '../routes/videos/services/generateVideoBreakdown';
import { generateSimplifiedChapters } from '../routes/videos/services/generateSimplifiedChapters';
import { generateVideoDescription } from '../routes/videos/services/generateVideoDescription';
import { enhanceTitleAndOverview } from '../routes/breakdown/services/enhanceTitleAndOverview';
import { enhanceMainTopic } from '../routes/breakdown/services/enhanceMainTopic';
import { generateKeyTakeaways } from '../routes/breakdown/services/generateKeyTakeaways';
import { generateMindMap } from '../routes/breakdown/services/generateMindMap';
import { generateTopicQuestions } from '../routes/quiz/services/generateTopicQuestions';
import { generateTopicReadings } from '../routes/readings/services/generateTopicReadings';
import { buildTopicContext } from '../routes/readings/services/buildTopicContext';
import { selectRelevantTopics, streamChatResponse } from '../routes/messages/services/generateResponse';
import type { VideoBreakdown, VideoDetails, Topic } from '../routes/videos/types';
import type { MainTopic, KeyTakeaway, ConceptMapData } from '../routes/breakdown/types';
import type { QuizTopicInternal } from '../routes/quiz/types';
import type { LLMTopicReadings } from '../routes/readings/types';
import { runStep, type StepRecord } from './context';
import {
  breakdownSpans, chapterCoverage, checkUrl, quizIssues, scoreRouting, simplifiedSpans,
  type Coverage, type Routing, type UrlCheck,
} from './checks';
import type { ChatQuestion } from './judge/questions';
import { cachePath, readJson, safeName, sha256, writeJson, type EvalVideo } from './util';

export interface ChatTurn {
  question: string;
  routing: StepRecord<number[]>;
  answer: StepRecord<string>;
}

export interface Checks {
  breakdownCoverage?: Coverage;
  simplifiedCoverage?: Coverage;
  chaptersWithoutTranscript?: number;
  subtopicMismatches?: number; // topics where enhanceMainTopic returned a different number of subtopics than chapters
  descriptionChars?: number;
  quiz?: { questions: number; withIssues: number; issues: string[] };
  readingUrls?: UrlCheck[];
  routing?: Routing[];
}

export interface PipelineResult {
  videoId: string;
  model: string;
  effort: string;
  fingerprint: string;
  generatedAt: string;
  durationSec: number;
  steps: {
    breakdown: StepRecord<VideoBreakdown>;
    simplifiedChapters?: StepRecord<Topic[]>;
    description?: StepRecord<string>;
    titleOverview?: StepRecord<{ title: string; overview: string }>;
    keyTakeaways?: StepRecord<KeyTakeaway[]>;
    mindMap?: StepRecord<ConceptMapData>;
    topicEnhancement?: StepRecord<MainTopic>[];
    quiz?: StepRecord<QuizTopicInternal>[];
    readings?: StepRecord<LLMTopicReadings>;
    chat?: ChatTurn[];
  };
  checks: Checks;
}

/** Source files whose changes can change the pipeline's prompts or parsing. */
const PIPELINE_SOURCES = [
  'lib/llm.ts', 'lib/strictJsonSchema.ts', 'shared/utils/fixLatexBackslashes.ts',
  'routes/videos/services/generateVideoBreakdown.ts', 'routes/videos/services/generateSimplifiedChapters.ts',
  'routes/videos/services/generateVideoDescription.ts', 'routes/breakdown/services/enhanceTitleAndOverview.ts',
  'routes/breakdown/services/enhanceMainTopic.ts', 'routes/breakdown/services/generateKeyTakeaways.ts',
  'routes/breakdown/services/generateMindMap.ts', 'routes/breakdown/types.ts',
  'routes/quiz/services/generateTopicQuestions.ts', 'routes/quiz/types.ts',
  'routes/readings/services/generateTopicReadings.ts', 'routes/readings/services/buildTopicContext.ts',
  'routes/readings/types.ts', 'routes/messages/services/generateResponse.ts',
];

/** Identifies the code + model + questions a cached result came from. Used only by the cost estimate. */
export function pipelineFingerprint(model: string, effort: string, questions: ChatQuestion[]): string {
  const sources = PIPELINE_SOURCES.map((f) => readFileSync(join(__dirname, '..', f), 'utf8')).join('\n');
  return sha256([model, effort, JSON.stringify(questions), sources].join('\n'));
}

export const outputFile = (videoId: string, model: string) => cachePath('outputs', videoId, `${safeName(model)}.json`);
export const loadOutput = (videoId: string, model: string) => readJson<PipelineResult>(outputFile(videoId, model));

async function collect(stream: AsyncIterable<string>): Promise<string> {
  let text = '';
  for await (const t of stream) text += t;
  return text;
}

export async function runPipeline(
  video: EvalVideo,
  details: VideoDetails,
  model: string,
  effort: string,
  questions: ChatQuestion[]
): Promise<PipelineResult> {
  const at = (step: string, item?: number) => ({ videoId: video.id, model, step, item: item === undefined ? undefined : String(item) });
  const result: PipelineResult = {
    videoId: video.id,
    model,
    effort,
    fingerprint: pipelineFingerprint(model, effort, questions),
    generatedAt: new Date().toISOString(),
    durationSec: details.duration,
    steps: { breakdown: await runStep(at('breakdown'), () => generateVideoBreakdown(details.transcript, details.title, details.duration)) },
    checks: {},
  };
  const bd = result.steps.breakdown.value;
  if (bd && bd.topics.length === 0) Object.assign(result.steps.breakdown, { ok: false, error: 'breakdown has no topics', value: bd });
  if (!bd || bd.topics.length === 0) return finish(result, details, questions);

  const s = result.steps;
  // Features the app runs per topic run in parallel here too.
  const [simplified, description, titleOverview, keyTakeaways, mindMap, topicEnhancement, quiz, readings, chat] = await Promise.all([
    runStep(at('simplifiedChapters'), () => generateSimplifiedChapters(bd.topics)),
    runStep(at('description'), () => generateVideoDescription(bd.overallSummary)),
    runStep(at('titleOverview'), () => enhanceTitleAndOverview(details.title, bd.overallSummary)),
    runStep(at('keyTakeaways'), () => generateKeyTakeaways(bd, details.title)),
    runStep(at('mindMap'), () => generateMindMap(bd, details.title)),
    Promise.all(bd.topics.map((t, i) => runStep(at('topicEnhancement', i), () => enhanceMainTopic(t)))),
    Promise.all(bd.topics.map((t, i) => runStep(at('quiz', i), () => generateTopicQuestions(t)))),
    // Readings for the first topic only: hosted web search is billed per call.
    runStep(at('readings'), () => generateTopicReadings(buildTopicContext(bd.topics[0]), details.title, bd.overallSummary)),
    Promise.all(questions.map(async (q, i): Promise<ChatTurn> => {
      // selectRelevantTopics logs and swallows its errors (returning []), so a logged error is a failure here.
      const routing = await runStep(at('topicRouting', i), () => selectRelevantTopics(q.question, [], bd), { failOnLoggedError: true });
      const answer = await runStep(at('chat', i), () => collect(streamChatResponse(q.question, [], bd, routing.value ?? [])));
      return { question: q.question, routing, answer };
    })),
  ]);
  Object.assign(s, { simplifiedChapters: simplified, description, titleOverview, keyTakeaways, mindMap, topicEnhancement, quiz, readings, chat });
  return finish(result, details, questions);
}

async function finish(result: PipelineResult, details: VideoDetails, questions: ChatQuestion[]): Promise<PipelineResult> {
  const s = result.steps;
  const c = result.checks;
  const bd = s.breakdown.value;
  if (bd) {
    c.breakdownCoverage = chapterCoverage(breakdownSpans(bd), details.duration);
    c.chaptersWithoutTranscript = bd.topics.reduce((n, t) => n + t.chapters.filter((ch) => !ch.transcript).length, 0);
  }
  if (s.simplifiedChapters?.value) c.simplifiedCoverage = chapterCoverage(simplifiedSpans(s.simplifiedChapters.value), details.duration);
  if (s.topicEnhancement) {
    // enhanceMainTopic fills missing subtopics with empty key points when the model returns too few.
    c.subtopicMismatches = s.topicEnhancement.filter((r) => r.value?.subtopics.some((st) => st.keyPoints.length === 0)).length;
  }
  if (s.description?.value) c.descriptionChars = s.description.value.length;
  if (s.quiz) {
    const qs = s.quiz.flatMap((r) => r.value?.questions ?? []);
    const issues = qs.map(quizIssues).filter((i) => i.length);
    c.quiz = { questions: qs.length, withIssues: issues.length, issues: issues.flat().slice(0, 10) };
  }
  if (s.readings?.value) c.readingUrls = await Promise.all(s.readings.value.readings.map((r) => checkUrl(r.url)));
  if (bd && s.chat) {
    c.routing = s.chat.map((turn, i) =>
      scoreRouting(bd, turn.routing.value ?? [], { start: questions[i].answerStartSec, end: questions[i].answerEndSec })
    );
  }
  writeJson(outputFile(result.videoId, result.model), result);
  return result;
}

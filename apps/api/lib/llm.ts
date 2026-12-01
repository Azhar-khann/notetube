/**
 * Central LLM access for Notetube.
 *
 * Every model call in the API goes through this module, so models, sampling
 * and output handling are configured in one place:
 *
 * - By default every task uses gpt-6-luna, except the tasks in DEFAULT_TASK_MODELS.
 * - `LLM_MODEL` picks one model for every task, replacing those defaults.
 * - `LLM_MODEL_<TASK>` overrides a single task, e.g. `LLM_MODEL_VIDEO_BREAKDOWN=gpt-6-luna`.
 * - `LLM_REASONING_EFFORT` sets effort for reasoning models such as gpt-6-luna (default: low).
 * - `LLM_REASONING_EFFORT_<TASK>` overrides the effort for a single task.
 *
 * Structured calls send OpenAI a strict JSON Schema derived from the task's Zod
 * schema, then validate the reply with the original Zod schema (which can carry
 * rules strict mode can't express, such as string lengths). A reply that fails
 * validation is retried once with the validation errors fed back to the model.
 */
import { ChatOpenAI } from '@langchain/openai';
import type { BaseMessageLike } from '@langchain/core/messages';
import { z } from 'zod';
import logger from './logger';
import { toStrictJsonSchema } from './strictJsonSchema';
import { isDemoMode } from './demoMode';
import { repairLatexInObject, escapeLatexForJson } from '../shared/utils/fixLatexBackslashes';

export const LLM_TASKS = [
  'videoBreakdown',
  'simplifiedChapters',
  'videoDescription',
  'collectionInfo',
  'subject',
  'titleAndOverview',
  'topicEnhancement',
  'subtopicDetails',
  'keyTakeaways',
  'mindMap',
  'quizTitle',
  'quizQuestions',
  'topicRouting',
  'chat',
  'readings',
  'recommendations',
  'roadmap',
  // Used only by the eval harness (apps/api/evals), which points them at the judge model.
  'evalQuestions',
  'evalJudge',
] as const;

export type LLMTask = (typeof LLM_TASKS)[number];

export const DEFAULT_MODEL = 'gpt-6-luna';

/**
 * Tasks that default to a stronger model than DEFAULT_MODEL, chosen from the
 * evals (apps/api/evals/RESULTS.md). gpt-6.1-terra's breakdowns were more
 * faithful and placed chapters better, and every other feature is built on the
 * breakdown. gpt-6-luna's descriptions went over the 150-character limit on 3 of
 * 15 videos. Together they add about 3 cents per video.
 */
export const DEFAULT_TASK_MODELS: Partial<Record<LLMTask, string>> = {
  videoBreakdown: 'gpt-6.1-terra',
  videoDescription: 'gpt-6.1-terra',
};

/** The model a task uses when neither LLM_MODEL nor LLM_MODEL_<TASK> is set. */
export function defaultModelFor(task: LLMTask): string {
  return DEFAULT_TASK_MODELS[task] ?? DEFAULT_MODEL;
}

/**
 * Sampling temperature per task, as originally tuned. Only sent to
 * non-reasoning models; reasoning models (gpt-5*, gpt-6*, o*) reject it.
 * `undefined` means the provider default.
 */
const TEMPERATURE: Record<LLMTask, number | undefined> = {
  videoBreakdown: 0,
  simplifiedChapters: 0,
  videoDescription: 0,
  collectionInfo: 0.3,
  subject: 0,
  titleAndOverview: 0.2,
  topicEnhancement: 0,
  subtopicDetails: 0,
  keyTakeaways: 0,
  mindMap: 0.3,
  quizTitle: 0.2,
  quizQuestions: 0,
  topicRouting: 0,
  chat: 0,
  readings: undefined,
  recommendations: 0,
  roadmap: undefined,
  evalQuestions: 0,
  evalJudge: 0,
};

type ReasoningEffort = 'none' | 'low' | 'medium' | 'high' | 'xhigh' | 'max';

// Test seam: lets tests (and the eval harness) intercept HTTP calls to OpenAI.
let fetchOverride: typeof fetch | undefined;
export function setLLMFetch(f: typeof fetch | undefined) {
  fetchOverride = f;
}

const envKey = (task: LLMTask) => task.replace(/([A-Z])/g, '_$1').toUpperCase();

export function modelFor(task: LLMTask): string {
  return process.env[`LLM_MODEL_${envKey(task)}`] || process.env.LLM_MODEL || defaultModelFor(task);
}

export function isReasoningModel(model: string): boolean {
  return /^o\d/.test(model) || /^gpt-[56](?!-chat)/.test(model);
}

function reasoningEffort(task: LLMTask): ReasoningEffort {
  return (process.env[`LLM_REASONING_EFFORT_${envKey(task)}`] || process.env.LLM_REASONING_EFFORT || 'low') as ReasoningEffort;
}

export function getChatModel(task: LLMTask, opts: { streaming?: boolean } = {}): ChatOpenAI {
  // Every model call starts here, so a request that got past the demo guard still can't spend money.
  if (isDemoMode()) throw new Error('Model calls are disabled in demo mode (DEMO_MODE=true)');
  const model = modelFor(task);
  const temperature = TEMPERATURE[task];
  return new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model,
    ...(isReasoningModel(model)
      ? { reasoning: { effort: reasoningEffort(task) } }
      : temperature !== undefined
        ? { temperature }
        : {}),
    maxRetries: 3, // transport-level retries (429 / 5xx / timeouts), handled by the OpenAI SDK
    // Calls in the evals took at most 42 s; the rare ones that stall are retried after 2 minutes.
    // (Without this, Node's fetch gives up after 5 minutes with no response headers, before the SDK's 10-minute default.)
    timeout: 2 * 60_000,
    streaming: opts.streaming,
    ...(fetchOverride ? { configuration: { fetch: fetchOverride } } : {}),
  });
}

// ---------------------------------------------------------------------------
// Usage tracking (read by the eval harness to report tokens and cost)
// ---------------------------------------------------------------------------

export interface UsageRecord {
  task: LLMTask;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

const usageListeners = new Set<(u: UsageRecord) => void>();

export function onLLMUsage(listener: (u: UsageRecord) => void): () => void {
  usageListeners.add(listener);
  return () => usageListeners.delete(listener);
}

function recordUsage(task: LLMTask, model: string, message: unknown) {
  const usage = (message as { usage_metadata?: { input_tokens?: number; output_tokens?: number } })?.usage_metadata;
  if (!usage) return;
  const record = { task, model, inputTokens: usage.input_tokens ?? 0, outputTokens: usage.output_tokens ?? 0 };
  usageListeners.forEach((l) => l(record));
}

// ---------------------------------------------------------------------------
// Output handling
// ---------------------------------------------------------------------------

export class LLMOutputError extends Error {
  constructor(public task: LLMTask, public issues: string) {
    super(`LLM output for "${task}" failed validation: ${issues}`);
    this.name = 'LLMOutputError';
  }
}

/** Optional fields are sent to OpenAI as nullable; drop the nulls before Zod sees them. */
function dropNulls(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(dropNulls);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, v]) => v !== null)
        .map(([k, v]) => [k, dropNulls(v)])
    );
  }
  return value;
}

/** Message content can be a string or an array of content blocks (Responses API, tools). */
export function messageText(message: { content: unknown }): string {
  const { content } = message;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .filter((b: { type?: string }) => b?.type === 'text' || b?.type === 'output_text')
      .map((b: { text?: string }) => b.text ?? '')
      .join('');
  }
  return '';
}

/**
 * Extract and parse a JSON object from free-form model text. Used only for calls
 * that also use tools (web search), where strict structured output isn't available.
 */
export function parseJsonFromText(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  let candidate = fenced ? fenced[1] : text;
  const first = candidate.indexOf('{');
  const last = candidate.lastIndexOf('}');
  if (first !== -1 && last > first) candidate = candidate.slice(first, last + 1);
  try {
    return JSON.parse(candidate);
  } catch {
    return JSON.parse(escapeLatexForJson(candidate)); // unescaped LaTeX like $\frac{1}{2}$
  }
}

function validate<S extends z.ZodType>(schema: S, raw: unknown): z.ZodSafeParseResult<z.output<S>> {
  return schema.safeParse(repairLatexInObject(dropNulls(raw)));
}

function retryMessages(prompt: string, previous: string, issues: string): BaseMessageLike[] {
  return [
    ['user', prompt],
    ['assistant', previous],
    ['user', `Your previous response failed validation:\n${issues}\n\nReturn a corrected response that satisfies every requirement.`],
  ];
}

/**
 * Ask for output matching `schema`, using OpenAI strict structured output.
 */
export async function generateStructured<S extends z.ZodType>(
  task: LLMTask,
  schema: S,
  prompt: string,
  opts: { name: string }
): Promise<z.output<S>> {
  const model = modelFor(task);
  const llm = getChatModel(task)
    .withStructuredOutput(toStrictJsonSchema(schema), { name: opts.name, method: 'jsonSchema', strict: true, includeRaw: true })
    .withConfig({ runName: task });

  let input: BaseMessageLike[] = [['user', prompt]];
  let issues = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    const { raw, parsed } = await llm.invoke(input);
    recordUsage(task, model, raw);
    const result = validate(schema, parsed);
    if (result.success) return result.data;
    issues = z.prettifyError(result.error);
    logger.warn(`[llm:${task}] attempt ${attempt} failed validation: ${issues}`);
    input = retryMessages(prompt, JSON.stringify(parsed ?? messageText(raw)), issues);
  }
  throw new LLMOutputError(task, issues);
}

/**
 * Same contract as generateStructured, but lets the model use OpenAI's hosted
 * web search. The Responses API combines hosted tools with strict structured
 * output (text.format), so the reply is schema-shaped JSON; it is still
 * validated with Zod, with one corrective retry.
 */
export async function generateStructuredWithWebSearch<S extends z.ZodType>(
  task: LLMTask,
  schema: S,
  prompt: string
): Promise<z.output<S>> {
  const model = modelFor(task);
  const llm = getChatModel(task)
    .bindTools([{ type: 'web_search' }], {
      // Free-form JSON from gpt-4.1-mini was malformed in about half of the web-search replies.
      response_format: { type: 'json_schema', json_schema: { name: task, schema: toStrictJsonSchema(schema), strict: true } },
    })
    .withConfig({ runName: task });

  let input: BaseMessageLike[] = [['user', prompt]];
  let issues = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    const response = await llm.invoke(input);
    recordUsage(task, model, response);
    const text = messageText(response);
    try {
      const result = validate(schema, parseJsonFromText(text));
      if (result.success) return result.data;
      issues = z.prettifyError(result.error);
    } catch (e) {
      issues = `Response was not valid JSON (${(e as Error).message}).`;
    }
    logger.warn(`[llm:${task}] attempt ${attempt} failed validation: ${issues}`);
    input = retryMessages(prompt, text, issues);
  }
  throw new LLMOutputError(task, issues);
}

/** Plain-text generation. */
export async function generateText(task: LLMTask, prompt: string | BaseMessageLike[]): Promise<string> {
  const response = await getChatModel(task).withConfig({ runName: task }).invoke(prompt);
  recordUsage(task, modelFor(task), response);
  return messageText(response).trim();
}

/** Streaming text generation (tutor chat). */
export async function* streamText(task: LLMTask, messages: BaseMessageLike[]): AsyncGenerator<string> {
  const stream = await getChatModel(task, { streaming: true }).withConfig({ runName: task }).stream(messages);
  let final: unknown;
  for await (const chunk of stream) {
    final = final ? (final as { concat: (c: unknown) => unknown }).concat(chunk) : chunk;
    const text = messageText(chunk);
    if (text) yield text;
  }
  recordUsage(task, modelFor(task), final);
}

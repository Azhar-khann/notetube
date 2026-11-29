/**
 * OpenAI prices and the pre-run cost estimate.
 *
 * Prices checked on 2026-11-29 at https://developers.openai.com/api/docs/pricing
 * (standard tier, USD per 1M tokens). Update them here when OpenAI changes them.
 */
import type { Usage } from './context';

export const PRICES_CHECKED = '2026-11-29, developers.openai.com/api/docs/pricing (standard tier)';

interface Rates { input: number; cachedInput: number; output: number }
interface ModelPrice extends Rates {
  /** GPT-6 models charge more when a request has more than this many input tokens. */
  longContext?: Rates & { aboveInputTokens: number };
  /** gpt-4.1-mini bills web-search content as a fixed block of input tokens per call. */
  webSearchBlockTokens?: number;
}

export const PRICES: Record<string, ModelPrice> = {
  'gpt-6-luna': { input: 0.10, cachedInput: 0.01, output: 0.50, longContext: { aboveInputTokens: 272_000, input: 0.20, cachedInput: 0.02, output: 0.75 } },
  'gpt-6.1-terra': { input: 1.00, cachedInput: 0.05, output: 5.00, longContext: { aboveInputTokens: 272_000, input: 2.00, cachedInput: 0.10, output: 7.50 } },
  'gpt-6.2-sol': { input: 2.00, cachedInput: 0.10, output: 10.00, longContext: { aboveInputTokens: 272_000, input: 4.00, cachedInput: 0.20, output: 15.00 } },
  'gpt-4.1-mini': { input: 0.40, cachedInput: 0.10, output: 1.60, webSearchBlockTokens: 8_000 },
};

/**
 * Hosted web search: $10 per 1k calls. Search content tokens are billed at the
 * model's input rate; for GPT-6 models they are assumed to be part of the
 * reported input tokens (the pricing page doesn't say how they are reported).
 */
export const WEB_SEARCH_PER_CALL_USD = 10 / 1000;

export function priceFor(model: string): ModelPrice {
  const price = PRICES[model];
  if (!price) throw new Error(`No price for model "${model}". Add it to evals/pricing.ts before running it.`);
  return price;
}

export function costOf(model: string, u: Usage): number {
  const p = priceFor(model);
  const rates = p.longContext && u.inputTokens > p.longContext.aboveInputTokens ? p.longContext : p;
  const cached = Math.min(u.cachedInputTokens, u.inputTokens);
  const tokens = ((u.inputTokens - cached) * rates.input + cached * rates.cachedInput + u.outputTokens * rates.output) / 1e6;
  const search = u.webSearchCalls * (WEB_SEARCH_PER_CALL_USD + ((p.webSearchBlockTokens ?? 0) * p.input) / 1e6);
  return tokens + search;
}

// ---------------------------------------------------------------------------
// Estimate
// ---------------------------------------------------------------------------

/** Tokens in a transcript formatted with timestamps, from its length or (before it's fetched) the video's length. */
export const transcriptTokens = (chars: number | undefined, durationSec: number) =>
  chars !== undefined ? Math.ceil(chars / 4) : Math.ceil(durationSec * 4.7);

/** Rough topic count, used only for the estimate (the pilot's 10-minute video had 3-4 topics). */
const topicCount = (durationSec: number) => Math.max(3, Math.ceil(durationSec / 450));

interface CallEstimate { what: string; input: number; output: number; webSearchCalls?: number }

/**
 * Per-step token estimates, calibrated on the 2-video pilot (2026-11-29; see
 * `pnpm eval --calibrate`). Coefficients for long videos are extrapolated, so
 * run.ts adds a safety margin. `output` excludes reasoning tokens, which are
 * added with REASONING_MULTIPLIER.
 */
export function pipelineCalls(T: number, durationSec: number): CallEstimate[] {
  const topics = topicCount(durationSec);
  const breakdownOut = 0.08 * T + 800;
  return [
    { what: 'breakdown', input: T + 1_000 * Math.ceil(durationSec / 7200), output: breakdownOut },
    { what: 'simplifiedChapters', input: breakdownOut + 600, output: 0.5 * breakdownOut },
    { what: 'description', input: 0.1 * breakdownOut + 150, output: 40 },
    { what: 'titleOverview', input: 0.15 * breakdownOut + 400, output: 120 },
    { what: 'topicEnhancement', input: topics * (0.05 * breakdownOut + 1_200), output: topics * 300 },
    { what: 'keyTakeaways', input: 0.6 * breakdownOut + 700, output: 300 },
    { what: 'mindMap', input: 0.3 * breakdownOut + 500, output: 1_500 + 0.02 * T },
    { what: 'quiz', input: topics * Math.min(2_700, 700 + T / topics), output: topics * 400 },
    { what: 'readings', input: 20_000, output: 900, webSearchCalls: 2 },
    { what: 'topicRouting', input: 3 * (0.1 * breakdownOut + 450), output: 3 * 60 },
    { what: 'chat', input: 3 * (Math.min(T, (T / topics) * 1.5) + 800), output: 3 * 350 },
  ];
}

export function questionCalls(T: number): CallEstimate[] {
  return [{ what: 'chatQuestions', input: T + 700, output: 600 }];
}

export function judgeCalls(T: number, durationSec: number): CallEstimate[] {
  const topics = topicCount(durationSec);
  const breakdownOut = 0.08 * T + 800;
  return [
    { what: 'judge-breakdown', input: T + 0.3 * breakdownOut + 400, output: 300 },
    { what: 'judge-chapters', input: 3 * (Math.min(T / 6, 10_000) + 600), output: 3 * 150 },
    // At most 8 questions are judged (judge/run.ts QUIZ_JUDGE_LIMIT), in one call per topic they come from.
    { what: 'judge-quiz', input: Math.min(topics, 8) * (Math.min(T / topics, 10_000) + 800), output: Math.min(8, 3 * topics) * 175 },
    { what: 'judge-chat', input: 3 * 1_500, output: 3 * 150 },
    { what: 'judge-readings', input: 2_500, output: 450 },
  ];
}

/**
 * Reasoning tokens as a multiple of visible output, by effort. The pilot saw
 * 0-0.3 at low (luna, terra) and medium (sol); these include some headroom.
 */
export const REASONING_MULTIPLIER: Record<string, number> = { none: 0, low: 0.4, medium: 0.6, high: 1.5, xhigh: 3, max: 5 };

/** Long videos are extrapolated from short ones, so the printed estimate is padded by this factor. */
export const ESTIMATE_SAFETY_MARGIN = 1.3;

export function costOfEstimate(model: string, effort: string, calls: CallEstimate[]): number {
  const mult = REASONING_MULTIPLIER[effort] ?? 1;
  return ESTIMATE_SAFETY_MARGIN * calls.reduce(
    (usd, c) =>
      usd + costOf(model, {
        inputTokens: Math.ceil(c.input),
        cachedInputTokens: 0,
        outputTokens: Math.ceil(c.output * (1 + mult)),
        reasoningTokens: 0,
        webSearchCalls: c.webSearchCalls ?? 0,
      }),
    0
  );
}

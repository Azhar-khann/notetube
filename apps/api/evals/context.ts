/**
 * Which eval step an LLM call belongs to. Steps run concurrently (several
 * videos, several topics), so the context travels with the async call chain.
 */
import { AsyncLocalStorage } from 'async_hooks';
import { format } from 'util';
import logger from '../lib/logger';
import { errText, sum } from './util';

export interface Usage {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number; // includes reasoning tokens, as OpenAI bills them
  reasoningTokens: number;
  webSearchCalls: number;
}

export interface CallRecord extends Usage {
  model: string;
  path: string;
  key: string;
  cached: boolean; // replayed from .cache (cost was paid on an earlier run)
  retry: boolean; // the corrective retry after a reply failed Zod validation
  latencyMs: number; // as measured when the call was first made, including failed attempts before it
  failedAttempts: number; // timeouts and HTTP errors the OpenAI SDK retried before this call succeeded
  ttftMs?: number; // streaming only: time to the first text token
  costUsd: number;
}

export interface StepContext {
  videoId: string;
  model: string; // the model every call in this step must use
  step: string;
  item?: string; // topic or question index, for per-item steps
  calls: CallRecord[];
  pendingFailures: { ms: number; what: string }[]; // failed attempts not yet followed by a success
  logged: string[]; // warnings and errors the app logged during the step
  loggedErrors: number;
}

export const stepContext = new AsyncLocalStorage<StepContext>();

export interface StepRecord<T = unknown> {
  step: string;
  item?: string;
  ok: boolean;
  error?: string;
  value?: T;
  calls: number;
  retries: number;
  failedAttempts: number; // transport-level: timeouts, 429s and 5xx that the SDK retried
  latencyMs: number; // sum of this item's calls (they run one after another), failed attempts included
  ttftMs?: number;
  costUsd: number; // what the calls cost when they were made
  newCostUsd: number; // what this run actually paid
  inputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  webSearchCalls: number;
  logged: string[];
}

/**
 * Run one step inside its own context and summarise its calls.
 * `failOnLoggedError` is for app functions that log and swallow their errors.
 */
export async function runStep<T>(
  where: { videoId: string; model: string; step: string; item?: string },
  fn: () => Promise<T>,
  opts: { failOnLoggedError?: boolean } = {}
): Promise<StepRecord<T>> {
  const ctx: StepContext = { ...where, calls: [], pendingFailures: [], logged: [], loggedErrors: 0 };
  let value: T | undefined;
  let error: string | undefined;
  try {
    value = await stepContext.run(ctx, fn);
    if (opts.failOnLoggedError && ctx.loggedErrors > 0) error = `the app logged an error and carried on: ${ctx.logged.find((l) => l.startsWith('error'))}`;
  } catch (e) {
    error = errText(e);
  }
  const calls = ctx.calls;
  return {
    step: where.step,
    item: where.item,
    ok: error === undefined,
    error,
    value: error === undefined ? value : undefined,
    calls: calls.length,
    retries: calls.filter((c) => c.retry).length,
    failedAttempts: sum(calls.map((c) => c.failedAttempts)) + ctx.pendingFailures.length,
    latencyMs: sum(calls.map((c) => c.latencyMs)) + sum(ctx.pendingFailures.map((f) => f.ms)),
    ttftMs: calls.find((c) => c.ttftMs !== undefined)?.ttftMs,
    costUsd: sum(calls.map((c) => c.costUsd)),
    newCostUsd: sum(calls.filter((c) => !c.cached).map((c) => c.costUsd)),
    inputTokens: sum(calls.map((c) => c.inputTokens)),
    outputTokens: sum(calls.map((c) => c.outputTokens)),
    reasoningTokens: sum(calls.map((c) => c.reasoningTokens)),
    webSearchCalls: sum(calls.map((c) => c.webSearchCalls)),
    logged: ctx.logged.slice(0, 20),
  };
}

/**
 * Route the app's log output into the current step instead of the terminal.
 * Outside a step (or with `verbose`), logs print as usual.
 */
export function captureAppLogs(verbose = false) {
  logger.level = 'warn'; // drop the pipeline's info logs, as the smoke script does
  const wrap = (level: 'warn' | 'error', print: (...args: any[]) => unknown) =>
    (...args: any[]) => {
      const ctx = stepContext.getStore();
      if (ctx) {
        ctx.logged.push(`${level}: ${errText(format(...args.map((a) => (a instanceof Error ? a.message : a))), 240)}`);
        if (level === 'error') ctx.loggedErrors++;
      }
      if (!ctx || verbose) print(...args);
    };
  const loggerWarn = logger.warn.bind(logger);
  const loggerError = logger.error.bind(logger);
  (logger as any).warn = wrap('warn', loggerWarn);
  (logger as any).error = wrap('error', loggerError);
  console.warn = wrap('warn', console.warn.bind(console));
  console.error = wrap('error', console.error.bind(console));
}

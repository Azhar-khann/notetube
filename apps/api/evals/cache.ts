/**
 * HTTP-level cache for every OpenAI call the eval makes, installed through the
 * `setLLMFetch` seam in lib/llm.ts.
 *
 * Key: .cache/llm/<videoId>/<model>/<step>/<sha256(path + request body)>.json.
 * The request body holds the full prompt, model, schema and parameters, so a
 * changed prompt is a cache miss and an unchanged one replays for free. Each
 * entry keeps the original latency, so replayed runs report real timings.
 */
import { setLLMFetch } from '../lib/llm';
import { costOf } from './pricing';
import { stepContext, type Usage } from './context';
import { cachePath, canonicalJson, errText, readJson, safeName, sha256, sum, writeJson } from './util';

interface CacheEntry {
  version: 1;
  createdAt: string;
  path: string;
  model: string;
  step: string;
  contentType: string;
  body: string; // JSON, or the raw SSE text for streams
  latencyMs: number;
  ttftMs?: number;
  failedAttempts?: { ms: number; what: string }[]; // attempts the SDK retried before this one succeeded
}

export interface Spend {
  budgetUsd: number;
  spentUsd: number;
  newCalls: number;
  replayedCalls: number;
  stopped?: string; // why new calls were refused, if they were
}

/**
 * Refuse a call with a 400 the OpenAI SDK won't retry. (An error thrown from
 * fetch would be retried and then surface only as "Connection error.")
 */
function refuse(message: string): Response {
  return new Response(JSON.stringify({ error: { message, type: 'eval_harness', code: null, param: null } }), {
    status: 400,
    headers: { 'content-type': 'application/json', 'x-should-retry': 'false' },
  });
}

export const requestKey = (path: string, body: unknown) => sha256(`${path}\n${canonicalJson(body)}`);

const RETRY_MARKER = 'Your previous response failed validation'; // see retryMessages() in lib/llm.ts

/** Chat Completions sends `messages`; the Responses API sends `input`. */
export function isRetryRequest(body: any): boolean {
  const messages: any[] = Array.isArray(body?.messages) ? body.messages : Array.isArray(body?.input) ? body.input : [];
  return JSON.stringify(messages[messages.length - 1]?.content ?? '').includes(RETRY_MARKER);
}

function sseEvents(text: string): any[] {
  return text
    .split('\n')
    .filter((l) => l.startsWith('data:'))
    .map((l) => l.slice(5).trim())
    .filter((d) => d && d !== '[DONE]')
    .flatMap((d) => { try { return [JSON.parse(d)]; } catch { return []; } });
}

function usageFrom(u: any, output?: any[]): Usage {
  const chat = u && 'prompt_tokens' in u;
  return {
    inputTokens: (chat ? u.prompt_tokens : u?.input_tokens) ?? 0,
    cachedInputTokens: (chat ? u.prompt_tokens_details?.cached_tokens : u?.input_tokens_details?.cached_tokens) ?? 0,
    outputTokens: (chat ? u.completion_tokens : u?.output_tokens) ?? 0,
    reasoningTokens: (chat ? u.completion_tokens_details?.reasoning_tokens : u?.output_tokens_details?.reasoning_tokens) ?? 0,
    webSearchCalls: (output ?? []).filter((o) => o?.type === 'web_search_call').length,
  };
}

/** Token usage (and hosted web-search calls) from a Chat Completions or Responses body, streamed or not. */
export function parseUsage(body: string): Usage {
  const trimmed = body.trimStart();
  if (!trimmed.startsWith('{')) {
    const events = sseEvents(body);
    const done = events.find((e) => e.type === 'response.completed')?.response;
    if (done) return usageFrom(done.usage, done.output);
    const withUsage = [...events].reverse().find((e) => e.usage);
    return usageFrom(withUsage?.usage);
  }
  const json = JSON.parse(trimmed);
  return usageFrom(json.usage, json.output);
}

/** True once a streamed event carries visible text. */
function hasText(event: any): boolean {
  return !!event?.choices?.[0]?.delta?.content || (event?.type === 'response.output_text.delta' && !!event.delta);
}

async function readBody(res: Response, start: number, stream: boolean): Promise<{ text: string; ttftMs?: number }> {
  if (!res.body) return { text: await res.text() };
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let ttftMs: number | undefined;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    text += chunk;
    if (stream && ttftMs === undefined && sseEvents(chunk).some(hasText)) ttftMs = performance.now() - start;
  }
  return { text: text + decoder.decode(), ttftMs };
}

/** At most `max` network calls in flight; long videos fan out to dozens of per-topic calls. */
function limiter(max: number) {
  let active = 0;
  const queue: (() => void)[] = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active >= max) await new Promise<void>((resolve) => queue.push(resolve));
    active++;
    try {
      return await fn();
    } finally {
      active--;
      queue.shift()?.();
    }
  };
}

/**
 * Install the caching fetch. `offline` replays the cache only (used by --rejudge
 * for pipeline steps); `realFetch` is injectable for tests.
 */
export function installCachingFetch(opts: { spend: Spend; offline?: () => boolean; realFetch?: typeof fetch; maxInFlight?: number }) {
  const realFetch = opts.realFetch ?? globalThis.fetch;
  const { spend } = opts;
  const limit = limiter(opts.maxInFlight ?? 8);

  setLLMFetch((async (url: string | URL, init?: RequestInit) => {
    const ctx = stepContext.getStore();
    if (!ctx) throw new Error('LLM call made outside an eval step');
    const path = new URL(String(url)).pathname.replace(/^\/v1/, '');
    const body = JSON.parse(String(init?.body ?? '{}'));
    if (body.model !== ctx.model) return refuse(`eval harness: step "${ctx.step}" expected model ${ctx.model} but the request used ${body.model}`);

    const key = requestKey(path, body);
    const file = cachePath('llm', ctx.videoId, safeName(ctx.model), ctx.step, `${key}.json`);
    let entry = readJson<CacheEntry>(file);
    const replayed = !!entry;

    if (!entry) {
      if (opts.offline?.()) return refuse(`eval harness: no cached response for "${ctx.step}", and this run makes no new pipeline calls`);
      if (spend.spentUsd >= spend.budgetUsd) {
        spend.stopped = `this run spent $${spend.spentUsd.toFixed(2)}, reaching the --budget of $${spend.budgetUsd.toFixed(2)}`;
        return refuse(`eval harness: stopped because ${spend.stopped}`);
      }
      const fetched = await limit(async () => {
        const start = performance.now(); // after waiting for a slot, so latency is the API's
        const failed = (what: string) => ctx.pendingFailures.push({ ms: Math.round(performance.now() - start), what });
        let res: Response;
        try {
          res = await realFetch(url, init);
          if (!res.ok) { failed(`HTTP ${res.status}`); return { res }; } // the SDK retries 429/5xx itself; failures are never cached
          return { res, start, ...(await readBody(res, start, !!body.stream)), end: performance.now() };
        } catch (e) {
          failed(errText(e, 120)); // e.g. the SDK's request timeout aborting the call
          throw e;
        }
      });
      if (!('text' in fetched)) return fetched.res;
      const { res, text, ttftMs } = fetched;
      entry = {
        version: 1,
        createdAt: new Date().toISOString(),
        path,
        model: ctx.model,
        step: ctx.step,
        contentType: res.headers.get('content-type') ?? 'application/json',
        body: text,
        latencyMs: Math.round(fetched.end - fetched.start),
        ttftMs: ttftMs === undefined ? undefined : Math.round(ttftMs),
        failedAttempts: ctx.pendingFailures.splice(0),
      };
      writeJson(file, entry);
    }

    const usage = parseUsage(entry.body);
    const costUsd = costOf(ctx.model, usage);
    const failures = entry.failedAttempts ?? [];
    ctx.calls.push({
      ...usage, model: ctx.model, path, key, cached: replayed, retry: isRetryRequest(body),
      latencyMs: entry.latencyMs + sum(failures.map((f) => f.ms)), failedAttempts: failures.length, ttftMs: entry.ttftMs, costUsd,
    });
    if (replayed) spend.replayedCalls++;
    else { spend.newCalls++; spend.spentUsd += costUsd; }

    return new Response(entry.body, { status: 200, headers: { 'content-type': entry.contentType } });
  }) as typeof fetch);
}

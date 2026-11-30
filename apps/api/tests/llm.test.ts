import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  generateStructured, generateStructuredWithWebSearch, generateText, streamText,
  LLMOutputError, getChatModel, modelFor, onLLMUsage, type UsageRecord,
} from '../lib/llm';
import { fakeOpenAI, resetFakeOpenAI } from './helpers/fakeOpenAI';

const Schema = z.object({
  title: z.string().min(3).max(20),
  count: z.number().min(0).max(3),
  note: z.string().optional(),
});

beforeEach(() => {
  delete process.env.LLM_MODEL;
  delete process.env.LLM_MODEL_VIDEO_BREAKDOWN;
  delete process.env.LLM_REASONING_EFFORT;
  delete process.env.LLM_REASONING_EFFORT_TITLE_AND_OVERVIEW;
});
afterEach(resetFakeOpenAI);

describe('client options', () => {
  it('times out after 2 minutes, so stalled calls are retried', () => {
    expect(getChatModel('videoBreakdown').timeout).toBe(120_000);
  });
});

describe('model selection', () => {
  it('defaults to gpt-6.1-terra for the breakdown and description, gpt-6-luna for everything else', () => {
    expect(modelFor('videoBreakdown')).toBe('gpt-6.1-terra');
    expect(modelFor('videoDescription')).toBe('gpt-6.1-terra');
    expect(modelFor('chat')).toBe('gpt-6-luna');
    expect(modelFor('quizQuestions')).toBe('gpt-6-luna');
  });

  it('LLM_MODEL replaces every default, and LLM_MODEL_<TASK> overrides one task', () => {
    process.env.LLM_MODEL = 'gpt-4.1-mini';
    expect(modelFor('chat')).toBe('gpt-4.1-mini');
    expect(modelFor('videoDescription')).toBe('gpt-4.1-mini');
    process.env.LLM_MODEL_VIDEO_BREAKDOWN = 'gpt-6-luna';
    expect(modelFor('videoBreakdown')).toBe('gpt-6-luna');
  });
});

describe('generateStructured', () => {
  it('sends a strict JSON schema and the task temperature to gpt-4.1-mini', async () => {
    process.env.LLM_MODEL = 'gpt-4.1-mini';
    const requests = fakeOpenAI([JSON.stringify({ title: 'Arrays', count: 2, note: null })]);
    const result = await generateStructured('titleAndOverview', Schema, 'prompt', { name: 'test' });

    expect(result).toEqual({ title: 'Arrays', count: 2 });
    const { path, body } = requests[0];
    expect(path).toBe('/chat/completions');
    expect(body.model).toBe('gpt-4.1-mini');
    expect(body.temperature).toBe(0.2);
    expect(body.reasoning_effort).toBeUndefined();
    expect(body.response_format.type).toBe('json_schema');
    expect(body.response_format.json_schema.strict).toBe(true);
    const schema = body.response_format.json_schema.schema;
    expect(schema.required).toEqual(['title', 'count', 'note']);
    expect(schema.additionalProperties).toBe(false);
    expect(schema.properties.title.maxLength).toBeUndefined(); // unsupported in strict mode, enforced by Zod instead
  });

  it('sends reasoning effort and no temperature to gpt-6-luna', async () => {
    process.env.LLM_MODEL = 'gpt-6-luna';
    process.env.LLM_REASONING_EFFORT = 'medium';
    const requests = fakeOpenAI([JSON.stringify({ title: 'Arrays', count: 1, note: null })]);
    await generateStructured('titleAndOverview', Schema, 'prompt', { name: 'test' });

    expect(requests[0].body.model).toBe('gpt-6-luna');
    expect(requests[0].body.temperature).toBeUndefined();
    expect(requests[0].body.reasoning_effort).toBe('medium');
  });

  it('honours a per-task reasoning effort override', async () => {
    process.env.LLM_REASONING_EFFORT = 'low';
    process.env.LLM_REASONING_EFFORT_TITLE_AND_OVERVIEW = 'high';
    const requests = fakeOpenAI([JSON.stringify({ title: 'Arrays', count: 1, note: null })]);
    await generateStructured('titleAndOverview', Schema, 'prompt', { name: 'test' });
    await generateStructured('keyTakeaways', Schema, 'prompt', { name: 'test' });

    expect(requests.map((r) => r.body.reasoning_effort)).toEqual(['high', 'low']);
  });

  it('retries once with the validation errors when output breaks a Zod rule', async () => {
    const requests = fakeOpenAI([
      JSON.stringify({ title: 'A title that is far too long for the limit', count: 1, note: null }),
      JSON.stringify({ title: 'Short title', count: 1, note: null }),
    ]);
    const result = await generateStructured('quizTitle', Schema, 'prompt', { name: 'test' });

    expect(result.title).toBe('Short title');
    expect(requests).toHaveLength(2);
    const retryMessages = requests[1].body.messages;
    expect(retryMessages).toHaveLength(3);
    expect(retryMessages[2].content).toMatch(/failed validation/);
  });

  it('throws LLMOutputError after a second invalid reply', async () => {
    fakeOpenAI([JSON.stringify({ title: 'x', count: 9, note: null })]);
    await expect(generateStructured('quizTitle', Schema, 'prompt', { name: 'test' })).rejects.toBeInstanceOf(LLMOutputError);
  });

  it('repairs LaTeX that collided with JSON escapes', async () => {
    // A single backslash before "frac" is the JSON escape \f (form feed).
    fakeOpenAI(['{"title": "Fractions", "count": 0, "note": "Half is $\\frac{1}{2}$ and $a \\times b$"}']);
    const result = await generateStructured('keyTakeaways', Schema, 'prompt', { name: 'test' });
    expect(result.note).toBe('Half is $\\frac{1}{2}$ and $a \\times b$');
  });

  it('reports token usage', async () => {
    const usage: UsageRecord[] = [];
    const stop = onLLMUsage((u) => usage.push(u));
    fakeOpenAI([JSON.stringify({ title: 'Arrays', count: 2, note: null })]);
    await generateStructured('mindMap', Schema, 'prompt', { name: 'test' });
    stop();
    expect(usage).toEqual([{ task: 'mindMap', model: 'gpt-6-luna', inputTokens: 12, outputTokens: 4 }]);
  });
});

describe('generateStructuredWithWebSearch', () => {
  it('uses the Responses API web_search tool with a strict JSON schema', async () => {
    const requests = fakeOpenAI(['{"title": "Readings", "count": 3, "note": null}']);
    const result = await generateStructuredWithWebSearch('readings', Schema, 'prompt');

    expect(result).toEqual({ title: 'Readings', count: 3 });
    expect(requests[0].path).toBe('/responses');
    expect(requests[0].body.tools).toEqual([{ type: 'web_search' }]);
    // Free-form JSON from gpt-4.1-mini was often malformed; strict text.format prevents that.
    const format = requests[0].body.text.format;
    expect(format).toMatchObject({ type: 'json_schema', name: 'readings', strict: true });
    expect(format.schema.required).toEqual(['title', 'count', 'note']);
    expect(format.schema.additionalProperties).toBe(false);
  });

  it('retries once with the validation errors when a web-search reply breaks a Zod rule', async () => {
    const requests = fakeOpenAI(['{"title": "Readings", "count": 9, "note": null}', '{"title": "Readings", "count": 1, "note": null}']);
    const result = await generateStructuredWithWebSearch('readings', Schema, 'prompt');
    expect(result.count).toBe(1);
    expect(requests).toHaveLength(2);
    expect(JSON.stringify(requests[1].body.input)).toMatch(/failed validation/);
  });
});

describe('text generation', () => {
  it('returns plain text', async () => {
    fakeOpenAI(['  A one-line description.  ']);
    expect(await generateText('videoDescription', 'prompt')).toBe('A one-line description.');
  });

  it('streams chat tokens', async () => {
    const requests = fakeOpenAI(['Hello there']);
    let out = '';
    for await (const token of streamText('chat', [['system', 's'], ['user', 'hi']])) out += token;
    expect(out).toBe('Hello there');
    expect(requests[0].body.stream).toBe(true);
  });
});

import { setLLMFetch } from '../../lib/llm';

export interface CapturedRequest {
  path: string;
  body: any;
}

/**
 * Install a fake OpenAI endpoint. `replies` are returned in order as the
 * assistant's text output (Chat Completions or Responses API, matching the
 * request). Returns the list of captured requests.
 */
export function fakeOpenAI(replies: string[]): CapturedRequest[] {
  const captured: CapturedRequest[] = [];
  let i = 0;
  setLLMFetch((async (url: string | URL, init?: RequestInit) => {
    const path = String(url).replace(/^https:\/\/api\.openai\.com\/v1/, '');
    const body = JSON.parse(String(init?.body));
    captured.push({ path, body });
    const text = replies[Math.min(i++, replies.length - 1)];

    if (body.stream) {
      const enc = new TextEncoder();
      const events = [
        { choices: [{ index: 0, delta: { role: 'assistant', content: text }, finish_reason: null }] },
        { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 7, completion_tokens: 3, total_tokens: 10 } },
      ].map((e) => `data: ${JSON.stringify({ id: 'c', object: 'chat.completion.chunk', created: 0, model: body.model, ...e })}\n\n`);
      return new Response(
        new ReadableStream({ start(c) { [...events, 'data: [DONE]\n\n'].forEach((e) => c.enqueue(enc.encode(e))); c.close(); } }),
        { headers: { 'content-type': 'text/event-stream' } }
      );
    }

    const payload = path.endsWith('/responses')
      ? {
          id: 'resp', object: 'response', created_at: 0, status: 'completed', model: body.model,
          output: [{ type: 'message', id: 'msg', role: 'assistant', status: 'completed', content: [{ type: 'output_text', text, annotations: [] }] }],
          usage: { input_tokens: 12, output_tokens: 4, total_tokens: 16, input_tokens_details: { cached_tokens: 0 }, output_tokens_details: { reasoning_tokens: 0 } },
        }
      : {
          id: 'chat', object: 'chat.completion', created: 0, model: body.model,
          choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
          usage: { prompt_tokens: 12, completion_tokens: 4, total_tokens: 16 },
        };
    return new Response(JSON.stringify(payload), { headers: { 'content-type': 'application/json' } });
  }) as typeof fetch);
  return captured;
}

export function resetFakeOpenAI() {
  setLLMFetch(undefined);
}

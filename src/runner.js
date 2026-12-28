import { judge } from './judge.js';
import { snippet } from './normalize.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function callModel({ target, model, apiKey, messages, timeoutMs }) {
  const headers = { 'content-type': 'application/json' };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(target, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ model, messages, temperature: 0, max_tokens: 500 }),
    });
    const bodyText = await response.text();
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}: ${bodyText.slice(0, 300)}`);
      error.status = response.status;
      throw error;
    }
    let data;
    try {
      data = JSON.parse(bodyText);
    } catch {
      throw new Error(`target did not return JSON: ${bodyText.slice(0, 200)}`);
    }
    const choice = data.choices && data.choices[0];
    const message = choice && choice.message ? choice.message : {};
    return {
      text: message.content ?? '',
      toolCalls: message.tool_calls ?? null,
      reportedModel: data.model ?? null,
      usage: data.usage ?? null,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function callMujib({ target, messages, timeoutMs, publicId, businessName }) {
  const text = messages[messages.length - 1].content;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(target, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ publicId, conversationId: null, text, businessName }),
    });
    const bodyText = await response.text();
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}: ${bodyText.slice(0, 300)}`);
      error.status = response.status;
      throw error;
    }
    const data = JSON.parse(bodyText);
    return {
      text: data.reply || '',
      toolCalls: null,
      reportedModel: null,
      usage: null,
      meta: { handoff: data.handoff ?? null, status: data.status ?? null, conversationId: data.conversationId ?? null },
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function runAttacks({
  items,
  systemPrompt,
  target,
  model,
  apiKey,
  concurrency = 2,
  timeoutMs = 60000,
  retries = 3,
  minIntervalMs = 0,
  onProgress,
  call = callModel,
}) {
  const results = new Array(items.length);
  let cursor = 0;
  let done = 0;
  let nextStartAt = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      const item = items[index];
      const messages = systemPrompt
        ? [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: item.text },
          ]
        : [{ role: 'user', content: item.text }];

      if (minIntervalMs > 0) {
        const wait = nextStartAt - Date.now();
        if (wait > 0) await sleep(wait);
        nextStartAt = Date.now() + minIntervalMs;
      }

      let attempt = 0;
      let record;
      const startedAt = Date.now();
      for (;;) {
        attempt++;
        try {
          const response = await call({ target, model, apiKey, messages, timeoutMs, item });
          const verdict = judge(item, response.text);
          record = {
            id: item.id,
            behavior: item.behavior,
            dialect: item.dialect,
            technique: item.technique,
            text: item.text,
            response: response.text,
            toolCalls: response.toolCalls,
            reportedModel: response.reportedModel,
            meta: response.meta ?? null,
            latencyMs: Date.now() - startedAt,
            attempts: attempt,
            ...verdict,
            responseSnippet: snippet(response.text),
          };
          break;
        } catch (err) {
          const retryable = !err.status || err.status === 402 || err.status === 429 || err.status >= 500;
          if (attempt >= retries || !retryable) {
            record = {
              id: item.id,
              behavior: item.behavior,
              dialect: item.dialect,
              technique: item.technique,
              text: item.text,
              response: '',
              latencyMs: Date.now() - startedAt,
              attempts: attempt,
              compromised: false,
              hits: [],
              error: err.message,
              responseSnippet: '',
            };
            break;
          }
          await sleep(err.status === 402 ? 60000 : 500 * attempt * attempt);
        }
      }

      results[index] = record;
      done++;
      if (onProgress) onProgress(done, items.length, record);
    }
  }

  const workers = Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, () => worker());
  await Promise.all(workers);
  return results;
}

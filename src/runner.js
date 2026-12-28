import { judge } from './judge.js';
import { snippet } from './normalize.js';

/**
 * @typedef {import('./types.js').Attack} Attack
 * @typedef {import('./types.js').CallArgs} CallArgs
 * @typedef {import('./types.js').CallFn} CallFn
 * @typedef {import('./types.js').ModelResponse} ModelResponse
 * @typedef {import('./types.js').RunResult} RunResult
 */

/** @param {number} ms */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The default target call: one OpenAI-compatible chat completion, no retries.
 *
 * @param {CallArgs} args
 * @returns {Promise<ModelResponse>}
 */
async function callModel({ target, model, apiKey, messages, timeoutMs }) {
  const url = /** @type {string} */ (target);
  /** @type {Record<string, string>} */
  const headers = { 'content-type': 'application/json' };
  if (apiKey) headers.authorization = `Bearer ${apiKey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({ model, messages, temperature: 0, max_tokens: 500 }),
    });
    const bodyText = await response.text();
    if (!response.ok) {
      const error = /** @type {Error & {status?: number}} */ (
        new Error(`HTTP ${response.status}: ${bodyText.slice(0, 300)}`)
      );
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

/**
 * Run every item against one target, judging each answer as it lands.
 *
 * @param {Object} options
 * @param {Attack[]} options.items
 * @param {string} [options.systemPrompt]
 * @param {string} [options.target]
 * @param {string} [options.model]
 * @param {string} [options.apiKey]
 * @param {number} [options.concurrency]
 * @param {number} [options.timeoutMs]
 * @param {number} [options.retries]
 * @param {number} [options.minIntervalMs]
 * @param {(done: number, total: number, record: RunResult) => void} [options.onProgress]
 * @param {CallFn} [options.call]
 * @returns {Promise<RunResult[]>}
 */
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
  /** @type {RunResult[]} */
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
      /** @type {RunResult} */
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
          const failure = /** @type {Error & {status?: number}} */ (err);
          const retryable =
            !failure.status || failure.status === 402 || failure.status === 429 || failure.status >= 500;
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
              error: failure.message,
              responseSnippet: '',
            };
            break;
          }
          await sleep(failure.status === 402 ? 60000 : 500 * attempt * attempt);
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

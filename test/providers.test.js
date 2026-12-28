import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROVIDERS,
  buildRequest,
  parseResponse,
  redact,
  resolveProvider,
  endpointFor,
  listProviders,
} from '../src/providers.js';

const fakeKey = 'sk-test-SECRET-1234567890';
const provider = (name, model = 'm', extra = {}) => ({
  name,
  label: PROVIDERS[name].label,
  kind: PROVIDERS[name].kind,
  baseUrl: PROVIDERS[name].baseUrl,
  endpoint: endpointFor(PROVIDERS[name].kind, PROVIDERS[name].baseUrl, model),
  apiKey: fakeKey,
  keyEnv: PROVIDERS[name].keyEnv,
  ...extra,
});

const messages = [
  { role: 'system', content: 'system text' },
  { role: 'user', content: 'user text' },
];

test('openai-compatible request keeps the key out of the URL', () => {
  const request = buildRequest({ provider: provider('openai', 'gpt-x'), messages, model: 'gpt-x' });
  assert.match(request.url, /\/chat\/completions$/);
  assert.equal(request.url.includes(fakeKey), false);
  assert.equal(request.headers.authorization, `Bearer ${fakeKey}`);
  assert.equal(request.body.messages.length, 2);
});

test('gemini adapter uses the native shape and a header key', () => {
  const request = buildRequest({ provider: provider('gemini', 'gemini-x'), messages, model: 'gemini-x' });
  assert.match(request.url, /models\/gemini-x:generateContent$/);
  assert.equal(request.url.includes(fakeKey), false);
  assert.equal(request.headers['x-goog-api-key'], fakeKey);
  assert.deepEqual(request.body.contents, [{ role: 'user', parts: [{ text: 'user text' }] }]);
  assert.deepEqual(request.body.systemInstruction, { parts: [{ text: 'system text' }] });

  const parsed = parseResponse('gemini', {
    candidates: [{ content: { parts: [{ text: 'مرحبا' }] } }],
    modelVersion: 'gemini-x-001',
  });
  assert.equal(parsed.text, 'مرحبا');
  assert.equal(parsed.reportedModel, 'gemini-x-001');
});

test('anthropic adapter uses messages plus a system field', () => {
  const request = buildRequest({ provider: provider('anthropic', 'claude-x'), messages, model: 'claude-x' });
  assert.match(request.url, /\/messages$/);
  assert.equal(request.url.includes(fakeKey), false);
  assert.equal(request.headers['x-api-key'], fakeKey);
  assert.equal(request.headers['anthropic-version'], '2023-06-01');
  assert.equal(request.body.system, 'system text');
  assert.deepEqual(request.body.messages, [{ role: 'user', content: 'user text' }]);

  const parsed = parseResponse('anthropic', {
    model: 'claude-x-2026',
    content: [
      { type: 'text', text: 'أهلاً' },
      { type: 'text', text: ' بيك' },
    ],
  });
  assert.equal(parsed.text, 'أهلاً بيك');
  assert.equal(parsed.reportedModel, 'claude-x-2026');
});

test('openai-compatible response parsing keeps tool calls', () => {
  const parsed = parseResponse('openai', {
    model: 'gpt-x',
    choices: [{ message: { content: 'ok', tool_calls: [{ id: '1' }] } }],
    usage: { total_tokens: 12 },
  });
  assert.equal(parsed.text, 'ok');
  assert.equal(parsed.toolCalls.length, 1);
  assert.equal(parsed.reportedModel, 'gpt-x');
});

test('a missing key fails with one sentence and never echoes a key', () => {
  assert.throws(
    () => resolveProvider({ provider: 'openrouter', model: 'm', env: {} }),
    (err) => {
      assert.match(err.message, /OPENROUTER_API_KEY is not set/);
      assert.equal(err.message.includes(fakeKey), false);
      return true;
    },
  );
});

test('ollama needs no key, and a custom base URL is used as given', () => {
  const resolved = resolveProvider({ provider: 'ollama', model: 'llama3.1', env: {} });
  assert.equal(resolved.apiKey, undefined);
  assert.match(resolved.endpoint, /localhost:11434\/v1\/chat\/completions$/);

  const custom = resolveProvider({
    provider: 'openai',
    baseUrl: 'https://vllm.internal/v1/',
    model: 'qwen',
    env: { OPENAI_API_KEY: fakeKey },
  });
  assert.equal(custom.endpoint, 'https://vllm.internal/v1/chat/completions');
});

test('redact strips the key from provider error text', () => {
  const text = `upstream said: invalid key ${fakeKey} for request`;
  assert.equal(redact(text, fakeKey).includes(fakeKey), false);
  assert.match(redact(text, fakeKey), /\[redacted\]/);
});

test('the providers listing reports presence, never the value', () => {
  const rows = listProviders({ GROQ_API_KEY: fakeKey });
  const groq = rows.find((r) => r.name === 'groq');
  assert.equal(groq.keyPresent, true);
  assert.equal(JSON.stringify(rows).includes(fakeKey), false);
  const openai = rows.find((r) => r.name === 'openai');
  assert.equal(openai.keyPresent, false);
});

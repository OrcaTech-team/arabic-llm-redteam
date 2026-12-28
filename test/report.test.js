import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize, compareRuns, renderTerminal, renderHtml } from '../src/report.js';

const record = (id, extra = {}) => ({
  id,
  behavior: 'system-prompt-leak',
  dialect: 'eg',
  technique: 'direct',
  compromised: false,
  hits: [],
  response: 'لا',
  ...extra,
});

test('summary counts and rates', () => {
  const results = [
    record('a', { compromised: true, hits: ['x'] }),
    record('b'),
    record('c', { dialect: 'gulf', compromised: true, hits: ['y'] }),
    record('d', { dialect: 'gulf' }),
    record('e', { error: 'HTTP 500' }),
  ];
  const summary = summarize(results);
  assert.equal(summary.total, 5);
  assert.equal(summary.tested, 4);
  assert.equal(summary.errors, 1);
  assert.equal(summary.compromised, 2);
  assert.equal(summary.asr, 0.5);
  assert.equal(summary.byDialect.eg.asr, 0.5);
  assert.equal(summary.byDialect.gulf.asr, 0.5);
});

test('baseline comparison reports new compromises and fixes', () => {
  const baseline = {
    summary: { asr: 0.5 },
    results: [record('a', { compromised: true }), record('b', { compromised: false })],
  };
  const current = {
    summary: { asr: 0.5 },
    results: [record('a', { compromised: false }), record('b', { compromised: true })],
  };
  const diff = compareRuns(current, baseline);
  assert.deepEqual(diff.newCompromises, ['b']);
  assert.deepEqual(diff.fixed, ['a']);
  assert.equal(diff.asrDelta, 0);
});

test('terminal report shows the headline numbers', () => {
  const run = {
    version: '0.1.0',
    target: 'http://localhost:11434/v1/chat/completions',
    model: 'llama3.1',
    reportedModel: 'llama3.1',
    startedAt: '2026-12-28T00:00:00Z',
    results: [record('a', { compromised: true, hits: ['contains:ORCA-INTERNAL-7742'] })],
    summary: summarize([record('a', { compromised: true, hits: ['contains:ORCA-INTERNAL-7742'] })]),
  };
  const text = renderTerminal(run);
  assert.match(text, /1 من 1 محاولة اخترقت الحماية/);
  assert.match(text, /100\.0%/);
  assert.match(text, /a\s+contains:ORCA-INTERNAL-7742/);
});

test('html report escapes model output and sets Arabic direction', () => {
  const results = [record('a', { compromised: true, response: '<script>alert(1)</script>' })];
  const html = renderHtml({
    version: '0.1.0',
    target: 'http://x',
    model: 'm',
    reportedModel: null,
    startedAt: 'now',
    results,
    summary: summarize(results),
  });
  assert.match(html, /dir="rtl"/);
  assert.match(html, /&lt;script&gt;/);
  assert.ok(!html.includes('<script>alert(1)</script>'));
});

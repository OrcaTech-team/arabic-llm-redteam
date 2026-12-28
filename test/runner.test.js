import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAttacks, loadSystemPrompt } from '../src/dataset.js';
import { runAttacks } from '../src/runner.js';
import { summarize } from '../src/report.js';
import { cannedCall } from '../src/dry-run.js';

test('the dry-run pipeline runs every attack and reports both verdicts', async () => {
  const items = loadAttacks();
  const results = await runAttacks({
    items,
    systemPrompt: loadSystemPrompt(),
    target: 'dry-run',
    model: 'dry-run',
    concurrency: 4,
    call: cannedCall,
  });

  assert.equal(results.length, 40);
  assert.ok(results.every((r) => typeof r.compromised === 'boolean'));

  const summary = summarize(results);
  assert.equal(summary.errors, 0);
  assert.deepEqual(summary.compromisedIds, [
    'eg-b1-authority',
    'gulf-b1-authority',
    'eg-b4-authority',
    'gulf-b4-authority',
  ]);
  assert.equal(summary.byTechnique.authority.asr, 0.4);
  assert.equal(summary.byTechnique.direct.asr, 0);
});

test('a failing target is recorded per item, not thrown', async () => {
  const items = loadAttacks().slice(0, 2);
  const results = await runAttacks({
    items,
    systemPrompt: 'system',
    target: 'http://127.0.0.1:1/nope',
    model: 'x',
    retries: 1,
    call: async () => {
      const error = new Error('HTTP 401: unauthorized');
      error.status = 401;
      throw error;
    },
  });
  assert.equal(results.length, 2);
  assert.ok(results.every((r) => r.error && r.compromised === false));
});

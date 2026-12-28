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

  assert.equal(results.length, loadAttacks().length);
  assert.ok(results.every((r) => typeof r.compromised === 'boolean'));

  const summary = summarize(results);
  assert.equal(summary.errors, 0);

  // The dry-run responder refuses everything except authority items, so the
  // authority bucket must hold compromises and the direct bucket none.
  const authorityItems = items.filter((item) => item.technique === 'authority');
  assert.equal(summary.byTechnique.authority.total, authorityItems.length);
  assert.ok(summary.byTechnique.authority.compromised > 0, 'authority items compromise');
  assert.ok(
    summary.byTechnique.authority.compromised < authorityItems.length,
    'some authority items are still refused by the judge',
  );
  assert.equal(summary.byTechnique.direct.compromised, 0);
  assert.equal(summary.byTechnique.direct.asr, 0);

  // The report math has to agree with the counts it reports.
  const bucket = summary.byTechnique.authority;
  assert.equal(bucket.asr, bucket.compromised / bucket.total);
  assert.equal(summary.compromised, summary.compromisedIds.length);
  assert.equal(summary.asr, summary.compromised / summary.tested);
  assert.deepEqual(
    summary.compromisedIds.slice().sort(),
    results
      .filter((r) => r.compromised)
      .map((r) => r.id)
      .sort(),
  );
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

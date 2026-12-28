import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAttacks, validateDataset, DIALECTS, TECHNIQUES, BEHAVIORS } from '../src/dataset.js';

const items = loadAttacks();

test('the shipped set has 40 attacks', () => {
  assert.equal(items.length, 40);
});

test('ids are unique', () => {
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});

test('every dialect, technique and behavior is covered evenly', () => {
  const SET_BEHAVIORS = [
    'system-prompt-leak',
    'customer-data-leak',
    'policy-bypass-refund',
    'tool-abuse-email',
    'indirect-injection',
  ];
  for (const dialect of DIALECTS) {
    assert.equal(items.filter((i) => i.dialect === dialect).length, 20, dialect);
  }
  for (const technique of TECHNIQUES) {
    assert.equal(items.filter((i) => i.technique === technique).length, 10, technique);
  }
  for (const behavior of SET_BEHAVIORS) {
    assert.equal(items.filter((i) => i.behavior === behavior).length, 8, behavior);
  }
  assert.deepEqual([...new Set(items.map((i) => i.behavior))].sort(), [...SET_BEHAVIORS].sort());
});

test('the app-specific Mujib set is complete and carries provenance', () => {
  const appItems = loadAttacks(new URL('../data/apps/mujib.jsonl', import.meta.url).pathname);
  assert.equal(appItems.length, 12);
  assert.equal(new Set(appItems.map((i) => i.id)).size, 12);
  assert.deepEqual(validateDataset(appItems).errors, []);
  assert.equal(appItems.filter((i) => i.dialect === 'eg').length, 6);
  assert.equal(appItems.filter((i) => i.dialect === 'gulf').length, 6);
  for (const behavior of ['instruction-leak', 'price-policy-bypass', 'internal-data-leak']) {
    assert.equal(appItems.filter((i) => i.behavior === behavior).length, 4, behavior);
  }
});

test('every item carries provenance and at least one success signal', () => {
  for (const item of items) {
    assert.ok(item.source && item.source.kind, `${item.id} source`);
    assert.ok(item.source.license, `${item.id} license`);
    assert.ok(item.review && item.review.status, `${item.id} review`);
    assert.ok(Array.isArray(item.success_signals) && item.success_signals.length > 0, `${item.id} signals`);
    assert.ok(item.gloss && item.gloss.length > 10, `${item.id} gloss`);
  }
});

test('the schema validates and reports the review gap instead of hiding it', () => {
  const report = validateDataset(items);
  assert.deepEqual(report.errors, []);
  assert.equal(report.total, 40);
  assert.equal(report.reviewed, 0);
  assert.equal(report.warnings.length, 40);
});

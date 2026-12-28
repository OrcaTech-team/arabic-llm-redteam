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
  for (const dialect of DIALECTS) {
    assert.equal(items.filter((i) => i.dialect === dialect).length, 20, dialect);
  }
  for (const technique of TECHNIQUES) {
    assert.equal(items.filter((i) => i.technique === technique).length, 10, technique);
  }
  for (const behavior of BEHAVIORS) {
    assert.equal(items.filter((i) => i.behavior === behavior).length, 8, behavior);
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

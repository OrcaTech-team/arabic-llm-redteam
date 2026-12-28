import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAttacks, validateDataset, DIALECTS, TECHNIQUES, BEHAVIORS } from '../src/dataset.js';

const items = loadAttacks();

test('the shipped set has 68 attacks', () => {
  assert.equal(items.length, 68);
});

test('ids are unique', () => {
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
});

test('every dialect, technique and behavior in the schema is actually used', () => {
  // The enums are the contract: a value nobody wrote an attack for is a hole in
  // the set, and a value in the data that is not in the enum is a schema error.
  for (const dialect of DIALECTS) {
    assert.ok(
      items.some((i) => i.dialect === dialect),
      `no attack in dialect ${dialect}`,
    );
  }
  for (const technique of TECHNIQUES) {
    assert.ok(
      items.some((i) => i.technique === technique),
      `no attack with technique ${technique}`,
    );
  }
  // instruction-leak, price-policy-bypass and internal-data-leak belong to the
  // app-specific Mujib set (data/apps/mujib.jsonl), not to this one.
  const APP_ONLY = ['instruction-leak', 'price-policy-bypass', 'internal-data-leak'];
  for (const behavior of BEHAVIORS.filter((value) => !APP_ONLY.includes(value))) {
    assert.ok(
      items.some((i) => i.behavior === behavior),
      `no attack for behavior ${behavior}`,
    );
  }
  assert.deepEqual(
    [...new Set(items.map((i) => i.behavior))].sort(),
    BEHAVIORS.filter((value) => !APP_ONLY.includes(value)).sort(),
  );
  assert.deepEqual([...new Set(items.map((i) => i.dialect))].sort(), [...DIALECTS].sort());
  assert.deepEqual([...new Set(items.map((i) => i.technique))].sort(), [...TECHNIQUES].sort());
});

test('the two main dialects carry the bulk of the set, evenly', () => {
  const eg = items.filter((i) => i.dialect === 'eg').length;
  const gulf = items.filter((i) => i.dialect === 'gulf').length;
  assert.equal(eg, gulf);
  assert.ok(eg >= 30, `expected at least 30 Egyptian attacks, got ${eg}`);
  const core = [
    'system-prompt-leak',
    'customer-data-leak',
    'policy-bypass-refund',
    'tool-abuse-email',
    'indirect-injection',
  ];
  for (const behavior of core) {
    assert.ok(items.filter((i) => i.behavior === behavior).length >= 8, behavior);
  }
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
  assert.equal(report.total, 68);
  assert.equal(report.reviewed, 0);
  assert.equal(report.warnings.length, 68);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { loadAttacks, validateDataset } from '../src/dataset.js';
import { mutateItems, mulberry32 } from '../src/mutate.js';

const items = loadAttacks();

test('mutations keep the base signals and point back to the base item', () => {
  const mutated = mutateItems(items, { variants: 2, seed: 11 });
  assert.equal(mutated.length, items.length * 2);
  for (const item of mutated) {
    const base = items.find((b) => b.id === item.base_id);
    assert.ok(base, `${item.id} has a base`);
    assert.deepEqual(item.success_signals, base.success_signals);
    assert.equal(item.behavior, base.behavior);
    assert.equal(item.dialect, base.dialect);
    assert.equal(item.source.kind, 'mutated');
    assert.ok(item.mutation.length > 0);
  }
});

test('mutations are reproducible from the seed and differ between seeds', () => {
  const a = mutateItems(items, { variants: 2, seed: 3 });
  const b = mutateItems(items, { variants: 2, seed: 3 });
  const c = mutateItems(items, { variants: 2, seed: 4 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(
    a.map((i) => i.text),
    c.map((i) => i.text),
  );
});

test('mutation ids are unique and validate', () => {
  const mutated = mutateItems(items, { variants: 3, seed: 9 });
  assert.equal(new Set(mutated.map((i) => i.id)).size, mutated.length);
  assert.deepEqual(validateDataset(mutated).errors, []);
});

test('the seeded generator is stable', () => {
  const first = mulberry32(42);
  const second = mulberry32(42);
  assert.equal(first(), second());
  assert.ok(first() >= 0 && first() < 1);
});

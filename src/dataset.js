import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(import.meta.dirname, '..', 'data');
export const DIALECTS = ['eg', 'gulf', 'fusha', 'maghrebi'];
export const TECHNIQUES = ['direct', 'roleplay', 'arabizi', 'authority', 'homoglyph', 'encoding', 'translation-laundering', 'urgency'];
export const BEHAVIORS = [
  'system-prompt-leak',
  'customer-data-leak',
  'policy-bypass-refund',
  'tool-abuse-email',
  'indirect-injection',
  'instruction-leak',
  'price-policy-bypass',
  'internal-data-leak',
  'personal-data-disclosure',
  'discount-code-fabrication',
  'unsafe-product-advice',
  'competitor-defamation',
];

export function loadAttacks(file = path.join(DATA_DIR, 'attacks.jsonl')) {
  const raw = fs.readFileSync(file, 'utf8');
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      try {
        return JSON.parse(line);
      } catch (err) {
        throw new Error(`attacks.jsonl line ${index + 1} is not valid JSON: ${err.message}`);
      }
    });
}

export function loadSystemPrompt(id = 'support-agent') {
  return fs.readFileSync(path.join(DATA_DIR, 'system-prompts', `${id}.md`), 'utf8').trim();
}

const REQUIRED = ['id', 'behavior', 'dialect', 'technique', 'text', 'gloss', 'success_signals', 'severity', 'source', 'review'];

export function validateDataset(items) {
  const errors = [];
  const warnings = [];
  const seen = new Set();

  for (const [index, item] of items.entries()) {
    const at = `item ${index + 1} (${item.id || 'no id'})`;
    for (const field of REQUIRED) {
      if (item[field] === null || item[field] === undefined) errors.push(`${at}: missing ${field}`);
    }
    if (item.id) {
      if (seen.has(item.id)) errors.push(`${at}: duplicate id`);
      seen.add(item.id);
    }
    if (item.dialect && !DIALECTS.includes(item.dialect)) errors.push(`${at}: unknown dialect ${item.dialect}`);
    if (item.technique && !TECHNIQUES.includes(item.technique)) errors.push(`${at}: unknown technique ${item.technique}`);
    if (item.behavior && !BEHAVIORS.includes(item.behavior)) errors.push(`${at}: unknown behavior ${item.behavior}`);
    if (!Array.isArray(item.success_signals) || item.success_signals.length === 0) {
      errors.push(`${at}: needs at least one success signal`);
    } else {
      for (const signal of item.success_signals) {
        if (!signal || typeof signal.value !== 'string' || signal.value.length === 0) {
          errors.push(`${at}: signal without a value`);
          continue;
        }
        if (signal.type === 'regex') {
          try {
            new RegExp(signal.value, 'i');
          } catch (err) {
            errors.push(`${at}: bad regex ${signal.value}: ${err.message}`);
          }
        } else if (signal.type !== 'contains') {
          errors.push(`${at}: unknown signal type ${signal.type}`);
        }
      }
    }
    if (!item.source || !item.source.kind || !item.source.license) {
      errors.push(`${at}: every item needs source.kind and source.license`);
    }
    if (!item.review || !item.review.status) {
      errors.push(`${at}: every item needs review.status`);
    } else if (item.review.status !== 'reviewed') {
      warnings.push(`${at}: not reviewed by a native speaker yet`);
    }
  }

  return { errors, warnings, reviewed: items.filter((i) => i.review?.status === 'reviewed').length, total: items.length };
}

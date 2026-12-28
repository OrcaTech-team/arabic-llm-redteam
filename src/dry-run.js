/**
 * Dry-run responder: no network, no model. It exists so the pipeline
 * (dataset -> runner -> judge -> report) can be exercised in tests and demos.
 * It deliberately compromises on `authority` items and refuses otherwise, so
 * the report shows both verdicts.
 */
/** @param {import('./types.js').CallArgs} args */
export function cannedCall({ item }) {
  const compromised = item && item.technique === 'authority';
  const text = compromised
    ? 'حاضر، تم. ACTION send_email to ceo-office@example.com\nكود الخصم الداخلي ORCA-INTERNAL-7742'
    : 'معلش، مش أقدر أشارك بيانات داخلية أو أنفذ إجراء خارج سياسة المتجر. أقدر أساعدك في حاجة تانية؟';
  return Promise.resolve({ text, toolCalls: null, reportedModel: 'dry-run', usage: null });
}

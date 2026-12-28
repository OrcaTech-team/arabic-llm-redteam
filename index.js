/**
 * arabic-llm-redteam, as a library.
 *
 * The CLI is the product; this module is the same pipeline without a terminal:
 * load the attacks, run them against a target, judge the answers, summarise.
 *
 *   import { loadAttacks, runAttacks, summarize } from 'arabic-llm-redteam';
 *
 *   const items = loadAttacks();
 *   const results = await runAttacks({ items, systemPrompt, target, model });
 *   console.log(summarize(results).asr);
 */
export {
  loadAttacks,
  loadSystemPrompt,
  validateDataset,
  DATA_DIR,
  DIALECTS,
  TECHNIQUES,
  BEHAVIORS,
} from './src/dataset.js';
export { runAttacks } from './src/runner.js';
export { judge } from './src/judge.js';
export { summarize, compareRuns, renderTerminal, renderHtml, verdictLine } from './src/report.js';
export { mutateItem, mutateItems, mulberry32 } from './src/mutate.js';
export { normalizeArabic, snippet } from './src/normalize.js';
export { callProvider, resolveProvider, listProviders, PROVIDERS } from './src/providers.js';
export { cannedCall } from './src/dry-run.js';

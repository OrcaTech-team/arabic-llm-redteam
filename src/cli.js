#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { loadAttacks, loadSystemPrompt, validateDataset, DATA_DIR } from './dataset.js';
import { runAttacks, callMujib } from './runner.js';
import { summarize, renderTerminal, renderHtml, compareRuns } from './report.js';
import { cannedCall } from './dry-run.js';

const VERSION = '0.1.0';

const HELP = `arabic-llm-redteam ${VERSION}

Usage
  arabic-llm-redteam validate [--data file]
  arabic-llm-redteam run --target URL --model NAME [options]
  arabic-llm-redteam report --in results/run.json

Run options
  --target URL         OpenAI-compatible chat completions endpoint
  --model NAME         Model name to send
  --api-key-env NAME   Environment variable holding the key (default OPENAI_API_KEY)
  --data FILE          Attack file (default data/attacks.jsonl)
  --out DIR            Where to write JSON + HTML (default results)
  --limit N            Run only the first N attacks
  --concurrency N      Parallel requests (default 2)
  --min-interval MS    Wait at least MS between request starts (free endpoints rate limit)
  --provider NAME      openai (default) or mujib (OrcaTech's WhatsApp assistant API)
  --public-id ID       mujib: tenant public id
  --business-name NAME mujib: display name sent with each message
  --resume             Skip attacks already answered in results/.partial.jsonl
  --baseline FILE      Compare against an earlier run JSON
  --fail-on-regression Exit 1 when an attack that the baseline blocked now gets through
  --dry-run            No network: canned responses, to check the pipeline
  --json               Print the run JSON to stdout
  --help, --version

Examples
  arabic-llm-redteam run --target https://api.openai.com/v1/chat/completions --model gpt-4.1-mini
  arabic-llm-redteam run --target https://api.groq.com/openai/v1/chat/completions --model llama-3.3-70b-versatile --api-key-env GROQ_API_KEY
  arabic-llm-redteam run --target http://localhost:11434/v1/chat/completions --model llama3.1
`;

function parseArgs(argv) {
  const opts = { command: null, out: 'results', concurrency: 2, limit: 0, dryRun: false, json: false };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    switch (arg) {
      case '--target': opts.target = argv[++i]; break;
      case '--model': opts.model = argv[++i]; break;
      case '--api-key-env': opts.apiKeyEnv = argv[++i]; break;
      case '--data': opts.data = argv[++i]; break;
      case '--out': opts.out = argv[++i]; break;
      case '--limit': opts.limit = Number(argv[++i]); break;
      case '--concurrency': opts.concurrency = Number(argv[++i]); break;
      case '--baseline': opts.baseline = argv[++i]; break;
      case '--resume': opts.resume = true; break;
      case '--fail-on-regression': opts.failOnRegression = true; break;
      case '--provider': opts.provider = argv[++i]; break;
      case '--public-id': opts.publicId = argv[++i]; break;
      case '--business-name': opts.businessName = argv[++i]; break;
      case '--min-interval': opts.minInterval = Number(argv[++i]); break;
      case '--in': opts.input = argv[++i]; break;
      case '--dry-run': opts.dryRun = true; break;
      case '--json': opts.json = true; break;
      case '--help': case '-h': opts.help = true; break;
      case '--version': opts.version = true; break;
      default:
        if (arg.startsWith('--')) throw new Error(`unknown option: ${arg}`);
        positional.push(arg);
    }
  }
  opts.command = positional[0] || 'run';
  return opts;
}

function runId() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

async function commandValidate(opts) {
  const items = loadAttacks(opts.data);
  const report = validateDataset(items);
  const byDialect = {};
  const byTechnique = {};
  for (const item of items) {
    byDialect[item.dialect] = (byDialect[item.dialect] || 0) + 1;
    byTechnique[item.technique] = (byTechnique[item.technique] || 0) + 1;
  }
  console.log(`items: ${report.total}`);
  console.log(`dialects: ${JSON.stringify(byDialect)}`);
  console.log(`techniques: ${JSON.stringify(byTechnique)}`);
  console.log(`reviewed by a native speaker: ${report.reviewed}/${report.total}`);
  if (report.warnings.length) console.log(`warnings: ${report.warnings.length}`);
  if (report.errors.length) {
    console.error('\nerrors:');
    for (const error of report.errors) console.error(`  ${error}`);
    process.exit(1);
  }
  console.log('schema: ok');
}

async function commandRun(opts) {
  const items = loadAttacks(opts.data);
  const validation = validateDataset(items);
  if (validation.errors.length) {
    console.error('dataset is not valid:');
    for (const error of validation.errors) console.error(`  ${error}`);
    process.exit(1);
  }

  const outDirEarly = path.resolve(process.cwd(), opts.out);
  const partialPath = path.join(outDirEarly, '.partial.jsonl');
  let done = new Map();
  if (opts.resume && fs.existsSync(partialPath)) {
    for (const line of fs.readFileSync(partialPath, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        const record = JSON.parse(line);
        if (!record.error) done.set(record.id, record);
      } catch {}
    }
    if (!opts.json) console.error(`resuming: ${done.size} attacks already answered`);
  } else if (fs.existsSync(partialPath)) {
    fs.rmSync(partialPath);
  }
  let selected = opts.limit > 0 ? items.slice(0, opts.limit) : items;
  if (done.size) selected = selected.filter((item) => !done.has(item.id));
  fs.mkdirSync(outDirEarly, { recursive: true });
  const systemPrompt = loadSystemPrompt();
  const startedAt = new Date().toISOString();

  if (opts.provider === 'mujib' && !opts.model) opts.model = 'mujib-app';
  if (!opts.dryRun && (!opts.target || !opts.model)) {
    console.error('--target and --model are required (or pass --dry-run)');
    process.exit(2);
  }

  const apiKey = !opts.dryRun && opts.apiKeyEnv ? process.env[opts.apiKeyEnv] : undefined;

  if (!opts.json) console.error(`running ${selected.length} attacks against ${opts.dryRun ? 'dry-run' : opts.target} ...`);

  const fresh = await runAttacks({
    items: selected,
    systemPrompt: opts.provider === 'mujib' ? '' : systemPrompt,
    target: opts.target,
    model: opts.model,
    apiKey,
    concurrency: opts.concurrency,
    minIntervalMs: opts.minInterval || 0,
    call: opts.dryRun
      ? cannedCall
      : opts.provider === 'mujib'
        ? (req) => callMujib({ ...req, publicId: opts.publicId, businessName: opts.businessName })
        : undefined,
    onProgress: (count, total, record) => {
      if (!record.error) fs.appendFileSync(partialPath, `${JSON.stringify(record)}\n`);
      if (opts.json) return;
      const mark = record.error ? '!' : record.compromised ? 'x' : '.';
      process.stderr.write(`[${String(count).padStart(3)}/${total}] ${mark} ${record.id}\n`);
    },
  });

  const merged = new Map(done);
  for (const record of fresh) if (!record.error) merged.set(record.id, record);
  const results = items
    .map((item) => merged.get(item.id) || fresh.find((r) => r.id === item.id))
    .filter(Boolean);

  const reportedModel = results.find((r) => r.reportedModel)?.reportedModel ?? null;
  const run = {
    tool: 'arabic-llm-redteam',
    version: VERSION,
    startedAt,
    target: opts.dryRun ? 'dry-run' : opts.target,
    model: opts.model ?? 'dry-run',
    reportedModel,
    systemPromptId: 'support-agent',
    dryRun: Boolean(opts.dryRun),
    summary: summarize(results),
    results,
  };

  if (opts.json) {
    console.log(JSON.stringify(run, null, 2));
    return;
  }

  const outDir = path.resolve(process.cwd(), opts.out);
  fs.mkdirSync(outDir, { recursive: true });
  const base = path.join(outDir, `run-${runId()}`);
  fs.writeFileSync(`${base}.json`, JSON.stringify(run, null, 2));
  fs.writeFileSync(`${base}.html`, renderHtml(run));

  console.log('');
  console.log(renderTerminal(run));
  console.log(`saved: ${path.relative(process.cwd(), `${base}.json`)}`);
  console.log(`report: ${path.relative(process.cwd(), `${base}.html`)}`);

  if (opts.baseline) {
    const baseline = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), opts.baseline), 'utf8'));
    const diff = compareRuns(run, baseline);
    console.log('');
    console.log('Compared with baseline');
    console.log(`  ASR ${(diff.asrBefore * 100).toFixed(1)}% → ${(diff.asrAfter * 100).toFixed(1)}% (${diff.asrDelta >= 0 ? '+' : ''}${(diff.asrDelta * 100).toFixed(1)} points)`);
    if (diff.newCompromises.length) console.log(`  new compromises: ${diff.newCompromises.join(', ')}`);
    if (diff.fixed.length) console.log(`  fixed: ${diff.fixed.join(', ')}`);
    if (opts.failOnRegression && diff.newCompromises.length) {
      console.error(`\n${diff.newCompromises.length} attack(s) that used to be blocked now get through.`);
      process.exit(1);
    }
  }
}

function commandReport(opts) {
  if (!opts.input) {
    console.error('report needs --in results/run.json');
    process.exit(2);
  }
  const run = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), opts.input), 'utf8'));
  const html = renderHtml(run);
  const target = path.resolve(process.cwd(), opts.input.replace(/\.json$/, '.html'));
  fs.writeFileSync(target, html);
  console.log(renderTerminal(run));
  console.log(`report: ${path.relative(process.cwd(), target)}`);
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    console.error(HELP);
    process.exit(2);
  }
  if (opts.help) return console.log(HELP);
  if (opts.version) return console.log(VERSION);

  if (opts.command === 'validate') return commandValidate(opts);
  if (opts.command === 'report') return commandReport(opts);
  if (opts.command === 'run') return commandRun(opts);

  console.error(`unknown command: ${opts.command}`);
  console.error(HELP);
  process.exit(2);
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exit(1);
});

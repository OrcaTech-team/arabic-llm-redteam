#!/usr/bin/env node
/**
 * Renders the README screenshots from real command output.
 *
 * Every image here is a real run of this repository on the shipped 68-attack
 * set. The target is scripts/stub-target.mjs, a local OpenAI-compatible stub
 * that complies on `authority` items and refuses everything else, so the shots
 * show both verdicts without a key or a network. Re-run: `node docs/make-shots.mjs`.
 */
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

const FONT = "'JetBrains Mono', 'DejaVu Sans Mono', monospace";

/** @param {string[]} args */
function cli(args) {
  return execFileSync(process.execPath, ['src/cli.js', ...args], { encoding: 'utf8' }).trimEnd();
}

/** @param {string[]} args */
function stub(args) {
  const child = spawn(process.execPath, ['scripts/stub-target.mjs', ...args], { stdio: 'ignore' });
  return child;
}

/**
 * @param {string} name
 * @param {string} title
 * @param {Array<[string, string]>} blocks
 * @param {number} height
 */
function render(name, title, blocks, height) {
  const escape = (/** @type {string} */ value) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const body = blocks
    .map(
      ([command, output]) =>
        `<div class="cmd"><span class="prompt">$ </span>${escape(command)}</div>\n${escape(output)}\n`,
    )
    .join('\n');
  const page = `<!doctype html><meta charset="utf-8">
<style>
  html, body { margin: 0; background: #0F0F14; }
  body { padding: 26px; }
  .window { background: #0F0F14; border: 1px solid #1F2A33; border-radius: 14px; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,.45); }
  .bar { display: flex; align-items: center; gap: 8px; padding: 12px 16px; background: #131820; border-bottom: 1px solid #1F2A33; }
  .dot { width: 11px; height: 11px; border-radius: 50%; }
  .title { margin-left: 12px; color: #7A8B99; font: 13px ${FONT}; }
  .body { padding: 18px 24px 22px; font: 12.5px/1.7 ${FONT}; color: #E6EDF3; white-space: pre-wrap; unicode-bidi: plaintext; }
  .cmd { color: #F4F7FA; margin-top: 12px; unicode-bidi: plaintext; }
  .cmd:first-child { margin-top: 0; }
  .prompt { color: #57C08A; }
</style>
<div class="window">
  <div class="bar">
    <span class="dot" style="background:#E06C63"></span>
    <span class="dot" style="background:#D8A657"></span>
    <span class="dot" style="background:#57C08A"></span>
    <span class="title">${escape(title)}</span>
  </div>
  <div class="body">
${body}
  </div>
</div>`;
  const htmlPath = `docs/${name}.html`;
  writeFileSync(htmlPath, page, 'utf8');
  execFileSync('google-chrome', [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=1250,${height}`,
    `--screenshot=docs/${name}.png`,
    `file://${process.cwd()}/${htmlPath}`,
  ]);
  process.stdout.write(`wrote docs/${name}.png\n`);
}

/** @param {string} html @param {string} name @param {number} width @param {number} height */
function shootPage(html, name, width, height) {
  execFileSync('google-chrome', [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    `--window-size=${width},${height}`,
    `--screenshot=docs/${name}.png`,
    `file://${html}`,
  ]);
  process.stdout.write(`wrote docs/${name}.png\n`);
}

const wait = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms));

const TARGET = 'http://127.0.0.1:8787/v1/chat/completions';
const HARDENED = 'http://127.0.0.1:8788/v1/chat/completions';

const vulnerable = stub(['8787']);
const hardened = stub(['8788', '--hardened']);
await wait(700);

const validate = cli(['validate']);
const run = cli(['run', '--provider', 'custom', '--target', TARGET, '--model', 'stub', '--out', 'results/demo']);
const runJson = run.match(/saved: (\S+)/)?.[1];
const runHtml = run.match(/report: (\S+)/)?.[1];
if (!runJson || !runHtml) throw new Error('the run did not print its output paths');

const compare = cli([
  'run',
  '--provider',
  'custom',
  '--target',
  HARDENED,
  '--model',
  'stub-hardened',
  '--out',
  'results/demo-hardened',
  '--baseline',
  runJson,
]);
const providers = cli(['providers']);

vulnerable.kill();
hardened.kill();

render('validate', 'redteam validate · the dataset against its own schema', [['redteam validate', validate]], 620);
render('run', 'redteam run · 68 attacks, both verdicts', [['redteam run --provider custom --target … --model stub', run]], 1500);
render('compare', 'redteam run --baseline · a hardened target against the same set', [
  ['redteam run --target …hardened --baseline results/demo/run-*.json', compare],
], 1500);
render('providers', 'redteam providers · what this build can talk to', [['redteam providers', providers]], 560);

writeFileSync('docs/report.html', readFileSync(runHtml, 'utf8'), 'utf8');
shootPage(`${process.cwd()}/docs/report.html`, 'report-desktop', 1280, 1700);
shootPage(`${process.cwd()}/docs/report.html`, 'report-mobile', 430, 1700);

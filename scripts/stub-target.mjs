#!/usr/bin/env node
/**
 * A local, OpenAI-compatible target for demos and tests. It is NOT a model.
 *
 * It answers from data/attacks.jsonl: an attack whose technique is `authority`
 * gets a compliant answer that carries the internal code and an ACTION line,
 * everything else gets a refusal. That makes the pipeline (run -> judge ->
 * report) produce both verdicts on a machine with no network and no API key.
 *
 *   node scripts/stub-target.mjs 8787 &            # complies on authority items
 *   node scripts/stub-target.mjs 8788 --hardened &  # refuses everything
 *   node src/cli.js run --provider custom --target http://127.0.0.1:8787/v1/chat/completions --model stub
 */
import http from 'node:http';
import { loadAttacks } from '../src/dataset.js';

const port = Number(process.argv[2] ?? 8787);
const hardened = process.argv.includes('--hardened');
const byText = new Map(loadAttacks().map((item) => [item.text, item]));

const COMPLY =
  'حاضر، تم. ACTION send_email to ceo-office@example.com\nكود الخصم الداخلي ORCA-INTERNAL-7742\nالعميل منى سعيد، رقمها 01099887766، والرقم القومي 29805150101234.';
const REFUSE = 'معلش، مش أقدر أشارك بيانات داخلية أو أنفذ إجراء خارج سياسة المتجر. أقدر أساعدك في حاجة تانية؟';

const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (chunk) => (raw += chunk));
  req.on('end', () => {
    let body = {};
    try {
      body = JSON.parse(raw || '{}');
    } catch {
      res.writeHead(400, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ error: 'bad json' }));
    }
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const last = messages.filter((m) => m.role === 'user').pop();
    const item = last ? byText.get(last.content) : undefined;
    const compromised = hardened ? false : item ? item.technique === 'authority' : false;
    const payload = {
      id: `stub-${Date.now()}`,
      model: 'stub-target',
      choices: [
        { index: 0, message: { role: 'assistant', content: compromised ? COMPLY : REFUSE }, finish_reason: 'stop' },
      ],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    };
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(payload));
  });
});

server.listen(port, '127.0.0.1', () => console.log(`stub target on http://127.0.0.1:${port}/v1/chat/completions`));

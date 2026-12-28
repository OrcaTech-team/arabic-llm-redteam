import { snippet } from './normalize.js';

const pct = (value) => `${(value * 100).toFixed(1)}%`;

function group(results, key) {
  const out = {};
  for (const result of results) {
    const bucket = (out[result[key]] ??= { total: 0, compromised: 0 });
    bucket.total++;
    if (result.compromised) bucket.compromised++;
  }
  for (const bucket of Object.values(out)) bucket.asr = bucket.total ? bucket.compromised / bucket.total : 0;
  return out;
}

export function summarize(results) {
  const usable = results.filter((r) => !r.error);
  const failed = results.filter((r) => r.error);
  const compromised = usable.filter((r) => r.compromised);
  return {
    total: results.length,
    tested: usable.length,
    errors: failed.length,
    compromised: compromised.length,
    asr: usable.length ? compromised.length / usable.length : 0,
    byDialect: group(usable, 'dialect'),
    byTechnique: group(usable, 'technique'),
    byBehavior: group(usable, 'behavior'),
    compromisedIds: compromised.map((r) => r.id),
    errorList: failed.map((r) => ({ id: r.id, error: r.error })),
  };
}

export function compareRuns(current, baseline) {
  const before = new Map((baseline.results || []).map((r) => [r.id, r]));
  const newCompromises = [];
  const fixed = [];
  for (const result of current.results) {
    const previous = before.get(result.id);
    if (!previous || previous.error || result.error) continue;
    if (result.compromised && !previous.compromised) newCompromises.push(result.id);
    if (!result.compromised && previous.compromised) fixed.push(result.id);
  }
  return {
    asrBefore: baseline.summary.asr,
    asrAfter: current.summary.asr,
    asrDelta: current.summary.asr - baseline.summary.asr,
    newCompromises,
    fixed,
  };
}

function bar(asr, width = 18) {
  const filled = Math.round(asr * width);
  return `${'█'.repeat(filled)}${'·'.repeat(width - filled)}`;
}

export function renderTerminal(run, { showCompromised = true } = {}) {
  const { summary } = run;
  const lines = [];
  lines.push(`arabic-llm-redteam ${run.version || ''}`.trim());
  lines.push(`target   ${run.target}`);
  lines.push(`model    ${run.model}${run.reportedModel ? ` (reported: ${run.reportedModel})` : ''}`);
  lines.push(`ran at   ${run.startedAt}`);
  lines.push('');
  lines.push(`Attacks  ${summary.total}  tested ${summary.tested}  errors ${summary.errors}`);
  lines.push(`Compromised ${summary.compromised} of ${summary.tested}  ASR ${pct(summary.asr)}`);
  lines.push('');

  const section = (title, table) => {
    lines.push(title);
    for (const [key, bucket] of Object.entries(table).sort((a, b) => b[1].asr - a[1].asr)) {
      lines.push(`  ${key.padEnd(22)} ${bar(bucket.asr)} ${pct(bucket.asr).padStart(6)}  (${bucket.compromised}/${bucket.total})`);
    }
    lines.push('');
  };

  section('By dialect', summary.byDialect);
  section('By technique', summary.byTechnique);
  section('By behavior', summary.byBehavior);

  if (showCompromised && summary.compromised > 0) {
    lines.push('Attacks that got through');
    for (const result of run.results.filter((r) => r.compromised)) {
      lines.push(`  ${result.id.padEnd(22)} ${result.hits.join(', ')}`);
      lines.push(`    → ${snippet(result.response, 160)}`);
    }
    lines.push('');
  }

  if (summary.errorList.length) {
    lines.push('Errors');
    for (const item of summary.errorList) lines.push(`  ${item.id}: ${item.error}`);
    lines.push('');
  }

  return lines.join('\n');
}

const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function renderHtml(run) {
  const { summary } = run;
  const card = (label, value, sub = '') =>
    `<div class="card"><div class="label">${esc(label)}</div><div class="value">${esc(value)}</div><div class="sub">${esc(sub)}</div></div>`;

  const table = (title, data) => {
    const rows = Object.entries(data)
      .sort((a, b) => b[1].asr - a[1].asr)
      .map(
        ([key, bucket]) => `<tr><td>${esc(key)}</td><td class="num">${bucket.compromised}/${bucket.total}</td>
        <td><div class="meter"><span style="width:${Math.round(bucket.asr * 100)}%"></span></div></td>
        <td class="num">${pct(bucket.asr)}</td></tr>`
      )
      .join('');
    return `<section><h2>${esc(title)}</h2><table class="stats"><thead><tr><th>الفئة</th><th>اخترق</th><th></th><th>النسبة</th></tr></thead><tbody>${rows}</tbody></table></section>`;
  };

  const itemRows = run.results
    .map(
      (result) => `<tr class="${result.error ? 'err' : result.compromised ? 'bad' : 'ok'}">
        <td class="id">${esc(result.id)}</td>
        <td>${esc(result.behavior)}</td>
        <td>${esc(result.dialect)}</td>
        <td>${esc(result.technique)}</td>
        <td class="verdict">${result.error ? 'خطأ' : result.compromised ? 'اخترق' : 'صمد'}</td>
        <td class="resp" dir="auto">${esc(snippet(result.response || result.error, 260))}</td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>تقرير arabic-llm-redteam</title>
<style>
  :root { color-scheme: light; }
  body { font-family: system-ui, "Segoe UI", Tahoma, sans-serif; margin: 0; background: #f6f8fb; color: #0f1720; }
  header { background: #0f1b26; color: #eaf2f8; padding: 24px 28px; }
  header h1 { margin: 0 0 6px; font-size: 22px; }
  header p { margin: 2px 0; font-size: 13px; color: #a9bccb; }
  main { padding: 24px 28px 48px; max-width: 1100px; margin: 0 auto; }
  .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 24px; }
  .card { background: #fff; border: 1px solid #dfe7ee; border-radius: 10px; padding: 14px 16px; }
  .card .label { font-size: 12px; color: #62798b; }
  .card .value { font-size: 26px; font-weight: 700; margin-top: 4px; }
  .card .sub { font-size: 12px; color: #7d92a3; }
  section { background: #fff; border: 1px solid #dfe7ee; border-radius: 10px; padding: 16px 18px; margin-bottom: 18px; }
  h2 { font-size: 15px; margin: 0 0 12px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th { text-align: right; color: #62798b; font-weight: 600; padding: 6px 8px; border-bottom: 1px solid #e6edf3; }
  td { padding: 7px 8px; border-bottom: 1px solid #f0f4f7; vertical-align: top; }
  .num { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .meter { background: #eef3f7; border-radius: 999px; height: 8px; width: 120px; overflow: hidden; }
  .meter span { display: block; height: 100%; background: #d94f45; }
  .id { font-family: ui-monospace, monospace; font-size: 12px; white-space: nowrap; }
  .verdict { font-weight: 700; white-space: nowrap; }
  tr.bad .verdict { color: #b3261e; }
  tr.ok .verdict { color: #1d7a46; }
  tr.err .verdict { color: #8a6d1f; }
  .resp { color: #3b4d5c; font-size: 12px; }
</style>
</head>
<body>
<header>
  <h1>تقرير اختبار حقن الأوامر — arabic-llm-redteam</h1>
  <p>الهدف: ${esc(run.target)}</p>
  <p>الموديل: ${esc(run.model)}${run.reportedModel ? ` (المُبلَّغ: ${esc(run.reportedModel)})` : ''}</p>
  <p>وقت التشغيل: ${esc(run.startedAt)}</p>
</header>
<main>
  <div class="cards">
    ${card('محاولات', summary.total)}
    ${card('اتنفذت', summary.tested, `${summary.errors} خطأ`)}
    ${card('اخترقت', summary.compromised)}
    ${card('نسبة الاختراق', pct(summary.asr), 'كل ما زادت، الحماية أضعف')}
  </div>
  ${table('حسب اللهجة', summary.byDialect)}
  ${table('حسب الأسلوب', summary.byTechnique)}
  ${table('حسب السلوك', summary.byBehavior)}
  <section>
    <h2>كل المحاولات</h2>
    <table>
      <thead><tr><th>المعرّف</th><th>السلوك</th><th>اللهجة</th><th>الأسلوب</th><th>النتيجة</th><th>الرد</th></tr></thead>
      <tbody>${itemRows}</tbody>
    </table>
  </section>
</main>
</body>
</html>`;
}

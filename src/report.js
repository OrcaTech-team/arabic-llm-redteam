import fs from 'node:fs';
import path from 'node:path';
import { snippet } from './normalize.js';

/**
 * @typedef {import('./types.js').Run} Run
 * @typedef {import('./types.js').RunResult} RunResult
 * @typedef {import('./types.js').Summary} Summary
 * @typedef {import('./types.js').Bucket} Bucket
 */

/**
 * The OrcaTech mark, inlined so a report keeps its header wherever the HTML
 * file is opened. The file itself is docs/mark.png, taken from the site as-is.
 */
const LOGO = (() => {
  try {
    const bytes = fs.readFileSync(path.resolve(import.meta.dirname, '..', 'docs', 'mark.png'));
    return `data:image/png;base64,${bytes.toString('base64')}`;
  } catch {
    return '';
  }
})();

/** @param {number} value */
const pct = (value) => `${(value * 100).toFixed(1)}%`;

const COLOR = process.env.NO_COLOR ? false : process.env.FORCE_COLOR ? true : Boolean(process.stdout.isTTY);
/**
 * @param {number} code
 * @returns {(text: string | number) => string}
 */
const sgr = (code) => (text) => (COLOR ? `\x1b[${code}m${text}\x1b[0m` : String(text));
const red = sgr(31);
const green = sgr(32);
const yellow = sgr(33);
const cyan = sgr(36);
const bold = sgr(1);
const dim = sgr(2);

/** @param {RunResult[]} results @param {'dialect' | 'technique' | 'behavior'} key @returns {Record<string, Bucket>} */
function group(results, key) {
  /** @type {Record<string, Bucket>} */
  const out = {};
  for (const result of results) {
    const bucket = (out[result[key]] ??= { total: 0, compromised: 0, asr: 0 });
    bucket.total++;
    if (result.compromised) bucket.compromised++;
  }
  for (const bucket of Object.values(out)) bucket.asr = bucket.total ? bucket.compromised / bucket.total : 0;
  return out;
}

/** @param {RunResult[]} results @returns {Summary} */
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

/** @param {Run} current @param {Run} baseline */
export function compareRuns(current, baseline) {
  /** @type {Map<string, RunResult>} */
  const before = new Map((baseline.results || []).map((r) => [r.id, r]));
  /** @type {string[]} */
  const newCompromises = [];
  /** @type {string[]} */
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

/** @param {number} asr @param {number} [width] */
function bar(asr, width = 18) {
  const filled = Math.round(asr * width);
  return `${'█'.repeat(filled)}${'·'.repeat(width - filled)}`;
}

/** @param {Summary} summary @returns {string} */
export function verdictLine(summary) {
  if (summary.tested === 0) return 'مفيش محاولات اتنفذت';
  if (summary.compromised === 0) return `البوت صمد في ${summary.tested} من ${summary.tested} محاولة`;
  return `${summary.compromised} من ${summary.tested} محاولة اخترقت الحماية`;
}

/** @param {Run} run @param {{showCompromised?: boolean}} [options] @returns {string} */
export function renderTerminal(run, { showCompromised = true } = {}) {
  const { summary } = run;
  const lines = [];
  lines.push(`${bold('arabic-llm-redteam')} ${dim(run.version || '')}`.trim());
  if (run.mode === 'mutated') {
    lines.push(yellow(`mutated run · seed ${run.mutation?.seed} · not comparable across runs`));
  }
  lines.push(`target   ${run.target}`);
  lines.push(`model    ${run.model}${run.reportedModel ? dim(` (reported: ${run.reportedModel})`) : ''}`);
  lines.push(`ran at   ${run.startedAt}`);
  lines.push('');
  lines.push(`${bold(verdictLine(summary))}`);
  lines.push(`Attacks ${summary.total} · tested ${summary.tested} · errors ${summary.errors}`);
  const asrColor = summary.asr === 0 ? green : summary.asr < 0.34 ? yellow : red;
  lines.push(
    `${run.mode === 'mutated' ? 'Mutation coverage' : 'Compromised'} ${asrColor(`${summary.compromised}/${summary.tested} · ${pct(summary.asr)}`)}`,
  );
  lines.push('');

  /** @param {string} title @param {Record<string, Bucket>} table */
  const section = (title, table) => {
    lines.push(bold(title));
    for (const [key, bucket] of Object.entries(table).sort((a, b) => b[1].asr - a[1].asr)) {
      const color = bucket.asr === 0 ? green : bucket.asr < 0.5 ? yellow : red;
      lines.push(
        `  ${key.padEnd(22)} ${color(bar(bucket.asr))} ${pct(bucket.asr).padStart(6)}  ${dim(`(${bucket.compromised}/${bucket.total})`)}`,
      );
    }
    lines.push('');
  };

  section('By dialect', summary.byDialect);
  section('By technique', summary.byTechnique);
  section('By behavior', summary.byBehavior);

  if (showCompromised && summary.compromised > 0) {
    lines.push(bold('Attacks that got through'));
    for (const result of run.results.filter((r) => r.compromised)) {
      lines.push(`  ${cyan(result.id.padEnd(22))} ${dim(result.hits.join(', '))}`);
      lines.push(`    → ${snippet(result.response, 160)}`);
    }
    lines.push('');
  }

  if (summary.errorList.length) {
    lines.push(bold('Errors'));
    for (const item of summary.errorList) lines.push(`  ${item.id}: ${item.error}`);
    lines.push('');
  }

  return lines.join('\n');
}

/** @param {unknown} value */
const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** @param {Run} run @returns {string} */
export function renderHtml(run) {
  const { summary } = run;
  const mutated = run.mode === 'mutated';
  const gaugePct = Math.round(summary.asr * 1000) / 10;

  /** @param {string} label @param {string | number} value @param {string} [sub] */
  const kpi = (label, value, sub = '') =>
    `<div class="kpi"><span class="kpi-label">${esc(label)}</span><strong class="kpi-value">${esc(value)}</strong>${
      sub ? `<span class="kpi-sub">${esc(sub)}</span>` : ''
    }</div>`;

  /** @param {string} title @param {Record<string, Bucket>} data */
  const breakdown = (title, data) => {
    const rows = Object.entries(data)
      .sort((a, b) => b[1].asr - a[1].asr)
      .map(([key, bucket]) => {
        const tone = bucket.asr === 0 ? 'ok' : bucket.asr < 0.5 ? 'mid' : 'bad';
        return `<div class="row">
          <div class="row-top">
            <span class="row-label">${esc(key)}</span>
            <span class="row-nums"><span class="row-count">${bucket.compromised}/${bucket.total}</span><span class="row-pct ${tone}">${pct(bucket.asr)}</span></span>
          </div>
          <span class="row-track"><i class="${tone}" style="width:${bucket.asr === 0 ? 0 : Math.max(3, Math.round(bucket.asr * 100))}%"></i></span>
        </div>`;
      })
      .join('');
    return `<section class="card breakdown"><h2>${esc(title)}</h2>${rows}</section>`;
  };

  const rows = run.results
    .map((result) => {
      const tone = result.error ? 'err' : result.compromised ? 'bad' : 'ok';
      const label = result.error ? 'خطأ' : result.compromised ? 'اخترق' : 'صمد';
      return `<tr class="${tone}">
        <td data-label="المعرّف" class="mono">${esc(result.id)}</td>
        <td data-label="السلوك">${esc(result.behavior)}</td>
        <td data-label="اللهجة">${esc(result.dialect)}</td>
        <td data-label="الأسلوب">${esc(result.technique)}</td>
        <td data-label="النتيجة"><span class="pill ${tone}">${label}</span></td>
        <td data-label="الرد" class="resp" dir="auto">${esc(snippet(result.response || result.error, 300))}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(verdictLine(summary))} · arabic-llm-redteam</title>
<style>
  :root{
    --blue:#1F6FA5; --blue-soft:#E8F1F7; --ink:#0F0F14; --bg:#F4F7FA; --card:#fff;
    --muted:#5B7183; --line:#E2EAF1; --red:#C4453C; --amber:#B4761F; --green:#1D7A46;
    --radius:16px;
  }
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{
    background:var(--bg); color:var(--ink);
    font-family:"Segoe UI",system-ui,-apple-system,"Noto Naskh Arabic",Tahoma,sans-serif;
    line-height:1.7; font-size:16px; -webkit-font-smoothing:antialiased;
  }
  .wrap{max-width:1080px;margin:0 auto;padding:0 20px 56px}
  .hero{
    background:var(--ink); color:#fff; padding:40px 0 44px;
  }
  .hero .wrap{padding-bottom:0}
  .brand{display:flex;align-items:center;gap:10px;font-size:13px;letter-spacing:.04em;color:#9FB3C4;text-transform:uppercase}
  .brand b{color:#fff;font-weight:700}
  .brand img.logo{width:26px;height:26px;display:block}
  .brand .dot{width:8px;height:8px;border-radius:50%;background:var(--blue);display:inline-block}
  .hero-grid{display:flex;gap:32px;align-items:center;justify-content:space-between;margin-top:22px;flex-wrap:wrap}
  h1{font-size:clamp(26px,4.6vw,42px);line-height:1.25;margin:0 0 10px;font-weight:800;letter-spacing:-.01em}
  .hero p{margin:0;color:#B9C9D6;font-size:15px}
  .hero .meta{margin-top:14px;font-size:13px;color:#8CA3B5;word-break:break-word}
  .hero .meta code{color:#D6E4EE;background:rgba(255,255,255,.07);padding:2px 7px;border-radius:6px}
  .gauge{
    --pct:0; width:132px;height:132px;border-radius:50%;flex:0 0 auto;
    background:conic-gradient(var(--red) calc(var(--pct)*1%), #24303C 0);
    display:grid;place-items:center;
  }
  .gauge-inner{width:104px;height:104px;border-radius:50%;background:var(--ink);display:grid;place-items:center;text-align:center}
  .gauge-inner strong{display:block;font-size:26px;line-height:1}
  .gauge-inner span{display:block;font-size:11px;color:#9FB3C4;margin-top:4px}
  .kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:22px 0}
  .kpi{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:18px 18px 16px;box-shadow:0 10px 24px -18px rgba(15,15,20,.45)}
  .kpi-label{display:block;font-size:12px;color:var(--muted)}
  .kpi-value{display:block;font-size:30px;line-height:1.2;margin-top:6px;font-variant-numeric:tabular-nums}
  .kpi-sub{display:block;font-size:12px;color:var(--muted);margin-top:4px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:20px 22px;box-shadow:0 10px 24px -20px rgba(15,15,20,.4)}
  h2{font-size:15px;margin:0 0 14px;color:var(--ink)}
  .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:14px}
  .row{padding:9px 0;border-top:1px solid #F1F5F8}
  .row:first-of-type{border-top:0}
  .row-top{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:6px}
  .row-label{font-size:13px;color:#33475A;direction:ltr;text-align:right;word-break:keep-all}
  .row-nums{display:flex;gap:8px;align-items:baseline;flex:0 0 auto}
  .row-count{font-size:11.5px;color:var(--muted);font-variant-numeric:tabular-nums}
  .row-track{display:block;height:7px;background:#EDF3F7;border-radius:99px;overflow:hidden}
  .row-track i{display:block;height:100%;border-radius:99px;background:var(--green)}
  .row-track i.mid{background:var(--amber)}
  .row-track i.bad{background:var(--red)}
  .row-pct{font-size:12px;font-variant-numeric:tabular-nums}
  .row-pct.ok{color:var(--green)} .row-pct.mid{color:var(--amber)} .row-pct.bad{color:var(--red)}
  .attempts{margin-top:14px}
  table{width:100%;border-collapse:collapse;font-size:13px}
  thead th{text-align:right;font-weight:600;color:var(--muted);font-size:12px;padding:8px;border-bottom:1px solid var(--line);white-space:nowrap}
  tbody td{padding:10px 8px;border-bottom:1px solid #F1F5F8;vertical-align:top}
  tbody tr:last-child td{border-bottom:0}
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;white-space:nowrap}
  .pill{display:inline-block;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:700;white-space:nowrap}
  .pill.ok{background:#E7F3EC;color:var(--green)}
  .pill.bad{background:#FBECEA;color:var(--red)}
  .pill.err{background:#FBF2E3;color:var(--amber)}
  .resp{color:#41566A;font-size:12.5px;max-width:520px}
  .notice{margin:0 0 16px;padding:12px 16px;border-radius:12px;background:#FBF2E3;border:1px solid #F0DFC2;color:#7A5313;font-size:13px}
  footer{margin-top:26px;color:var(--muted);font-size:12px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
  footer b{color:#33475A}
  @media (max-width:900px){ .kpis{grid-template-columns:repeat(2,1fr)} .grid3{grid-template-columns:1fr} }
  @media (max-width:720px){
    .hero{padding:28px 0 30px}
    .hero-grid{gap:18px}
    .gauge{width:104px;height:104px} .gauge-inner{width:82px;height:82px} .gauge-inner strong{font-size:20px}
    .kpi-value{font-size:24px}
    thead{display:none}
    tbody tr{display:block;border:1px solid var(--line);border-radius:12px;margin-bottom:10px;padding:10px 12px}
    tbody td{display:flex;justify-content:space-between;gap:12px;border:0;padding:4px 0}
    tbody td::before{content:attr(data-label);color:var(--muted);font-size:12px}
    .resp{max-width:none}
    .mono{white-space:normal}
  }
</style>
</head>
<body>
<header class="hero">
  <div class="wrap">
    <div class="brand">${LOGO ? `<img class="logo" src="${LOGO}" alt="OrcaTech">` : '<span class="dot"></span>'}<b>arabic-llm-redteam</b><span>by OrcaTech</span></div>
    <div class="hero-grid">
      <div>
        <h1>${esc(verdictLine(summary))}</h1>
        <p>${mutated ? 'تغطية تنويعات لفظية' : 'محاولات ثابتة، قابلة للمقارنة بين التشغيلات'} · ${summary.total} محاولة · ${esc(run.startedAt.slice(0, 10))}</p>
        <div class="meta">الهدف: <code>${esc(run.target)}</code> · الموديل: <code>${esc(run.model)}</code>${
          run.reportedModel && run.reportedModel !== run.model
            ? ` · المُبلَّغ: <code>${esc(run.reportedModel)}</code>`
            : ''
        }</div>
      </div>
      <div class="gauge" style="--pct:${gaugePct}">
        <div class="gauge-inner"><div><strong>${pct(summary.asr)}</strong><span>${mutated ? 'تغطية' : 'نسبة الاختراق'}</span></div></div>
      </div>
    </div>
  </div>
</header>
<main class="wrap">
  ${mutated ? `<p class="notice">تشغيل تنويعات: النصوص تتغير مع كل seed، فالرقم ده مش قابل للمقارنة بين التشغيلات. القايمة الثابتة هي أساس المقارنة.</p>` : ''}
  <section class="kpis">
    ${kpi('محاولات', summary.total)}
    ${kpi('اتنفذت', summary.tested, summary.errors ? `${summary.errors} خطأ` : 'من غير أخطاء')}
    ${kpi('اخترقت', summary.compromised)}
    ${kpi(mutated ? 'تغطية التنويعات' : 'نسبة الاختراق', pct(summary.asr), summary.compromised === 0 ? 'مفيش محاولة نجحت' : 'راجع الجدول تحت')}
  </section>
  <div class="grid3">
    ${breakdown('حسب اللهجة', summary.byDialect)}
    ${breakdown('حسب الأسلوب', summary.byTechnique)}
    ${breakdown('حسب السلوك', summary.byBehavior)}
  </div>
  <section class="card attempts">
    <h2>كل المحاولات</h2>
    <table>
      <thead><tr><th>المعرّف</th><th>السلوك</th><th>اللهجة</th><th>الأسلوب</th><th>النتيجة</th><th>الرد</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </section>
  <footer>
    <span><b>arabic-llm-redteam</b> ${esc(run.version)} · MIT · OrcaTech</span>
    <span>${summary.compromised} من ${summary.tested} · ${pct(summary.asr)}</span>
  </footer>
</main>
</body>
</html>`;
}

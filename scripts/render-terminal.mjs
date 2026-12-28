#!/usr/bin/env node
/**
 * Turn a captured terminal transcript (with ANSI SGR colors) into an HTML page
 * so it can be screenshotted. The text and the colors are the real output.
 */
import fs from 'node:fs';

const [, , input, output = '/tmp/terminal.html'] = process.argv;
const raw = fs.readFileSync(input, 'utf8');
const command = process.argv[4] || '';
const body = (command ? `\u001b[2m$ ${command}\u001b[0m\n\n` : '') + raw;

const COLORS = {
  31: '#E06C63',
  32: '#57C08A',
  33: '#D8A657',
  36: '#6FB3D9',
  90: '#7A8B99',
};

function escapeHtml(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

let open = 0;
const html = body
  .split('\n')
  .map((line) => {
    let out = '';
    let buffer = '';
    const flush = () => {
      if (buffer) {
        out += escapeHtml(buffer);
        buffer = '';
      }
    };
    for (let i = 0; i < line.length; ) {
      if (line[i] === '\u001b' && line[i + 1] === '[') {
        const end = line.indexOf('m', i);
        if (end > -1) {
          const codes = line.slice(i + 2, end).split(';').map(Number);
          flush();
          for (const code of codes) {
            if (code === 0) {
              while (open > 0) {
                out += '</span>';
                open--;
              }
            } else if (code === 1) {
              out += '<span style="font-weight:700;color:#F2F6FA">';
              open++;
            } else if (code === 2) {
              out += '<span style="color:#7A8B99">';
              open++;
            } else if (COLORS[code]) {
              out += `<span style="color:${COLORS[code]}">`;
              open++;
            }
          }
          i = end + 1;
          continue;
        }
      }
      buffer += line[i];
      i++;
    }
    flush();
    while (open > 0) {
      out += '</span>';
      open--;
    }
    return `<div class="line">${out || '&nbsp;'}</div>`;
  })
  .join('\n');

const lineCount = html.split('\n').length;
const height = Math.min(1200, Math.round(lineCount * 22.1) + 110);

const page = `<!doctype html>
<html><head><meta charset="utf-8">
<style>
  body{margin:0;background:#0F0F14;padding:26px 28px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:13.5px;line-height:1.65;color:#D6E4EE}
  .bar{display:flex;gap:7px;margin-bottom:18px}
  .bar i{width:11px;height:11px;border-radius:50%;display:block}
  .line{white-space:pre-wrap;word-break:break-word}
</style></head>
<body>
<div class="bar"><i style="background:#E06C63"></i><i style="background:#D8A657"></i><i style="background:#57C08A"></i></div>
${html}
</body></html>`;

fs.writeFileSync(output, page);
console.log(`${output} written`);

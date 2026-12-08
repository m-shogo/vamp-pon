#!/usr/bin/env node
// Lay a generated character design sheet on a fixed presentation board: header, the art,
// view labels and height guides (sheet 1), and a side panel with how to read it, identity
// points, colours, held objects, things to avoid and the review note. The generated image
// never carries text; every word on the board comes from character-sheet-labels.json.
//
//   node scripts/aseprite/compose-character-sheet.mjs <row id> <version> [output.jpg]
//
// The original is read from docs/agent-work/originals/; the board is written to
// docs/agent-work/character-sheets/<row id>-<version>.jpg unless an output path is given.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const LABELS = 'docs/agent-work/character-sheet-labels.json';
export const SHEETS_DIR = 'docs/agent-work/character-sheets';
const BOARD = { width: 1920, height: 1200, header: 112, footer: 56, panel: 470 };

export function parseRowId(id) {
  const match = /^char-([a-z]+)-design-sheet-(0[1-4])-[a-z-]+$/.exec(id ?? '');
  if (!match) throw new Error(`Not a character design sheet row: ${id}`);
  return { character: match[1], sheet: match[2] };
}

const escape = text => String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function boardHtml({ id, version, labels, imageDataUrl }) {
  const { character, sheet } = parseRowId(id);
  const who = labels.characters[character];
  const kind = labels.sheets[sheet];
  if (!who || !kind) throw new Error(`No labels for ${character} sheet ${sheet}.`);
  const review = labels.reviews?.[`${id} ${version}`];
  const list = items => `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>`;
  const artWidth = BOARD.width - BOARD.panel - 48;
  const artHeight = BOARD.height - BOARD.header - BOARD.footer - 24;
  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { width: ${BOARD.width}px; height: ${BOARD.height}px; background: #f4ecdd; color: #2b2622;
    font-family: "Hiragino Sans", "Hiragino Kaku Gothic ProN", sans-serif; overflow: hidden; }
  header { height: ${BOARD.header}px; display: flex; align-items: center; gap: 28px; padding: 0 32px;
    background: #2b2622; color: #f4ecdd; }
  header .name { font-size: 44px; font-weight: 700; letter-spacing: .04em; }
  header .roman { font-size: 16px; letter-spacing: .3em; opacity: .7; }
  header .sheet { font-size: 26px; font-weight: 600; border-left: 2px solid #f4ecdd55; padding-left: 28px; }
  header .meta { margin-left: auto; text-align: right; font-size: 14px; line-height: 1.6; opacity: .8; }
  main { display: flex; gap: 24px; padding: 12px 24px; height: ${BOARD.height - BOARD.header - BOARD.footer}px; }
  .art { position: relative; width: ${artWidth}px; height: ${artHeight}px; display: flex; align-items: center; justify-content: center; padding-bottom: 46px; }
  .art img { max-width: 100%; max-height: 100%; display: block; border: 1px solid #c9b89a; }
  .art svg { position: absolute; pointer-events: none; }
  aside { width: ${BOARD.panel}px; display: flex; flex-direction: column; gap: 14px; font-size: 15px; line-height: 1.55; }
  aside h2 { font-size: 15px; font-weight: 700; color: #6b5a44; border-bottom: 1px solid #c9b89a; padding-bottom: 2px; margin-bottom: 4px; }
  aside ul { padding-left: 1.2em; }
  .summary { font-size: 16px; font-weight: 600; }
  .swatches { display: flex; gap: 12px; }
  .swatch { display: flex; align-items: center; gap: 8px; font-size: 14px; }
  .swatch i { width: 34px; height: 34px; border-radius: 4px; border: 1px solid #0003; display: block; }
  .review { background: #fff8e8; border: 1px solid #d9b46a; border-radius: 4px; padding: 6px 10px; font-size: 14px; }
  footer { height: ${BOARD.footer}px; display: flex; align-items: center; padding: 0 32px; font-size: 13px; color: #6b5a44; border-top: 1px solid #c9b89a; }
  </style></head><body>
  <header><div><div class="name">${escape(who.name)}</div><div class="roman">${escape(who.roman)}</div></div>
    <div class="sheet">${escape(kind.title)}</div>
    <div class="meta">${escape(labels.project)}<br>${escape(id)} ${escape(version)}</div></header>
  <main><div class="art"><img id="art" src="${imageDataUrl}"><svg id="guides"></svg></div>
    <aside>
      <div class="summary">${escape(who.summary)}</div>
      <section><h2>このシートの読み方</h2>${list(kind.howToRead)}</section>
      <section><h2>本人を見分ける要点</h2>${list(who.identity)}</section>
      <section><h2>色（候補・未確定）</h2><div class="swatches">${who.colors.map(color =>
        `<div class="swatch"><i style="background:${escape(color.hex)}"></i><div>${escape(color.role)}：${escape(color.name)}<br>${escape(color.hex)}</div></div>`).join('')}</div></section>
      <section><h2>持ち物</h2>${escape(who.objects)}</section>
      <section><h2>避けること</h2>${escape(who.avoid.join('、'))}</section>
      ${review ? `<section><h2>レビュー</h2><div class="review">${escape(review)}</div></section>` : ''}
    </aside></main>
  <footer>${escape(labels.footer)}</footer>
  <script>window.VIEWS = ${JSON.stringify(sheet === '01' ? kind.views : null)}; window.OBJECT = ${JSON.stringify(escape(who.objects))};</script>
  </body></html>`;
}

// In the page: find the four standing figures of sheet 1 from the ink against the paper,
// label them, and draw the front view's head and feet lines with each view's head drift.
function drawGuides() {
  const views = window.VIEWS;
  const img = document.getElementById('art');
  const svg = document.getElementById('guides');
  const box = img.getBoundingClientRect();
  const holder = img.parentElement.getBoundingClientRect();
  svg.setAttribute('width', box.width); svg.setAttribute('height', box.height + 46);
  svg.style.left = `${box.left - holder.left}px`; svg.style.top = `${box.top - holder.top}px`;
  if (!views) return { figures: 0 };
  const w = img.naturalWidth, h = img.naturalHeight;
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'); ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;
  const border = [];
  for (let x = 0; x < w; x += 7) for (const y of [4, h - 5]) border.push((y * w + x) * 4);
  for (let y = 0; y < h; y += 7) for (const x of [4, w - 5]) border.push((y * w + x) * 4);
  const paper = [0, 1, 2].map(c => border.map(i => data[i + c]).sort((a, b) => a - b)[border.length >> 1]);
  const ink = (x, y) => { const i = (y * w + x) * 4; return Math.abs(data[i] - paper[0]) + Math.abs(data[i + 1] - paper[1]) + Math.abs(data[i + 2] - paper[2]) > 90; };
  const margin = Math.round(h * 0.03);
  const columns = new Array(w).fill(0);
  for (let x = 0; x < w; x++) for (let y = margin; y < h - margin; y++) if (ink(x, y)) columns[x]++;
  const runs = []; let start = -1, gap = 0;
  for (let x = 0; x <= w; x++) {
    const on = x < w && columns[x] > h * 0.02;
    if (on) { if (start < 0) start = x; gap = 0; } else if (start >= 0 && ++gap > w * 0.008) { runs.push([start, x - gap]); start = -1; gap = 0; }
  }
  const measured = runs.map(([a, b]) => {
    let top = -1, bottom = -1;
    for (let y = margin; y < h - margin; y++) {
      let count = 0; for (let x = a; x <= b; x++) if (ink(x, y)) count++;
      if (count > Math.max(3, (b - a) * 0.04)) { if (top < 0) top = y; bottom = y; }
    }
    return { a, b, top, bottom, span: bottom - top };
  }).filter(f => f.top >= 0 && f.b - f.a > w * 0.03).sort((p, q) => q.span - p.span);
  const figures = measured.filter(f => f.b - f.a > w * 0.05).slice(0, 4).sort((p, q) => p.a - q.a);
  // The held object drawn on its own: the largest remaining ink to the right of the figures.
  const object = measured.filter(f => !figures.includes(f) && f.a > Math.max(...figures.map(g => g.a)))[0];
  if (figures.length !== 4) return { figures: figures.length };
  const s = box.width / w;
  const front = figures[0];
  const height = front.bottom - front.top;
  const line = (y, label) => `<line x1="0" x2="${box.width}" y1="${y * s}" y2="${y * s}" stroke="#2f6fb5" stroke-width="1.5" stroke-dasharray="8 6"/>` +
    `<text x="6" y="${y * s - 6}" font-size="14" fill="#2f6fb5">${label}</text>`;
  let out = line(front.top, '頭頂（正面）') + line(front.bottom, '足元（正面）');
  figures.forEach((f, index) => {
    const cx = (f.a + f.b) / 2 * s;
    const drift = (front.top - f.top) / height * 100;
    out += `<rect x="${cx - 92}" y="${box.height + 8}" width="184" height="30" rx="4" fill="#2b2622"/>` +
      `<text x="${cx}" y="${box.height + 29}" font-size="15" fill="#f4ecdd" text-anchor="middle">${views[index]}</text>`;
    // One row just above the front head line, so no label sits on a line.
    if (index) out += `<text x="${cx}" y="${Math.max(14, Math.min(front.top, ...figures.map(g => g.top)) * s - 8)}" font-size="13" fill="#2f6fb5" text-anchor="middle">頭頂 ${drift >= 0 ? '+' : ''}${drift.toFixed(1)}%</text>`;
  });
  if (object && window.OBJECT) {
    const cx = Math.min((object.a + object.b) / 2 * s, box.width - 100);
    out += `<text x="${cx}" y="${box.height + 29}" font-size="14" fill="#2b2622" text-anchor="middle">持ち物：${window.OBJECT}</text>`;
  }
  svg.innerHTML = out;
  return { figures: 4, drift: figures.map(f => +((front.top - f.top) / height * 100).toFixed(1)) };
}

// The intake worktree has no node_modules: borrow playwright from another worktree of the
// same repository that has its dependencies installed.
async function loadChromium() {
  try {
    return (await import('playwright')).chromium;
  } catch (error) {
    const worktrees = execFileSync('git', ['-C', root, 'worktree', 'list', '--porcelain'], { encoding: 'utf8' })
      .split('\n').filter(line => line.startsWith('worktree ')).map(line => line.slice('worktree '.length));
    const found = worktrees.find(path => existsSync(join(path, 'node_modules/playwright/package.json')));
    if (!found) throw error;
    return createRequire(join(found, 'package.json'))('playwright').chromium;
  }
}

export async function composeCharacterSheet(id, version, output) {
  const labels = JSON.parse(readFileSync(join(root, LABELS), 'utf8'));
  const original = join(root, 'docs/agent-work/originals', `yorunoshirube-${id}-${version}.png`);
  if (!existsSync(original)) throw new Error(`The original is not in the repository: ${original}`);
  const imageDataUrl = `data:image/png;base64,${readFileSync(original).toString('base64')}`;
  const target = output ?? join(root, SHEETS_DIR, `${id}-${version}.jpg`);
  mkdirSync(dirname(target), { recursive: true });
  const chromium = await loadChromium();
  const browser = await chromium.launch({ channel: process.env.CHARACTER_SHEET_BROWSER ?? 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: BOARD.width, height: BOARD.height } });
    await page.setContent(boardHtml({ id, version, labels, imageDataUrl }), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const guides = await page.evaluate(drawGuides);
    await page.screenshot({ path: target, type: 'jpeg', quality: 88 });
    return { output: target, ...guides };
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [id, version, output] = process.argv.slice(2);
  if (!id || !/^v\d+$/.test(version ?? '')) {
    console.error('usage: compose-character-sheet.mjs <row id> <version> [output.jpg]');
    process.exit(2);
  }
  console.log(JSON.stringify(await composeCharacterSheet(id, version, output)));
}

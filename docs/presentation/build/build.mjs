// Builds the Shyn defence deck from slides.mjs:
//   docs/presentation/architecture.png, er.png   (diagram images)
//   docs/presentation/Shyn_Presentation.html/.pdf (16:9, via Playwright)
//   docs/presentation/Shyn_Presentation.pptx      (pptxgenjs, speaker notes on every slide)
//   docs/PRESENTATION_SCRIPT.md
// Usage: cd docs/presentation/build && npm install && node build.mjs
// Playwright is taken from frontend/node_modules; set CHROME_PATH to use a system Chrome.
import { writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import pptxgen from 'pptxgenjs';
import { slides, TESTS } from './slides.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '..');
const docs = resolve(out, '..');
const require = createRequire(resolve(here, '../../../frontend/package.json'));
const { chromium } = require('playwright');

const asset = (p) => (p.startsWith('screenshots/') ? resolve(docs, p) : resolve(out, p));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function slideHtml(s) {
  const left = [];
  if (s.lead) left.push(`<p style="font-size:38px;line-height:1.2">${esc(s.lead)}</p>`);
  if (s.bullets) left.push(`<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`);
  const right = [];
  if (s.stats) right.push(s.stats.map(([n, l]) => `<div class="caption-block"><span class="big">${esc(n)}</span><span class="mono">${esc(l)}</span></div>`).join(''));
  if (s.image) right.push(`<img src="${pathToFileURL(asset(s.image))}" alt="">`);
  if (s.shots) right.push(`<div class="shots">${s.shots.map((p) => `<img src="${pathToFileURL(asset(p))}" alt="">`).join('')}</div>`);
  if (s.table) right.push(`<table class="tbl"><thead><tr>${s.table.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${s.table.rows.map((r) => `<tr>${r.map((c, i) => `<td${i === 0 ? ' class="mono" style="font-size:18px;color:#0B0B0B"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
  if (s.right) right.push(`<div class="caption-block"><span class="mono accent">${esc(s.right[0])}</span>${s.right.slice(1).map((r) => `<span style="font-size:44px;font-family:Archivo;font-weight:700;font-stretch:112%;letter-spacing:-.02em">${esc(r)}</span>`).join('')}</div>`);
  if (s.code) right.push(`<pre style="font-family:'JetBrains Mono',monospace;font-size:24px;line-height:1.5;background:#0B0B0B;color:#F3F2EE;padding:36px">${esc(s.code)}</pre>`);
  const cols = s.wide ? 'grid-template-columns:4fr 8fr' : '';
  return `<section class="slide" style="${cols}">
  <header class="slide__head"><h1 class="display slide__title">${esc(s.title)}</h1><span class="mono">Exhibit ${s.no} — ${esc(s.kicker)}</span></header>
  <div class="slide__left">${left.join('')}</div>
  <div class="slide__right">${right.join('')}</div>
  <span class="mono vertical">43.0567 N / 76.9876 E</span>
  <footer class="foot mono"><span>Shyn — шың · Lia Xe</span><span><span class="accent">■</span> ${s.no} / ${String(slides.length).padStart(2, '0')}</span></footer>
</section>`;
}

async function main() {
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1700, height: 1200 }, deviceScaleFactor: 1.5 });

  // 1. Diagrams as images.
  await page.goto(pathToFileURL(resolve(here, 'diagrams.html')).href);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#architecture').screenshot({ path: resolve(out, 'architecture.png') });
  await page.locator('#er').screenshot({ path: resolve(out, 'er.png') });

  // 2. HTML deck + PDF.
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Shyn — defence deck</title>
<link rel="stylesheet" href="${pathToFileURL(resolve(here, 'style.css'))}"></head><body>${slides.map(slideHtml).join('\n')}</body></html>`;
  writeFileSync(resolve(out, 'Shyn_Presentation.html'), html);
  const deck = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await deck.goto(pathToFileURL(resolve(out, 'Shyn_Presentation.html')).href, { waitUntil: 'load' });
  await deck.evaluate(() => document.fonts.ready);
  await deck.pdf({ path: resolve(out, 'Shyn_Presentation.pdf'), width: '1920px', height: '1080px', printBackground: true });
  // Slide previews (also used to check the layout).
  for (let i = 0; i < slides.length; i += 1) {
    await deck.locator('.slide').nth(i).screenshot({ path: resolve(here, `preview-${slides[i].no}.png`) });
  }
  await browser.close();

  // 3. PPTX with native text and speaker notes.
  const pptx = new pptxgen();
  pptx.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5 in
  pptx.author = 'Lia Xe';
  pptx.title = 'Shyn — Full Stack final project';
  const INK = '0B0B0B', STONE = '8C8B86', ACCENT = 'FF4A1C', PAPER = 'F3F2EE', HAIR = 'D8D6D0';
  const HEAD = 'Arial Black', BODY = 'Arial', MONO = 'Courier New';
  for (const s of slides) {
    const sl = pptx.addSlide();
    sl.background = { color: PAPER };
    sl.addText(s.title.toUpperCase(), { x: 0.6, y: 0.35, w: 8.6, h: 1.0, fontFace: HEAD, fontSize: 44, color: INK, bold: true, charSpacing: -1 });
    sl.addText(`EXHIBIT ${s.no} — ${s.kicker.toUpperCase()}`, { x: 8.2, y: 0.55, w: 4.55, h: 0.5, fontFace: MONO, fontSize: 10, color: INK, align: 'right', charSpacing: 3 });
    sl.addShape(pptx.shapes.LINE, { x: 0.6, y: 1.4, w: 12.13, h: 0, line: { color: INK, width: 0.75 } });
    const leftW = s.wide ? 4.3 : 5.0;
    let y = 1.7;
    if (s.lead) { sl.addText(s.lead, { x: 0.6, y, w: leftW, h: 1.3, fontFace: BODY, fontSize: 18, color: INK, valign: 'top' }); y += 1.4; }
    if (s.bullets) {
      sl.addText(s.bullets.map((b) => ({ text: b, options: { bullet: { characterCode: '2014' }, paraSpaceAfter: 8 } })),
        { x: 0.6, y, w: leftW, h: 6.6 - y, fontFace: BODY, fontSize: 16, color: INK, valign: 'top' });
    }
    const rx = s.wide ? 5.2 : 6.0, rw = 12.73 - rx;
    if (s.stats) {
      let sy = 1.7;
      for (const [n, l] of s.stats) {
        sl.addShape(pptx.shapes.LINE, { x: rx, y: sy, w: rw, h: 0, line: { color: INK, width: 0.5 } });
        sl.addText(n, { x: rx, y: sy + 0.05, w: rw, h: 0.9, fontFace: HEAD, fontSize: 48, color: INK });
        sl.addText(l.toUpperCase(), { x: rx, y: sy + 0.95, w: rw, h: 0.3, fontFace: MONO, fontSize: 10, color: STONE, charSpacing: 2 });
        sy += 1.6;
      }
    }
    if (s.image && existsSync(asset(s.image))) sl.addImage({ path: asset(s.image), x: rx, y: 1.7, w: rw, h: 4.9, sizing: { type: 'contain', w: rw, h: 4.9 } });
    if (s.shots) s.shots.forEach((p, i) => existsSync(asset(p)) && sl.addImage({ path: asset(p), x: rx + (i % 2) * (rw / 2 + 0.05), y: 1.7 + Math.floor(i / 2) * 2.5, w: rw / 2 - 0.05, h: 2.4, sizing: { type: 'contain', w: rw / 2 - 0.05, h: 2.4 } }));
    if (s.table) {
      const rows = [s.table.head.map((h) => ({ text: h.toUpperCase(), options: { fontFace: MONO, fontSize: 9, color: STONE, border: [{ type: 'none' }, { type: 'none' }, { pt: 0.75, color: INK }, { type: 'none' }] } })),
        ...s.table.rows.map((r) => r.map((c, i) => ({ text: c, options: { fontFace: i === 0 ? MONO : BODY, fontSize: i === 0 ? 11 : 14, color: INK, border: [{ type: 'none' }, { type: 'none' }, { pt: 0.5, color: HAIR }, { type: 'none' }] } })))];
      sl.addTable(rows, { x: rx, y: 1.7, w: rw, colW: [rw * 0.36, rw * 0.64], margin: 0.08 });
    }
    if (s.right) {
      sl.addText(s.right[0].toUpperCase(), { x: rx, y: 1.7, w: rw, h: 0.4, fontFace: MONO, fontSize: 10, color: ACCENT, charSpacing: 3 });
      sl.addText(s.right.slice(1).map((r) => ({ text: r, options: { breakLine: true } })), { x: rx, y: 2.2, w: rw, h: 3, fontFace: HEAD, fontSize: 26, color: INK, valign: 'top' });
    }
    if (s.code) sl.addText(s.code, { x: rx, y: 1.7, w: rw, h: 3.6, fontFace: MONO, fontSize: 13, color: PAPER, fill: { color: INK }, valign: 'top', margin: 0.25 });
    sl.addText('SHYN — ШЫҢ · LIA XE', { x: 0.6, y: 6.95, w: 6, h: 0.3, fontFace: MONO, fontSize: 9, color: STONE, charSpacing: 2 });
    sl.addText(`${s.no} / ${String(slides.length).padStart(2, '0')}`, { x: 9.7, y: 6.95, w: 3.03, h: 0.3, fontFace: MONO, fontSize: 9, color: STONE, align: 'right' });
    sl.addShape(pptx.shapes.RECTANGLE, { x: 12.63, y: 7.02, w: 0.1, h: 0.1, fill: { color: ACCENT }, line: { color: ACCENT } });
    sl.addNotes(s.notes);
  }
  await pptx.writeFile({ fileName: resolve(out, 'Shyn_Presentation.pptx') });

  // 4. Speaking script.
  const md = ['# Shyn — presentation script', '',
    `Deck: docs/presentation/Shyn_Presentation.pptx / .pdf · ${slides.length} slides · about 40 seconds per slide (6-8 minutes).`,
    `Test numbers used: backend ${TESTS.backend.passed}/${TESTS.backend.total}, frontend ${TESTS.frontend.passed}/${TESTS.frontend.total}, E2E ${TESTS.e2e.passed}/${TESTS.e2e.total}.`, '',
    ...slides.flatMap((s) => [`## Slide ${s.no} — ${s.title}`, '', s.notes, '']),
    '## Live demo order', '', '1. Register a new account (role is HIKER).', '2. Log in as hiker@shyn.kz.', '3. Open /studio or /admin as hiker → access is refused.', '4. Log in as guide@shyn.kz: create, edit and delete a trip.', '5. As hiker, join Kim-Asar (full) → waitlist position.', '6. As a confirmed participant, leave → the first person on the waitlist is promoted.', '7. Admin: block a user, change a role, look at statistics.', '8. Show validation errors in the trip form and a 409 (capacity below confirmed).', '9. Swagger at http://localhost:8080/swagger-ui.html.', '10. Git history on GitHub (branches and scoped commits).', ''];
  writeFileSync(resolve(docs, 'PRESENTATION_SCRIPT.md'), md.join('\n'));
  console.log('Built deck:', slides.length, 'slides');
}

main().catch((e) => { console.error(e); process.exit(1); });

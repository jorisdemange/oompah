// The whole loop in a real browser: the player opens the newest version, a mark reaches feedback.json,
// an agent's `apply` opens by itself as the next version, and `feedback --done` clears the marks.
// Skipped when Playwright isn't installed. To run it: npm install --no-save playwright && npm test
// It uses Playwright's Chromium if there is one, otherwise the Chrome installed on the machine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BIN = path.join(ROOT, 'bin', 'oompah.js');
const EXAMPLE = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur');
const SONG = 'Symphonie en Jean majeur';

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }

const cli = (...args) => execFileSync(process.execPath, [BIN, ...args], { encoding: 'utf8' });

async function until(what, fn, ms = 8000) {
  const end = Date.now() + ms;
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() > end) assert.fail(`timed out waiting for: ${what}`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

function serve(dir) {
  const child = spawn(process.execPath, [BIN, dir, '--no-open', '--port', '0'], { stdio: ['ignore', 'pipe', 'pipe'] });
  const url = new Promise((resolve, reject) => {
    let out = '';
    const read = (d) => { out += d; const m = out.match(/http:\/\/localhost:\d+/); if (m) resolve(m[0]); };
    child.stdout.on('data', read); child.stderr.on('data', read);
    child.on('exit', (code) => reject(new Error(`server stopped (${code}): ${out}`)));
  });
  return { child, url };
}

test('the loop: mark, apply, new version opens, feedback filed', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song');
  fs.cpSync(EXAMPLE, dir, { recursive: true });
  const feedback = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'feedback.json'), 'utf8')); } catch { return null; } };

  const { child, url } = serve(dir);
  t.after(() => child.kill());
  const base = await url;

  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const outside = []; page.on('request', (r) => { if (/^http/.test(r.url()) && !r.url().startsWith(base)) outside.push(r.url()); });
  await page.addInitScript(() => localStorage.setItem('lang', 'en'));
  await page.goto(base);

  // 1. the newest version is loaded
  const shown = (name) => page.waitForFunction((n) => `${document.querySelector('#ftitle').textContent} ${document.querySelector('#verTxt').textContent}` === n, name, { timeout: 8000 });
  await shown(`${SONG} v29`);

  // it works offline: the fonts load from the server, and nothing is asked of any other site
  assert.deepEqual(await page.evaluate(async () => { await document.fonts.ready; return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))].sort(); }), ['Archivo', 'Inter']);

  // 2. a mark made on the roll reaches feedback.json
  await page.click('#markBtn');
  const box = await page.locator('#rollbox').boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.1);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.9, { steps: 5 });
  await page.mouse.up();
  await page.fill('#mcom', 'try this a third higher');
  await page.click('#madd');
  const fb = await until('the mark in feedback.json', () => { const f = feedback(); return f?.marks?.length ? f : null; });
  assert.equal(fb.version, `${SONG} v29.mid`);
  assert.equal(fb.marks.length, 1);
  assert.equal(fb.marks[0].comment, 'try this a third higher');
  assert.match(fb.marks[0].text, /v29, bars? \d+/);
  assert.match(cli('feedback', dir), /try this a third higher/);

  // 3. the agent applies ops: v30 is written, and the player opens it by itself with a change count
  const ops = path.join(tmp, 'ops.json');
  fs.writeFileSync(ops, JSON.stringify([{ op: 'set', voice: 'Melody 3', at: '129.1', from: 'B4', to: 'C5' }]));
  assert.match(cli('apply', ops, dir, '--note', 'e2e'), /v29\.mid → .*v30\.mid/);
  assert.ok(fs.existsSync(path.join(dir, `${SONG} v30.mid`)));
  await shown(`${SONG} v30`);
  assert.equal(await page.textContent('#toastMsg'), `${SONG} v30 opened · 1 change(s) since v29`);

  // the change is highlighted, "Show" goes to its bar, and the comparison can be switched off and survives a reload
  const compare = () => page.evaluate(() => ({ on: document.querySelector('#cmp').getAttribute('aria-pressed'), n: document.querySelector('#cmpN').textContent, ticks: document.querySelectorAll('#cmpTicks i').length }));
  assert.deepEqual(await compare(), { on: 'true', n: '1', ticks: 1 });
  await page.click('#toastBtn');
  assert.match(await page.textContent('#pos'), /^129\.1/);
  await page.keyboard.press('d');
  assert.deepEqual(await compare(), { on: 'false', n: '1', ticks: 0 });
  await page.keyboard.press('d');
  await page.reload();
  await shown(`${SONG} v30`);
  await page.waitForFunction(() => document.querySelector('#cmpN').textContent === '1', null, { timeout: 8000 });
  assert.deepEqual(await compare(), { on: 'true', n: '1', ticks: 1 });

  // 4. filing the feedback clears the marks, on disk and in the player
  assert.match(cli('feedback', dir, '--done', 'e2e'), /Filed in feedback-history/);
  await page.waitForFunction(() => !document.querySelectorAll('#mlist li').length, null, { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 1000)); // the player must not write the marks back
  assert.deepEqual(feedback().marks, []);
  assert.equal(await page.locator('#mlist li').count(), 0);
  assert.equal(fs.readdirSync(path.join(dir, 'feedback-history')).length, 1);

  assert.deepEqual(outside, []);
  assert.deepEqual(errors, []);
});

test('versions: one view, a menu to go back, and nothing lost on the way', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song');
  fs.cpSync(EXAMPLE, dir, { recursive: true });
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const apply = (to, note) => { const ops = path.join(tmp, 'ops.json'); fs.writeFileSync(ops, JSON.stringify([{ op: 'set', voice: 'Melody 3', at: '129.1', to }])); cli('apply', ops, dir, '--note', note); };
  apply('C5', 'bar 129 higher');

  const { child, url } = serve(dir);
  t.after(() => child.kill());
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('lang', 'en'));
  await page.goto(await url);
  const version = (v) => page.waitForFunction((x) => document.querySelector('#verTxt').textContent === x, v, { timeout: 8000 });
  const pick = async (v) => { await page.click('#verBtn'); await page.locator('#verMenu button', { hasText: v }).click(); await version(v); };
  await version('v30');
  assert.equal(await page.textContent('#ftitle'), SONG);

  // solo a voice, go to bar 10 and move a note: an edit waiting on v30
  await page.click('.trk[data-i="0"] [data-a="s"]');
  await page.evaluate(() => { const s = P.song; s.tracks[0].notes[9].p += 1; });
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowRight');
  await page.evaluate(() => OOMPAH.changed());
  await until('the edit in feedback.json', () => { try { return read('feedback.json').ops.length === 1; } catch { return false; } });

  // the menu lists the folder, newest first, with the agent's note; an older version opens in the same place
  await page.click('#verBtn');
  assert.deepEqual(await page.locator('#verMenu b').allTextContents(), ['v30', 'v29']);
  assert.match(await page.locator('#verMenu button').first().textContent(), /bar 129 higher/);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await version('v29');
  assert.equal(await page.locator('#tabs .tab').count(), 0);
  assert.match(await page.textContent('#pos'), /^10\.1/);
  assert.equal(await page.getAttribute('.trk[data-i="0"] [data-a="s"]', 'aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => P.changes().length), 0);

  // looking at v29 doesn't drop the edit waiting on v30
  await page.evaluate(() => { P.marks.push({ text: 'v29, bar 1', com: 'better here' }); P.saveMarks(); });
  await until('the mark', () => read('feedback.json').marks.length === 1);
  assert.equal(read('feedback.json').version, `${SONG} v30.mid`);
  assert.equal(read('feedback.json').ops.length, 1);
  await pick('v30');
  assert.equal(await page.evaluate(() => P.changes().length), 1);

  // a new version arrives while an old one is on screen: it takes over, still in one view
  await pick('v29');
  apply('D5', 'higher still');
  await version('v31');
  assert.equal(await page.locator('#tabs .tab').count(), 0);
  assert.match(await page.textContent('#toastMsg'), /v31 opened · 1 change\(s\) since v30/);
  // the agent files the feedback just after: the marks go, but the message with "Show" stays
  cli('feedback', dir, '--done', 'higher still');
  await page.waitForFunction(() => !document.querySelectorAll('#mlist li').length, null, { timeout: 8000 });
  assert.match(await page.textContent('#toastMsg'), /v31 opened/);
  assert.equal(await page.locator('#toastBtn').isVisible(), true);
  assert.equal(await page.getAttribute('.trk[data-i="0"] [data-a="s"]', 'aria-pressed'), 'true');

  // a file opened by hand gets its own tab; the song's tab can't be closed
  await page.setInputFiles('#file', path.join(EXAMPLE, `${SONG} v29.mid`));
  await page.waitForFunction(() => document.querySelectorAll('#tabs .tab').length === 2);
  assert.equal(await page.locator('#tabs .x').count(), 1);
  assert.equal(await page.locator('#verBtn').isVisible(), false);

  // saving from the player makes the next version, and the old one shows as it was saved
  await page.locator('#tabs button[data-t="0"]').click(); await version('v31');
  await page.evaluate(() => { P.song.tracks[0].notes[20].p += 1; return OOMPAH.saveVersion(); });
  await version('v32');
  await pick('v31');
  assert.equal(await page.evaluate(() => P.changes().length), 0);
  assert.deepEqual(errors, []);
});

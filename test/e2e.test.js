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
  await page.addInitScript(() => localStorage.setItem('lang', 'en'));
  await page.goto(base);

  // 1. the newest version is loaded
  const shown = (name) => page.waitForFunction((n) => document.querySelector('#ftitle').textContent === n, name, { timeout: 8000 });
  await shown(`${SONG} v29`);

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
  assert.equal(await page.textContent('#toast'), `${SONG} v30 opened · 1 change(s) since ${SONG} v29`);

  // 4. filing the feedback clears the marks, on disk and in the player
  assert.match(cli('feedback', dir, '--done', 'e2e'), /Filed in feedback-history/);
  await page.waitForFunction(() => !document.querySelectorAll('#mlist li').length, null, { timeout: 8000 });
  await new Promise((r) => setTimeout(r, 1000)); // the player must not write the marks back
  assert.deepEqual(feedback().marks, []);
  assert.equal(await page.locator('#mlist li').count(), 0);
  assert.equal(fs.readdirSync(path.join(dir, 'feedback-history')).length, 1);

  assert.deepEqual(errors, []);
});

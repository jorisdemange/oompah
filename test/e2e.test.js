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

process.env.OOMPAH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-home-')); // not the singer's own list of songs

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
  await page.addInitScript(() => { localStorage.setItem('lang', 'en'); sessionStorage.setItem('splash', 'off'); });
  await page.goto(base);

  // 1. the newest version is loaded
  const shown = (name) => page.waitForFunction((n) => `${document.querySelector('#ftitle').textContent} ${document.querySelector('#verTxt').textContent}` === n, name, { timeout: 8000 });
  await shown(`${SONG} v5`);

  // it works offline: the fonts load from the server, and nothing is asked of any other site
  assert.deepEqual(await page.evaluate(async () => { await document.fonts.ready; return [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')))].sort(); }), ['Special Gothic', 'Special Gothic Expanded One']);

  // the theme is remembered, and the voices take its colours
  const look = () => page.evaluate(() => [document.documentElement.dataset.palette, getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.trk .chip')).backgroundColor]);
  const clock = await look(); assert.equal(clock[0], 'clock');
  await page.click('#moreBtn'); await page.click('[data-pal=plum]'); const plum = await look();
  assert.equal(plum[0], 'plum'); assert.notEqual(plum[1], clock[1]); assert.notEqual(plum[2], clock[2]);
  await page.reload(); await shown(`${SONG} v5`); assert.deepEqual(await look(), plum);
  assert.equal(await page.getAttribute('[data-pal=plum]', 'aria-pressed'), 'true');

  // 2. a mark made on the roll reaches feedback.json
  await page.click('#editBtn');
  const box = await page.locator('#rollbox').boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.1);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.9, { steps: 5 });
  await page.mouse.up();
  await page.fill('#mcom', 'try this a third higher');
  await page.click('#madd');
  const fb = await until('the mark in feedback.json', () => { const f = feedback(); return f?.marks?.length ? f : null; });
  assert.equal(fb.version, `${SONG} v5.mid`);
  assert.equal(fb.marks.length, 1);
  assert.equal(fb.marks[0].comment, 'try this a third higher');
  assert.match(fb.marks[0].text, /v5, bars? \d+/);
  assert.match(cli('feedback', dir), /try this a third higher/);

  // 3. the agent applies ops: v6 is written, and the player opens it by itself with a change count
  const ops = path.join(tmp, 'ops.json');
  fs.writeFileSync(ops, JSON.stringify([{ op: 'set', voice: 'Melody 3', at: '129.1', from: 'B4', to: 'C5' }]));
  assert.match(cli('apply', ops, dir, '--note', 'e2e'), /v5\.mid → .*v6\.mid/);
  assert.ok(fs.existsSync(path.join(dir, `${SONG} v6.mid`)));
  await shown(`${SONG} v6`);
  assert.equal(await page.textContent('#toastMsg'), `${SONG} v6 opened · 1 change(s) since v5`);

  // the change is highlighted, "Show" goes to its bar, and the comparison can be switched off and survives a reload
  const compare = () => page.evaluate(() => ({ on: document.querySelector('#cmp').getAttribute('aria-pressed'), n: document.querySelector('#cmpN').textContent, ticks: document.querySelectorAll('#cmpTicks i').length }));
  assert.deepEqual(await compare(), { on: 'true', n: '1', ticks: 1 });
  await page.click('#toastBtn');
  assert.match(await page.textContent('#pos'), /^129\.1/);
  await page.keyboard.press('d');
  assert.deepEqual(await compare(), { on: 'false', n: '1', ticks: 0 });
  await page.keyboard.press('d');
  await page.reload();
  await shown(`${SONG} v6`);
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
  await page.addInitScript(() => { localStorage.setItem('lang', 'en'); sessionStorage.setItem('splash', 'off'); });
  await page.goto(await url);
  const version = (v) => page.waitForFunction((x) => document.querySelector('#verTxt').textContent === x, v, { timeout: 8000 });
  const pick = async (v) => { await page.click('#verBtn'); await page.locator('#verMenu button', { hasText: v }).click(); await version(v); };
  await version('v6');
  assert.equal(await page.textContent('#ftitle'), SONG);

  // solo a voice, go to bar 10 and move a note: an edit waiting on v6
  await page.click('.trk[data-i="0"] [data-a="s"]');
  await page.evaluate(() => { const s = P.song; s.tracks[0].notes[9].p += 1; });
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowRight');
  await page.evaluate(() => OOMPAH.changed());
  await until('the edit in feedback.json', () => { try { return read('feedback.json').ops.length === 1; } catch { return false; } });

  // the menu lists the folder, newest first, with the agent's note; an older version opens in the same place
  await page.click('#verBtn');
  assert.deepEqual(await page.locator('#verMenu b').allTextContents(), ['v6', 'v5', 'v4', 'v3', 'v2', 'v1']);
  assert.match(await page.locator('#verMenu button').first().textContent(), /bar 129 higher/);
  await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
  await version('v5');
  assert.equal(await page.locator('#tabs .tab').count(), 0);
  assert.match(await page.textContent('#pos'), /^10\.1/);
  assert.equal(await page.getAttribute('.trk[data-i="0"] [data-a="s"]', 'aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => P.changes().length), 0);

  // looking at v5 doesn't drop the edit waiting on v6
  await page.evaluate(() => { P.marks.push({ text: 'v5, bar 1', com: 'better here' }); P.saveMarks(); });
  await until('the mark', () => read('feedback.json').marks.length === 1);
  assert.equal(read('feedback.json').version, `${SONG} v6.mid`);
  assert.equal(read('feedback.json').ops.length, 1);
  await pick('v6');
  assert.equal(await page.evaluate(() => P.changes().length), 1);

  // a new version arrives while an old one is on screen: it takes over, still in one view
  await pick('v5');
  apply('D5', 'higher still');
  await version('v7');
  assert.equal(await page.locator('#tabs .tab').count(), 0);
  assert.match(await page.textContent('#toastMsg'), /v7 opened · 1 change\(s\) since v6/);
  // the agent files the feedback just after: the marks go, but the message with "Show" stays
  cli('feedback', dir, '--done', 'higher still');
  await page.waitForFunction(() => !document.querySelectorAll('#mlist li').length, null, { timeout: 8000 });
  assert.match(await page.textContent('#toastMsg'), /v7 opened/);
  assert.equal(await page.locator('#toastBtn').isVisible(), true);
  assert.equal(await page.getAttribute('.trk[data-i="0"] [data-a="s"]', 'aria-pressed'), 'true');

  // tabs, off in the interface for now: a file beside the song, at the same bar, and the song's tab can't be closed
  await page.evaluate(async (b) => openBeside(new File([Uint8Array.from(b)], 'Full score.mid')), [...fs.readFileSync(path.join(EXAMPLE, `${SONG} v5.mid`))]);
  await page.waitForFunction(() => document.querySelectorAll('#tabs .tab').length === 2);
  assert.equal(await page.locator('#tabs .x').count(), 1);
  assert.equal(await page.locator('#verBtn').isVisible(), false);
  assert.match(await page.textContent('#pos'), /^10\.1/);

  // saving from the player makes the next version, and the old one shows as it was saved
  await page.locator('#tabs button[data-t="0"]').click(); await version('v7');
  await page.evaluate(() => { P.song.tracks[0].notes[20].p += 1; return OOMPAH.saveVersion(); });
  await version('v8');
  await pick('v7');
  assert.equal(await page.evaluate(() => P.changes().length), 0);
  assert.deepEqual(errors, []);
});

test('send to agent: a message to paste when none listens, then straight to `oompah wait`', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song');
  fs.cpSync(EXAMPLE, dir, { recursive: true });
  const { child, url } = serve(dir); t.after(() => child.kill());
  const base = await url;
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 1512, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('lang', 'en'); sessionStorage.setItem('splash', 'off'); });
  await page.goto(base); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v5');
  const listen = () => { const c = spawn(process.execPath, [BIN, 'wait', dir]); t.after(() => c.kill()); let out = ''; c.stdout.on('data', (d) => { out += d; }); return new Promise((r) => c.on('exit', () => r(out))); };
  const agent = (s) => page.waitForFunction((x) => document.body.dataset.agent === x, s, { timeout: 8000 });
  const due = () => page.evaluate(() => (document.querySelector('#sendBtn').classList.contains('due') ? +document.querySelector('.sn').textContent : 0)); // the count on the button
  const mark = async (comment) => { const b = await page.locator('#rollbox').boundingBox(); await page.mouse.move(b.x + b.width * 0.3, b.y + 40); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.9, { steps: 4 }); await page.mouse.up(); await page.fill('#mcom', comment); };

  await page.click('#editBtn');
  await page.click('#sendBtn'); assert.match(await page.textContent('#toastMsg'), /Nothing to send yet/); assert.equal(await due(), 0);

  // no agent: the message to paste names the folder and starts the listening
  await mark('higher'); await page.click('#sendBtn'); // the typed comment is added on the way
  assert.match(await page.textContent('#rcBody'), /higher/); assert.match(await page.textContent('#rcNote'), /No agent is listening/);
  await page.click('#rcSend');
  await page.waitForFunction(() => /Message copied/.test(document.querySelector('#toastMsg').textContent));
  const text = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(text.includes(fs.realpathSync(dir)) || text.includes(dir)); assert.match(text, /oompah wait/);

  // listening: Send, then the recap, hands the marks over
  const first = listen(); await agent('listening');
  await page.click('#sendBtn'); await page.click('#rcSend'); assert.match(await first, /Comment: higher/);
  await agent('working'); assert.equal(await page.textContent('.slbl'), 'Working…'); assert.equal(await due(), 0);

  // a new mark while it works can be sent too, and outlives the filing of the first
  await mark('softer'); await page.click('#madd');
  assert.equal(await due(), 1); await page.click('#editBtn'); assert.equal(await due(), 1); // still there once back to listening
  await page.click('#sendBtn'); assert.doesNotMatch(await page.textContent('#rcBody'), /higher/); // only what the agent doesn't have yet
  await page.click('#rcSend');
  await page.waitForFunction(() => /when it finishes this round/.test(document.querySelector('#toastMsg').textContent), null, { timeout: 8000 });
  const ops = path.join(tmp, 'ops.json'); fs.writeFileSync(ops, JSON.stringify([{ op: 'set', voice: 'Melody 3', at: '129.1', to: 'C5' }]));
  cli('apply', ops, dir, '--note', 'x'); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v6');
  assert.equal(await due(), 0); // the new version alone is nothing new to send
  cli('feedback', dir, '--done', 'x');
  await page.waitForFunction(() => document.querySelectorAll('#mlist li').length === 1, null, { timeout: 8000 });
  assert.match(await page.textContent('#mlist'), /softer/);
  const second = await listen(); assert.match(second, /softer/); assert.doesNotMatch(second, /higher/);
  cli('feedback', dir, '--done', 'x'); await agent('');
  assert.deepEqual(errors, []);
});

test('one edit mode: drag to change, type to comment, and everything unsent is counted in the header', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song'); fs.cpSync(EXAMPLE, dir, { recursive: true });
  const { child, url } = serve(dir); t.after(() => child.kill());
  const base = await url;
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } }); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('lang', 'en'); sessionStorage.setItem('splash', 'off'); });
  await page.goto(base); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v5');
  const count = () => page.evaluate(() => +(document.querySelector('.sn').hidden ? 0 : document.querySelector('.sn').textContent));
  const at = (bar, voice) => page.evaluate(([bar, voice]) => { // where a note is on screen
    const n = P.song.tracks[voice].notes.find((x) => P.posOf(x.t) === bar), r = document.querySelector('#roll').getBoundingClientRect();
    return { x: r.left + (n.t + n.d / 2 - view.x0) / view.win * view.W, y: r.top + view.top + (view.hi - n.p + 0.5) * view.rh, rh: view.rh, p: n.p };
  }, [bar, voice]);
  const pitch = (bar, voice) => page.evaluate(([bar, voice]) => P.song.tracks[voice].notes.find((x) => P.posOf(x.t) === bar).p, [bar, voice]);

  // drag a note: an edit; the note stays selected, so a comment can go with it
  await page.keyboard.press('p');
  const n = await at('2.1', 5);
  await page.mouse.move(n.x, n.y); await page.mouse.down(); await page.mouse.move(n.x, n.y - n.rh * 2, { steps: 5 }); await page.mouse.up();
  assert.equal(await pitch('2.1', 5), n.p + 2); assert.equal(await count(), 1);
  await page.keyboard.press('c'); await page.keyboard.type('like this, and everywhere it comes back');
  await page.keyboard.press('Enter');
  assert.equal(await count(), 2);
  assert.equal(await page.locator('#mlist li').count(), 2); // the comment, and the edits

  // a click selects without changing anything; leaving the mode keeps a comment typed and not added
  const m = await at('3.1', 5); await page.mouse.click(m.x, m.y);
  assert.equal(await pitch('3.1', 5), m.p); assert.match(await page.textContent('#selTxt'), /bar 3/);
  await page.fill('#mcom', 'and this one lower'); await page.click('#editBtn');
  assert.equal(await page.isVisible('#editp'), false); assert.equal(await count(), 3); assert.equal(await page.isVisible('#sendBtn'), true);
  await until('all of it in feedback.json', () => { try { const f = JSON.parse(fs.readFileSync(path.join(dir, 'feedback.json'), 'utf8')); return f.marks.length === 2 && f.ops.length === 1; } catch { return false; } });
  await page.reload(); await page.waitForFunction(() => !document.querySelector('.sn').hidden); assert.equal(await count(), 3);

  // Esc drops the selection first, then leaves; each row can be removed, and edits come back with undo
  await page.keyboard.press('p'); const again = await at('3.1', 5); const tall = () => page.evaluate(() => document.querySelector('#rollbox').offsetHeight); const h0 = await tall();
  await page.mouse.click(again.x, again.y); assert.equal(await tall(), h0); // selecting must not move the roll under the pointer
  await page.keyboard.press('Escape'); assert.equal(await page.isVisible('#editp'), true);
  await page.locator('#mlist button').last().click(); assert.equal(await pitch('2.1', 5), n.p); assert.equal(await count(), 2);
  await page.click('#eundo'); assert.equal(await pitch('2.1', 5), n.p + 2); assert.equal(await count(), 3);
  await page.locator('#mlist button').first().click(); assert.equal(await count(), 2);
  await page.click('#eclear'); assert.equal(await count(), 2); await page.click('#eclear'); assert.equal(await count(), 0);
  await page.keyboard.press('Escape'); assert.equal(await page.isVisible('#editp'), false);
  assert.deepEqual(errors, []);
});

test('the recap: what was not meant is removed before sending, and going back to an older version builds on that one', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song'); fs.cpSync(EXAMPLE, dir, { recursive: true });
  const ops = path.join(tmp, 'ops.json'); fs.writeFileSync(ops, JSON.stringify([{ op: 'delete', voice: 'Oom bass', at: '2.1' }]));
  cli('apply', ops, dir, '--note', 'not wanted'); // v6, which the singer rejects
  const { child, url } = serve(dir); t.after(() => child.kill());
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } }); const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('lang', 'en'); sessionStorage.setItem('splash', 'off'); });
  await page.goto(await url);
  const version = (v) => page.waitForFunction((x) => document.querySelector('#verTxt').textContent === x, v, { timeout: 8000 });
  const pick = async (v) => { await page.click('#verBtn'); await page.locator('#verMenu button', { hasText: v }).first().click(); await version(v); };
  const feedback = () => JSON.parse(fs.readFileSync(path.join(dir, 'feedback.json'), 'utf8'));
  await version('v6'); await pick('v5');

  // on v5: one change that is meant, one note deleted by accident, two comments
  await page.evaluate(() => {
    const [a, b] = [P.song.tracks[3], P.song.tracks[5]], at = (tr, x) => tr.notes.find((n) => P.posOf(n.t) === x);
    at(a, '2.2').p += 1; b.notes = b.notes.filter((n) => n !== at(b, '4.1'));
    P.marks.push({ text: 'Symphonie en Jean majeur v5, bar 9', com: 'softer' }, { text: 'Symphonie en Jean majeur v5, bar 12', com: 'oops' }); saveEdits(); P.saveMarks(); P.renderMarks();
  });
  await until('the feedback', () => { try { return feedback().ops.length === 2; } catch { return false; } });
  await page.reload(); await version('v5'); // a reload comes back to the version being worked on
  assert.equal(await page.evaluate(() => P.changes().length), 2);
  await pick('v6'); // looking at the newest changes nothing about where the edits belong

  const wait = spawn(process.execPath, [BIN, 'wait', dir]); t.after(() => wait.kill()); let out = ''; wait.stdout.on('data', (d) => { out += d; }); const done = new Promise((r) => wait.on('exit', r));
  await page.waitForFunction(() => document.body.dataset.agent === 'listening', null, { timeout: 8000 });
  await page.click('#sendBtn'); await version('v5');
  assert.match(await page.textContent('#rcBase'), /Starting from v5, not from the newest/);
  assert.deepEqual(await page.locator('#rcBody h3').allTextContents(), ['Comments (2)', 'Notes you deleted', 'Notes you changed']);

  // the player's keys are off, Cancel sends and changes nothing
  await page.keyboard.press('Space'); assert.equal(await page.getAttribute('#play', 'aria-pressed'), 'false');
  await page.locator('#rcBody li button').nth(2).click(); assert.equal(await page.locator('#rcBody li.off').count(), 1);
  await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#recap').hidden);
  assert.equal(await page.evaluate(() => P.changes().length), 2); assert.equal(fs.existsSync(path.join(dir, '.oompah', 'sent.json')), false);

  // a long list says there is more below, until it is scrolled to the end
  await page.setViewportSize({ width: 375, height: 480 }); await page.click('#sendBtn'); await page.waitForFunction(() => document.querySelector('#rcBody').classList.contains('more'));
  await page.evaluate(() => { const b = document.querySelector('#rcBody'); b.scrollTop = b.scrollHeight; }); await page.waitForFunction(() => !document.querySelector('#rcBody').classList.contains('more'));
  await page.click('#rcCancel'); await page.setViewportSize({ width: 1512, height: 900 });

  // remove the accident and a comment, put one back and remove it again, send
  await page.click('#sendBtn');
  await page.locator('#rcBody li button').nth(1).click(); await page.locator('#rcBody li button').nth(2).click();
  await page.getByRole('button', { name: /Put back.*C4/ }).click(); assert.equal(await page.textContent('#rcSend'), 'Send (3)');
  await page.locator('#rcBody li button').nth(2).click(); assert.equal(await page.textContent('#rcSend'), 'Send (2)');
  await page.click('#rcSend'); await done;
  assert.match(out, /went back to this version[^]*softer[^]*4\. Pah high: 2\.2/); assert.doesNotMatch(out, /oops|deleted/);
  assert.equal(await page.evaluate(() => P.changes().length), 1); // the deleted note is back in the song too

  // the agent's version is made from v5, not from the rejected v6; later ones follow on from it
  const f = path.join(tmp, 'edits.json'); fs.writeFileSync(f, JSON.stringify(feedback().ops));
  assert.match(cli('apply', f, dir, '--note', 'as you did'), /v5\.mid → .*v7\.mid/);
  await version('v7'); await page.waitForFunction(() => /v7 opened · 1 change\(s\) since v5/.test(document.querySelector('#toastMsg').textContent));
  assert.match(cli('diff', dir), /v5\.mid → .*v7\.mid\n1 change/);
  assert.match(cli('dump', dir, '--bars', '2'), /v7\.mid[^]*Oom bass +1:C4/);
  cli('feedback', dir, '--done', 'ok'); await page.waitForFunction(() => document.querySelector('.sn').hidden, null, { timeout: 8000 });
  await page.click('#verBtn'); assert.match(await page.locator('#verMenu button').first().textContent(), /from v5 · as you did/); await page.keyboard.press('Escape');
  fs.writeFileSync(ops, JSON.stringify([{ op: 'delete', voice: 'Oom bass', at: '3.1' }]));
  assert.match(cli('apply', ops, dir), /v7\.mid → .*v8\.mid/); await version('v8');

  // a comment alone, written on an older version, builds on it too; saving from the player keeps the origin
  await pick('v7'); await page.keyboard.press('p'); const b = await page.locator('#rollbox').boundingBox();
  await page.mouse.move(b.x + b.width * 0.3, b.y + 40); await page.mouse.down(); await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.9, { steps: 4 }); await page.mouse.up();
  await page.fill('#mcom', 'from here'); await page.keyboard.press('Enter');
  await until('the comment, with v7 as the base', () => feedback().marks.length === 1 && /v7/.test(feedback().version)); assert.match(cli('info', dir), /v7\.mid/);
  await page.evaluate(() => { P.song.tracks[0].notes[20].p += 1; return OOMPAH.saveVersion(); }); await version('v9');
  assert.match(cli('diff', dir), /v7\.mid → .*v9\.mid/);
  assert.match(feedback().version, /v9|v7/); await until('the newest again', () => /v9/.test(feedback().version));
  assert.deepEqual(errors, []);
});

test('count-in: 0 to 4 bars, 0 switches it off, and note names do not move the volume bars', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song'); fs.cpSync(EXAMPLE, dir, { recursive: true });
  const { child, url } = serve(dir); t.after(() => child.kill());
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1512, height: 900 } });
  await page.goto(await url); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v5');
  const pick = (n) => page.evaluate((x) => document.querySelector(`#countSeg [data-n="${x}"]`).click(), n), toggle = () => page.evaluate(() => document.querySelector('#count').click());
  const now = () => page.evaluate(() => [document.querySelector('#count').getAttribute('aria-pressed'), [...document.querySelectorAll('#countSeg [aria-pressed=true]')].map((b) => b.dataset.n).join(), document.querySelector('.quick [data-for=count]').getAttribute('aria-pressed')].join(' '));
  // beats counted before the song starts, in 3/4
  const beats = () => page.evaluate(() => { start(true); const n = beatQ.filter((b) => b.count).length; stop(); return n; });
  assert.equal(await now(), 'true 2 true'); assert.equal(await beats(), 6);
  await pick(4); assert.equal(await beats(), 12);
  await pick(0); assert.equal(await now(), 'false 0 false'); assert.equal(await beats(), 0);
  await toggle(); assert.equal(await now(), 'true 4 true');
  await toggle(); assert.equal(await now(), 'false 0 false');
  await pick(1); assert.equal(await now(), 'true 1 true'); assert.equal(await beats(), 3);

  const widths = await page.evaluate(() => { const r = document.querySelector('.trk'), n = r.querySelector('.now'), v = r.querySelector('input[type=range]'); return [...new Set(['·', 'C4', 'E♭4', 'F♯5', 'sol3', 'la♭3', 'fa♯4'].map((x) => { n.textContent = x; return v.getBoundingClientRect().width; }))]; });
  assert.equal(widths.length, 1);
});

test('the opening: in full, short on reload, a key skips it without playing the song, and it waits for a slow song', { skip: chromium ? false : 'Playwright is not installed', timeout: 60000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-e2e-')); t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const dir = path.join(tmp, 'song'); fs.cpSync(EXAMPLE, dir, { recursive: true });
  const { child, url } = serve(dir); t.after(() => child.kill()); const at = await url;
  const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' })); t.after(() => browser.close());
  const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const up = () => page.locator('#splash').count(), gone = () => page.waitForFunction(() => !document.querySelector('#splash'), null, { timeout: 12000 });
  const bars = () => page.evaluate(() => [...document.querySelectorAll('meta[name=theme-color]')].map((m) => m.content));
  await page.goto(at); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v5');
  assert.equal(await up(), 1); assert.deepEqual(await bars(), ['#FFC71F', '#FFC71F']);
  await page.keyboard.press('Space'); await gone();
  assert.equal(await page.evaluate(() => P.playing), false); assert.deepEqual(await bars(), ['#E6E7E4', '#141414']);
  // a refresh, or another song: a shorter one
  const from = Date.now(); await page.reload(); assert.equal(await up(), 1); await gone(); const short = Date.now() - from; assert.ok(short > 1800 && short < 3800, `${short} ms`);
  // a slow song: it stays until the song is there, then uncovers it
  await page.route('**/api/project*', async (r) => { await new Promise((ok) => setTimeout(ok, 2500)); await r.continue(); });
  await page.reload(); await page.waitForTimeout(2400); assert.equal(await up(), 1);
  await gone(); assert.equal(await page.textContent('#verTxt'), 'v5'); await page.unroute('**/api/project*');
  // not after an update, which restarts the page by itself
  await page.evaluate(() => sessionStorage.setItem('splash', 'next')); await page.reload(); assert.equal(await up(), 0);
  // less movement asked for: a still picture that leaves by itself
  // an iPhone takes a strip off the top without telling: the drawing follows, no edges at the sides
  await page.evaluate(() => sessionStorage.setItem('splash', '1')); await page.reload(); await page.addStyleTag({ content: '#splash{top:59px!important}' });
  await page.waitForFunction(() => { const e = document.querySelector('#splash'); return e && e.firstChild.getAttribute('viewBox') === `0 0 ${e.clientWidth} ${e.clientHeight}` && e.clientHeight === innerHeight - 59; }, null, { timeout: 2000 }); await gone();
  assert.equal(await page.evaluate(() => document.documentElement.style.backgroundColor), '');
  // from a page on screen: a wave covers it from the bottom, then the page restarts and they carry on; asking twice is asking once
  await page.evaluate(() => { window.before = true; window.went = 0; const go = () => { went++; location.reload(); }; SPLASH.away(go); SPLASH.away(go); }); await page.waitForTimeout(250);
  assert.deepEqual(await page.evaluate(() => [window.before, went, document.querySelectorAll('#splash').length, getComputedStyle(document.querySelector('#splash')).backgroundColor]), [true, 0, 1, 'rgba(0, 0, 0, 0)']);
  await page.waitForFunction(() => !window.before && document.querySelector('#splash'), null, { timeout: 5000 }); await gone(); assert.equal(await page.evaluate(() => sessionStorage.splash), '1');
  // the same three walk in the info panel, only while it is open
  const legs = () => page.evaluate(() => document.querySelector('#ksTitle g').innerHTML), moves = async () => { const was = await legs(); await page.waitForTimeout(150); return was !== await legs(); };
  await page.click('#helpBtn'); await page.locator('#ksTitle svg').waitFor(); assert.equal(await moves(), true); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#keysheet').hidden); assert.equal(await moves(), false);
  const calm = await browser.newPage({ reducedMotion: 'reduce' }); await calm.goto(at); assert.equal(await calm.locator('#splash').count(), 1);
  await calm.waitForFunction(() => !document.querySelector('#splash'), null, { timeout: 8000 });
  await calm.reload(); assert.equal(await calm.locator('#splash').count(), 0);
  assert.deepEqual(errors, []);
});

// Songs: the first screen, importing, switching and folders with the server; the website and links without it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur'), SONG = 'Symphonie en Jean majeur', MID = path.join(EXAMPLE, `${SONG} v29.mid`);
process.env.OOMPAH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-home-'));
const { startServer } = await import('../server/server.js');
let chromium = null;
try { ({ chromium } = await import('playwright')); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
const opt = { skip: chromium ? false : 'Playwright is not installed', timeout: 90000 };
const launch = () => chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const temp = (t) => { const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-songs-'))); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const ready = (page, title) => page.waitForFunction((x) => document.querySelector('#ftitle').textContent === x && !document.body.classList.contains('empty'), title, { timeout: 10000 });
const newPage = async (ctx, errors) => { const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message)); return page; };

test('server: only this computer, and only song folders', async (t) => {
  const dir = temp(t), { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const port = new URL(url).port, status = (headers) => new Promise((ok) => http.get({ port, host: '127.0.0.1', path: '/api/folders', headers }, (r) => { r.resume(); ok(r.statusCode); }));
  assert.equal(await status({ host: 'evil.example' }), 403);
  assert.equal(await status({ host: `localhost:${port}` }), 200);
  const post = (p, body) => fetch(url.replace('localhost', '127.0.0.1') + p, { method: 'POST', body });
  assert.equal((await post('/api/songs/open', JSON.stringify({ id: dir }))).status, 404);
  assert.notEqual((await post('/api/songs?name=x.mid', 'not midi')).status, 200);
  assert.deepEqual(fs.readdirSync(dir), []); // nothing half made
  const j = await (await post('/api/songs?name=' + encodeURIComponent('../../a:b.mid'), fs.readFileSync(MID))).json();
  assert.equal(path.dirname(j.id), dir);
  assert.ok(fs.existsSync(path.join(j.id, 'project.json')) && fs.existsSync(path.join(j.id, 'AGENTS.md')));
});

test('songs on the computer: first screen, import, switch, choose where', opt, async (t) => {
  const dir = temp(t), other = path.join(dir, 'Elsewhere'); fs.mkdirSync(other);
  const { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const b = await launch(); t.after(() => b.close());
  const errors = [], page = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await page.goto(url);
  await page.locator('#emImport').waitFor(); assert.equal(await page.locator('.dock').isVisible(), false);
  assert.match(await page.textContent('#emWhere'), new RegExp(path.basename(dir)));

  await page.setInputFiles('#file', { name: 'My tune.mid', mimeType: 'audio/midi', buffer: fs.readFileSync(MID) });
  await ready(page, 'My tune'); assert.ok(fs.existsSync(path.join(dir, 'My tune', 'My tune v1.mid')));
  assert.match(await page.textContent('#toastMsg'), /Saved in .*My tune/);

  // a comment and a saved version belong to this song
  await page.evaluate(() => { P.marks.push({ text: 'bar 1', com: 'softer' }); P.saveMarks(); P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); });
  await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v2');

  // new songs elsewhere from now on; the comment typed just before switching is not lost, and stays behind
  await page.click('#songsBtn'); await page.click('[data-act=home]'); await page.locator('#fdList button', { hasText: 'Elsewhere' }).click();
  await page.waitForFunction(() => /Elsewhere$/.test(document.querySelector('#fdPath').textContent)); await page.click('#fdOk');
  await page.waitForFunction(() => document.querySelector('#folders').hidden);
  await page.evaluate(() => { P.marks.push({ text: 'bar 2', com: 'louder' }); P.saveMarks(); });
  await page.click('#songsBtn'); await page.click('[data-act=demo]'); await ready(page, SONG);
  assert.ok(fs.existsSync(path.join(other, 'oompah-demo', 'project.json')));
  assert.equal(await page.evaluate(() => P.marks.length), 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'My tune', 'feedback.json'))).marks.map((m) => m.comment), ['softer', 'louder']);
  await page.click('#songsBtn'); await page.locator('.songrow').first().waitFor(); assert.equal(await page.locator('.songrow').count(), 2);
  await page.locator('.songrow button[data-id]', { hasText: 'My tune' }).click(); await ready(page, 'My tune');
  assert.equal(await page.evaluate(() => P.marks.length), 2);
  assert.deepEqual(errors, []);
});

test('the website: a link opens on another device, and songs stay in the browser', opt, async (t) => {
  const site = path.join(temp(t), 'site'); execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-site.js'), site]);
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const web = http.createServer((q, r) => { const p = q.url.split('?')[0].replace(/^\/oompah\//, ''), f = path.join(site, decodeURIComponent(p) || 'index.html'); if (!q.url.startsWith('/oompah/') || !fs.existsSync(f)) { r.writeHead(404); r.end('<h1>404</h1>'); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => web.listen(0, '127.0.0.1', ok)); t.after(() => { web.closeAllConnections(); web.close(); });
  const at = `http://127.0.0.1:${web.address().port}/oompah/`, b = await launch(); t.after(() => b.close());
  const errors = [], me = await b.newContext({ locale: 'en-GB' }), page = await newPage(me, errors);
  await page.goto(at); await page.locator('#emDemo').click(); await ready(page, SONG);
  assert.equal(await page.locator('#sendBtn').isVisible(), false);

  // no agent here: Edit explains where editing happens (P and C too), and changes nothing
  for (const open of [() => page.click('#editBtn'), () => page.keyboard.press('c')]) {
    await open(); await page.locator('#aiGo').waitFor(); assert.match(await page.getAttribute('#aiGo', 'href'), /github\.com\/jorisdemange\/oompah/);
    await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#agentinfo').hidden);
    assert.equal(await page.locator('#editp').isVisible(), false);
  }

  // save a version: still there after a reload
  await page.evaluate(() => { P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); });
  await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v30'); await page.reload(); await ready(page, SONG);
  assert.equal(await page.textContent('#verTxt'), 'v30');

  // the link carries this version, lyrics and sections, to a phone that has never seen it
  const made = await page.evaluate(async () => ({ link: location.origin + location.pathname + '#s=' + (await SHARE.link({ name: P.song.file, bytes: P.song.bytes, project: OOMPAH.project })).split('#s=')[1], pitch: P.song.tracks[0].notes[0].p, lyr: P.song.lyr.join('') }));
  assert.ok(made.link.length < 6000, `link of ${made.link.length}`);
  const friend = await b.newContext({ locale: 'fr-FR', viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true }), phone = await newPage(friend, errors);
  await phone.goto(made.link); await ready(phone, SONG);
  assert.deepEqual(await phone.evaluate(() => ({ v: document.querySelector('#verTxt').textContent, pitch: P.song.tracks[0].notes[0].p, lyr: P.song.lyr.join(''), lang: document.documentElement.lang })), { v: 'v30', pitch: made.pitch, lyr: made.lyr, lang: 'fr' });
  await phone.click('#playBtn, #play'); await phone.waitForFunction(() => P.playing !== false);

  // opened again: the same song, not a second copy. A broken link says so.
  await phone.goto('about:blank'); await phone.goto(made.link); await ready(phone, SONG);
  assert.equal(await phone.evaluate(async () => (await (await LIBRARY.api('/api/songs')).json()).songs.length), 1);
  const bad = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await bad.goto(made.link.slice(0, -400));
  await bad.locator('#emImport').waitFor(); await bad.waitForFunction(() => /incomplete/.test(document.querySelector('#toastMsg').textContent));
  assert.deepEqual(errors, []);
});

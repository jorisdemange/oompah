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
const EXAMPLE = path.join(ROOT, 'examples', 'symphonie-en-jean-majeur'), SONG = 'Symphonie en Jean majeur', DEMO = `DEMO: ${SONG}`, MID = path.join(EXAMPLE, `${SONG} v5.mid`);
process.env.OOMPAH_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-home-'));
const { startServer } = await import('../server/server.js');
let chromium = null;
try { ({ chromium } = await import('playwright')); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
const opt = { skip: chromium ? false : 'Playwright is not installed', timeout: 90000 };
const launch = () => chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const temp = (t) => { const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-songs-'))); t.after(() => fs.rmSync(d, { recursive: true, force: true })); return d; };
const ready = (page, title) => page.waitForFunction((x) => document.querySelector('#ftitle').textContent === x && !document.body.classList.contains('empty'), title, { timeout: 10000 });
const newPage = async (ctx, errors) => { const page = await ctx.newPage(); await page.addInitScript(() => { try { sessionStorage.setItem('splash', 'off'); } catch { /* a blank page */ } }); page.on('pageerror', (e) => errors.push(e.message)); return page; };

async function website(t, env = {}, site = path.join(temp(t), 'site')) {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-site.js'), site], { env: { ...process.env, ...env } });
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const web = http.createServer((q, r) => { const p = q.url.split('?')[0].replace(/^\/oompah\//, ''), f = path.join(site, decodeURIComponent(p).replace(/(^|\/)$/, '$1index.html')); if (!q.url.startsWith('/oompah/') || !fs.existsSync(f)) { r.writeHead(404); r.end('<h1>404</h1>'); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => web.listen(0, '127.0.0.1', ok)); t.after(() => { web.closeAllConnections(); web.close(); });
  return `http://127.0.0.1:${web.address().port}/oompah/`;
}

test('server: only this computer, and only song folders', async (t) => {
  const dir = temp(t), { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const port = new URL(url).port, status = (headers) => new Promise((ok) => http.get({ port, host: '127.0.0.1', path: '/api/songs', headers }, (r) => { r.resume(); ok(r.statusCode); }));
  assert.equal(await status({ host: 'evil.example' }), 403);
  assert.equal(await status({ host: `localhost:${port}` }), 200);
  const post = (p, body) => fetch(url.replace('localhost', '127.0.0.1') + p, { method: 'POST', body });
  assert.equal((await post('/api/songs/open', JSON.stringify({ id: dir }))).status, 404);
  assert.notEqual((await post('/api/songs?name=x.mid', 'not midi')).status, 200);
  assert.deepEqual(fs.readdirSync(dir), []); // nothing half made
  const j = await (await post('/api/songs?name=' + encodeURIComponent('../../a:b.mid'), fs.readFileSync(MID))).json();
  assert.equal(path.dirname(j.id), dir);
  assert.ok(fs.existsSync(path.join(j.id, 'project.json')) && fs.existsSync(path.join(j.id, 'AGENTS.md')));
  fs.rmSync(j.id, { recursive: true }); await new Promise((ok) => setTimeout(ok, 500)); // the open song's folder is deleted: still running
  assert.deepEqual((await (await fetch(url.replace('localhost', '127.0.0.1') + '/api/songs')).json()).songs.filter((x) => x.id === j.id), []);
});

test('songs on the computer: first screen, import, switch, choose where', opt, async (t) => {
  const dir = temp(t), other = path.join(dir, 'Elsewhere'); fs.mkdirSync(other);
  const { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const b = await launch(); t.after(() => b.close());
  const errors = [], page = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await page.goto(url);
  await page.locator('#hImport').waitFor(); assert.equal(await page.locator('.dock').isVisible(), false); assert.match(await page.textContent('#hWhere'), new RegExp(path.basename(dir)));

  await page.setInputFiles('#file', { name: 'My tune.mid', mimeType: 'audio/midi', buffer: fs.readFileSync(MID) });
  await ready(page, 'My tune'); assert.ok(fs.existsSync(path.join(dir, 'My tune', 'My tune v1.mid')));
  assert.match(await page.textContent('#toastMsg'), /Saved in .*My tune/);

  // a comment and a saved version belong to this song
  await page.evaluate(() => { P.marks.push({ text: 'bar 1', com: 'softer' }); P.saveMarks(); P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); });
  await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v2');

  // new songs elsewhere from now on; the comment typed just before switching is not lost, and stays behind
  const says = (re) => page.waitForFunction((x) => !document.querySelector('#toast').hidden && new RegExp(x).test(document.querySelector('#toastMsg').textContent), re);
  const answer = path.join(dir, 'answer.txt'), picker = path.join(dir, 'picker.mjs'), choose = async (act, folder) => { fs.writeFileSync(answer, folder); await page.click('#songsBtn'); await page.click(`[data-act=${act}]`); }; // stands in for the computer's folder window
  fs.writeFileSync(picker, `import fs from 'node:fs'; process.stdout.write(fs.readFileSync(${JSON.stringify(answer)}, 'utf8'));`); process.env.OOMPAH_PICKER = picker; t.after(() => { delete process.env.OOMPAH_PICKER; });
  await choose('home', other); await says('New songs go in .*Elsewhere');
  await page.evaluate(() => { P.marks.push({ text: 'bar 2', com: 'louder' }); P.saveMarks(); });
  await page.click('#songsBtn'); await page.click('[data-act=demo]'); await ready(page, DEMO);
  assert.ok(fs.existsSync(path.join(other, 'oompah-demo', 'project.json')));
  assert.equal(await page.evaluate(() => P.marks.length), 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, 'My tune', 'feedback.json'))).marks.map((m) => m.comment), ['softer', 'louder']);
  await page.click('#songsBtn'); await page.locator('.songrow').first().waitFor(); assert.equal(await page.locator('.songrow').count(), 2);
  await page.locator('.songrow button[data-id]', { hasText: 'My tune' }).click(); await ready(page, 'My tune');
  assert.equal(await page.evaluate(() => P.marks.length), 2);

  // off the list and back, where it was; its folder is never touched. All with the keyboard, even after a click on a button that goes away
  const rows = () => page.locator('.songrow b').allTextContents(), shown = () => page.evaluate(() => !document.querySelector('#songMenu').hidden), demo = path.join(other, 'oompah-demo');
  const menu = async () => { await page.click('#songsBtn'); await page.locator('.songrow').first().waitFor(); };
  await menu(); assert.deepEqual(await rows(), ['My tune', DEMO]); assert.match(await page.locator('.songrow span').last().textContent(), /^6 voices · 2:49 · v5$/);
  await page.locator('.songrow .x').click(); await says('off the list'); assert.deepEqual(await rows(), ['My tune']); assert.ok(fs.existsSync(demo));
  await page.click('#toastBtn'); await page.waitForFunction(() => document.querySelectorAll('.songrow').length === 2); assert.deepEqual(await rows(), ['My tune', DEMO]);
  await page.locator('#songMenu h3').last().click(); await page.keyboard.press('Space'); assert.equal(await page.evaluate(() => P.playing), false); assert.ok(await shown()); await page.keyboard.press('Escape'); assert.equal(await shown(), false);
  await page.focus('#songsBtn'); await page.keyboard.press('Enter'); const at = () => page.evaluate(() => document.activeElement.textContent); await page.waitForFunction(() => document.activeElement.closest('.songrow'));
  await page.keyboard.press('d'); assert.match(await at(), /DEMO/); await page.waitForTimeout(750); await page.keyboard.press('s'); assert.match(await at(), /Show folder/); await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Delete'); await says('off the list'); assert.deepEqual(await rows(), ['My tune']); await page.keyboard.press('Escape');

  // opening a folder: one without a song says so, closing the window changes nothing, a song opens
  await choose('folder', other); await says('No MIDI file in'); await choose('folder', ''); await page.waitForFunction(() => document.querySelector('#toast').hidden); await ready(page, 'My tune');
  await choose('folder', demo); await ready(page, DEMO); await menu(); assert.deepEqual(await rows(), ['My tune', DEMO]); await page.keyboard.press('Escape');
  await page.setInputFiles('#file', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('nope') }); await says('isn’t a MIDI file');
  assert.deepEqual(errors, []);
});

test('the website: songs stay in the browser; codes in any shape', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  const errors = [], me = await b.newContext({ locale: 'en-GB' }), page = await newPage(me, errors);
  // the three walk on the notes, wait under a panel, and are gone once a song is open
  const walkers = () => page.evaluate(() => document.querySelector('#hRoll .crew').innerHTML), walk = async () => { const was = await walkers(); await page.waitForTimeout(150); return was !== await walkers(); };
  await page.goto(at); await page.locator('#hRoll .crew g').first().waitFor(); { const was = await walkers(); await page.waitForFunction((x) => document.querySelector('#hRoll .crew').innerHTML !== x, was); }
  await page.click('#helpBtn'); await page.waitForTimeout(100); assert.equal(await walk(), false);
  assert.equal(await page.inputValue('#ksPace'), '170'); assert.equal(await page.getAttribute('#ksPace', 'aria-valuetext'), '170 BPM'); // the three in the panel walk at the pace of the home page
  await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#keysheet').hidden); await page.locator('#hMain').click(); await ready(page, DEMO); assert.equal(await page.locator('#hRoll .crew g').count(), 0); assert.equal(page.url(), at + '#demo');
  assert.equal(await page.locator('#sendBtn').isVisible(), false);

  // no agent here: Edit explains where editing happens (P and C too), and changes nothing
  for (const open of [() => page.click('#editBtn'), () => page.keyboard.press('c')]) {
    await open(); await page.locator('#aiGo').waitFor(); assert.match(await page.getAttribute('#aiGo', 'href'), /github\.com\/jorisdemange\/oompah/);
    await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#agentinfo').hidden);
    assert.equal(await page.locator('#editp').isVisible(), false);
  }

  // save a version: still there after a reload
  await page.evaluate(() => { P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); });
  await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v6'); await page.reload(); await ready(page, DEMO);
  assert.equal(await page.textContent('#verTxt'), 'v6');

  // an address with something else after the #: says so, and the app is there
  for (const hash of ['#o=abcdefGHIJ12.abcdefghijklmnopqrstuv', '#jkt-zoyy']) { const bad = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await bad.goto(at + hash); await bad.locator('#hImport').waitFor(); await bad.waitForFunction(() => /incomplete/.test(document.querySelector('#toastMsg').textContent)); }
  // a code is found however it is typed or sent
  const found = (x) => page.evaluate((y) => { const f = SHARE.find(y); return f.code || (f.demo ? 'demo' : 'no'); }, x);
  for (const x of ['jkt-zoyy-kom', ' JKT zoyy KOM ', 'jktzoyykom', 'jkt–zoyy–kom', at + '#jkt-zoyy-kom', 'Here: https://x.y/#JKT-zoyy-kom, see you', 'the code is jkt-zoyy-kom!']) assert.equal(await found(x), 'jkt-zoyy-kom', x);
  assert.equal(await found('Demo'), 'demo'); for (const x of ['', 'jkt-zoyy', 'jkt-zoyy-komm', 'hello', 'https://x.y/#jkt-zoyy-komm']) assert.equal(await found(x), 'no', x);
  assert.deepEqual(errors, []);
});

// the storage for shared songs uses the SQLite built into newer versions of Node
let startStore = null; try { ({ startStore } = await import('../cloud/local.js')); } catch (e) { if (e.code !== 'ERR_UNKNOWN_BUILTIN_MODULE') throw e; }
const noStore = 'needs Node 22.13 or newer (node:sqlite)';

test('storage: the update key decides, what is old goes, only our pages write', { skip: startStore ? false : noStore }, async (t) => {
  const s = await startStore(); t.after(s.close);
  const id = 'abcdefGHIJ12', key = 'k'.repeat(22), other = 'x'.repeat(22), call = (method, { k, body, origin = 'https://jorisdemange.github.io', at = id } = {}) => fetch(`${s.url}/s/${at}`, { method, body, headers: { Origin: origin, ...(k ? { Authorization: 'Bearer ' + k } : {}) } });
  const song = (n, size = 40) => new Uint8Array(size).fill(n), read = async () => new Uint8Array(await (await call('GET')).arrayBuffer())[0];
  assert.equal((await call('GET')).status, 404);
  assert.equal((await call('PUT', { body: song(1) })).status, 401);
  assert.equal((await call('PUT', { k: key, body: song(1), origin: 'https://evil.example' })).status, 403);
  assert.equal((await call('PUT', { k: key, body: song(1) })).status, 204); assert.equal(await read(), 1);
  assert.equal((await call('PUT', { k: key, body: song(1), origin: 'https://oompah.jorisdemange.fr' })).status, 204); assert.equal((await call('PUT', { k: key, body: song(1), origin: 'https://oompah.jorisdemange.fr.evil.example' })).status, 403);
  assert.equal((await call('PUT', { k: other, body: song(2) })).status, 403); assert.equal((await call('DELETE', { k: other })).status, 404); assert.equal(await read(), 1);
  assert.equal((await call('PUT', { k: key, body: song(3) })).status, 204); assert.equal(await read(), 3);
  assert.equal((await call('PUT', { k: key, body: song(4, 100001) })).status, 413); assert.equal((await call('PUT', { k: key, body: song(4, 5) })).status, 400);
  assert.equal((await call('GET', { at: 'short' })).status, 404); assert.equal(await read(), 3);
  // opening keeps it 90 days; the nightly sweep takes only what is past its date
  const days = () => Math.round((s.db.prepare('SELECT expires FROM songs').get().expires - Date.now()) / 86400e3);
  s.db.exec(`UPDATE songs SET expires = ${Date.now() + 5 * 86400e3}`); await s.sweep(); assert.equal(days(), 5); await read(); assert.equal(days(), 90);
  s.db.exec(`UPDATE songs SET expires = ${Date.now() - 1}`); assert.equal((await call('GET')).status, 404); await s.sweep(); assert.equal(s.db.prepare('SELECT count(*) n FROM songs').get().n, 0);
  await call('PUT', { k: key, body: song(1) }); assert.equal((await call('DELETE', { k: key })).status, 204); assert.equal((await call('GET')).status, 404);
  // full: no new song, but the ones there can still change
  await call('PUT', { k: key, body: song(1) }); s.db.exec("WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM c WHERE i < 999) INSERT INTO songs (id, data, owner, expires) SELECT 'x' || i, x'00', '', 9e15 FROM c");
  assert.equal((await call('PUT', { k: key, body: song(1), at: 'another12345' })).status, 507); assert.equal((await call('PUT', { k: key, body: song(6) })).status, 204); assert.equal(await read(), 6);
});

test('storage: counts who has a song open, for its owner only', { skip: startStore ? false : noStore }, async (t) => {
  const s = await startStore(); t.after(s.close);
  const id = 'abcdefGHIJ12', key = 'k'.repeat(22), Origin = 'https://jorisdemange.github.io', at = `${s.url}/s/${id}`;
  const beat = async (v, more = '', o = Origin) => (await fetch(`${at}/live?v=${v.repeat(12)}${more}`, { method: 'POST', headers: { Origin: o } })).status;
  const ask = (k) => fetch(`${at}/live`, { headers: { Origin, ...(k ? { Authorization: 'Bearer ' + k } : {}) } }), counts = async () => (await ask(key)).json();
  const put = () => fetch(at, { method: 'PUT', body: new Uint8Array(40), headers: { Origin, Authorization: 'Bearer ' + key } });
  assert.equal(await beat('a', '&new=1'), 404); await put(); assert.deepEqual(await counts(), { live: 0, total: 0 });
  assert.equal(await beat('a', '&new=1'), 204); assert.equal(await beat('a'), 204); assert.equal(await beat('b', '&new=1'), 204); assert.deepEqual(await counts(), { live: 2, total: 2 });
  assert.equal(await beat('b', '&bye=1'), 204); await put(); assert.deepEqual(await counts(), { live: 1, total: 2 }); // a new version keeps the count
  assert.equal((await ask()).status, 401); assert.equal((await ask('x'.repeat(22))).status, 404); assert.equal(await beat('c', '', 'https://evil.example'), 403); assert.equal(await beat('!'), 400);
  s.db.exec(`UPDATE live SET seen = ${Date.now() - 151e3}`); assert.deepEqual(await counts(), { live: 0, total: 2 }); await s.sweep(); assert.equal(s.db.prepare('SELECT count(*) n FROM live').get().n, 0);
  s.db.exec(`WITH RECURSIVE c(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM c WHERE i < 300) INSERT INTO live SELECT '${id}', i, 9e15 FROM c`); assert.equal(await beat('d'), 404);
});

test('sharing: one short link that opens the version shared last, until it is stopped', { ...opt, skip: opt.skip || (startStore ? false : noStore) }, async (t) => {
  const store = await startStore(); t.after(store.close);
  const at = await website(t, { OOMPAH_STORE: store.url });
  process.env.OOMPAH_STORE = store.url; process.env.OOMPAH_SITE = at; t.after(() => { delete process.env.OOMPAH_STORE; delete process.env.OOMPAH_SITE; });
  const dir = path.join(temp(t), 'song'); fs.cpSync(EXAMPLE, dir, { recursive: true });
  const { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const b = await launch(); t.after(() => b.close()); const errors = [];
  const page = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await page.goto(url); await ready(page, SONG);
  const openShare = async () => { await page.click('#shareBtn'); await page.locator('#shBody').waitFor(); }, shut = async () => { await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#sharing').hidden); };
  const secret = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, '.oompah', 'share.json'))); } catch { return null; } };

  await openShare(); const link = await page.inputValue('#shLink');
  assert.match(link.slice(at.length), /^#[a-hjkm-z]{3}-[a-hjkm-z]{4}-[a-hjkm-z]{3}$/); assert.ok(link.startsWith(at)); assert.equal('#' + await page.textContent('#shCodeTxt'), link.slice(at.length));
  assert.ok(!JSON.stringify(store.db.prepare('SELECT id, owner FROM songs').all()).includes(link.slice(-12))); // the storage never sees the code
  assert.equal(await page.locator('#shNew').isVisible(), false);
  const kept = Buffer.from(store.db.prepare('SELECT data FROM songs').get().data).toString('latin1'); assert.doesNotMatch(kept, /MThd|Symphonie/);
  await shut();

  const phoneCtx = await b.newContext({ locale: 'en-GB', viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true }), phone = await newPage(phoneCtx, errors);
  const shows = (p, v) => p.waitForFunction((x) => document.querySelector('#verTxt').textContent === x, v, { timeout: 10000 });
  await phone.goto(link); await ready(phone, SONG); await shows(phone, 'v5');
  assert.equal(await phone.evaluate(() => P.song.lyr.join('')), await page.evaluate(() => P.song.lyr.join('')));

  // a new version stays private until it is shared; then the same link opens it
  await page.evaluate(() => { P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); }); await shows(page, 'v6');
  await phone.reload(); await ready(phone, SONG); await shows(phone, 'v5');
  await openShare(); assert.match(await page.textContent('#shNew'), /You are on v6/); await page.click('#shUpdate');
  await page.waitForFunction(() => /now opens v6/.test(document.querySelector('#shNote').textContent)); assert.equal(await page.inputValue('#shLink'), link); assert.equal(await page.locator('#shNew').isVisible(), false); await shut();
  await phone.goto(at); await phone.locator('.h-tag.new', { hasText: 'New V6' }).waitFor(); await phone.click('.h-row'); await ready(phone, SONG); await shows(phone, 'v6'); // the site itself, without the link: the home page says so
  await phone.waitForFunction(() => /New version: v6/.test(document.querySelector('#toastMsg').textContent));
  assert.equal(await phone.evaluate(async () => (await (await LIBRARY.api('/api/songs')).json()).songs.length), 1);

  // a new title: kept in project.json, offered to the friend like any change; a name the friend gave wins
  const rename = async (p, name, key = 'Enter') => { await p.click('#titleBtn'); await p.fill('#titleIn', name); await p.keyboard.press(key); await p.locator('#titleBtn').waitFor(); };
  await rename(page, 'Not this', 'Escape'); assert.equal(await page.textContent('#ftitle'), SONG); await rename(page, '   '); assert.equal(await page.textContent('#ftitle'), SONG);
  await rename(page, ' Our  waltz '); await ready(page, 'Our waltz'); await page.reload(); await ready(page, 'Our waltz');
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'project.json'))).title, 'Our waltz'); assert.ok(fs.existsSync(path.join(dir, `${SONG} v6.mid`)));
  await openShare(); assert.match(await page.textContent('#shNew'), /title/); await page.click('#shUpdate'); await page.waitForFunction(() => /now opens/.test(document.querySelector('#shNote').textContent)); await shut();
  await phone.reload(); await ready(phone, 'Our waltz'); await rename(phone, 'Mine'); await ready(phone, 'Mine');
  await rename(page, SONG); await ready(page, SONG); await openShare(); await page.click('#shUpdate'); await page.waitForFunction(() => /now opens/.test(document.querySelector('#shNote').textContent)); await shut();
  await phone.reload(); await ready(phone, 'Mine'); await rename(phone, SONG); await ready(phone, SONG);

  // passing it on gives the same link; back to the older version works too
  await phone.click('#shareBtn'); await phone.locator('#shBody').waitFor(); assert.equal(await phone.inputValue('#shLink'), link); assert.equal(await phone.locator('#shStop').isVisible(), false);
  await page.click('#verBtn'); await page.locator('#verMenu button', { hasText: 'v5' }).click(); await shows(page, 'v5');
  await openShare(); await page.click('#shUpdate'); await page.waitForFunction(() => /now opens v5/.test(document.querySelector('#shNote').textContent)); await shut();
  await phone.reload(); await ready(phone, SONG); await shows(phone, 'v5');

  // no network: the friend practises with what is there, the owner is told, and nothing is lost
  await phoneCtx.route(store.url + '/**', (r) => r.abort()); await phone.reload(); await ready(phone, SONG); await phoneCtx.unroute(store.url + '/**');
  await page.route(store.url + '/**', (r) => r.abort()); await page.evaluate(() => { OOMPAH.project.sections[0].name = 'Claps'; });
  await openShare(); assert.match(await page.textContent('#shNew'), /lyrics or sections/); await page.click('#shUpdate'); await page.waitForFunction(() => /online/.test(document.querySelector('#shNote').textContent)); await page.unroute(store.url + '/**');
  assert.equal(await page.inputValue('#shLink'), link);

  // nobody opened it for 90 days: opening Share brings the same link back
  await shut(); store.db.exec('DELETE FROM songs'); await openShare(); assert.equal(await page.inputValue('#shLink'), link); assert.equal(store.db.prepare('SELECT count(*) n FROM songs').get().n, 1);

  // who is listening: a badge and a line for the owner, nothing for the singer; one person counts once
  const live = async (n) => { let is; for (let i = 0; i < 40; i++) { is = await page.evaluate(async () => { await VIEWERS.look(); const b = document.querySelector('#shLive'); return b.hidden ? '' : b.textContent; }); if (is === n) return; await page.waitForTimeout(200); } assert.equal(is, n); }, line = () => page.textContent('#shView');
  store.db.exec('UPDATE songs SET views = 1'); // the storage was emptied above, the phone knows it was counted
  await phone.reload(); await ready(phone, SONG); await live('1'); const total = +(await line()).match(/1 live, (\d+) in total/)[1];
  assert.equal(await phone.locator('#shLive').isVisible(), false); await phone.reload(); await ready(phone, SONG); await live('1'); assert.match(await line(), new RegExp(`1 live, ${total} in total`));
  const two = await b.newContext({ locale: 'en-GB' }), friend = await newPage(two, errors); await friend.goto(link); await ready(friend, SONG); await live('2'); assert.match(await line(), new RegExp(`2 live, ${total + 1} in total`));
  await friend.goto('about:blank'); await phone.goto('about:blank'); await live(''); assert.match(await line(), new RegExp(`0 live, ${total + 1} in total`)); await two.close(); await phone.goto(link); await ready(phone, SONG);

  // stop: gone from the storage, the friend keeps a copy, a newcomer is told, and sharing again makes a new link
  await page.click('#shStop'); assert.equal(store.db.prepare('SELECT count(*) n FROM songs').get().n, 1); await page.click('#shStop');
  await page.waitForFunction(() => /no longer works/.test(document.querySelector('#shNote').textContent)); assert.equal(secret(), null); assert.equal(store.db.prepare('SELECT count(*) n FROM songs').get().n, 0); await shut();
  await phone.goto('about:blank'); await phone.goto(link); await ready(phone, SONG);
  const late = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await late.goto(link); await late.locator('#hImport').waitFor(); await late.waitForFunction(() => /no longer shared/.test(document.querySelector('#toastMsg').textContent));
  await openShare(); assert.notEqual(await page.inputValue('#shLink'), link); await shut();
  // a link from before the codes: sharing again makes a code and takes the old one down
  const old = { id: 'oldoldoldold', key: 'k'.repeat(22), secret: 's'.repeat(22), file: 'x v1.mid', sum: 'x' }; await page.evaluate((o) => SHARE.put(o, new Uint8Array(40)), old); fs.writeFileSync(path.join(dir, '.oompah', 'share.json'), JSON.stringify(old));
  const has = () => store.db.prepare("SELECT count(*) n FROM songs WHERE id = 'oldoldoldold'").get().n; assert.equal(has(), 1); await page.reload(); await ready(page, SONG); await openShare(); assert.match(await page.inputValue('#shLink'), /#\w{3}-\w{4}-\w{3}$/);
  for (let i = 0; i < 40 && has(); i++) await page.waitForTimeout(50); assert.equal(has(), 0);
  assert.deepEqual(errors, []);
});

test('the brand page: the three walk at the slider\'s pace, and the opening is left alone', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  const page = await b.newPage({ locale: 'fr-FR', viewport: { width: 1200, height: 1200 } }), errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('response', (r) => { if (r.status() > 399) errors.push(r.url()); });
  await page.goto(at); await page.click('#helpBtn'); assert.match(await page.getAttribute('.brandlink', 'href'), /^https:.*\/brand\/$/); assert.equal(await page.textContent('.brandlink'), 'La marque'); errors.length = 0; await page.evaluate(() => sessionStorage.clear());
  await page.goto(at + 'brand/'); assert.equal(await page.inputValue('#ksPace'), '170'); assert.equal(await page.locator('#splash').count(), 0); assert.equal(await page.evaluate(() => sessionStorage.getItem('splash')), null);
  const three = () => page.evaluate(() => document.querySelector('#ksTitle g').innerHTML), was = await three(); await page.waitForFunction((x) => document.querySelector('#ksTitle g').innerHTML !== x, was);
  await page.fill('#ksPace', '0'); await page.waitForFunction(() => document.querySelector('#ksPace').getAttribute('aria-valuetext') === '0 BPM');
  assert.deepEqual(await page.locator('.theme:first-child .slab:first-child .ten').allTextContents(), ['#FFC71F']);
  await page.click('[data-pal=plum]'); await page.click('[data-lang=en]'); assert.equal(await page.title(), 'Oompah: the brand'); assert.equal(await page.evaluate(() => localStorage.getItem('palette')), null); // only to look
  for (const href of await page.locator('a[download]').evaluateAll((l) => l.map((a) => a.href))) assert.equal((await page.request.get(href)).status(), 200, href);
  assert.deepEqual(errors, []); await page.click('#opening'); await page.locator('#splash').waitFor();
});

test('the website as an app: opens offline, and a newer version replaces it whole', opt, async (t) => {
  const site = path.join(temp(t), 'site'), at = await website(t, {}, site), b = await launch(); t.after(() => b.close());
  const errors = [], ctx = await b.newContext({ locale: 'en-GB' }), page = await newPage(ctx, errors);
  await page.goto(at); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(() => navigator.serviceWorker.controller);
  const m = await page.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]').href)).json());
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(site, i.src)), i.src);
  const touch = await page.getAttribute('link[rel=apple-touch-icon]', 'href'); assert.match(touch, /icon-180\.[0-9a-f]{8}\.png$/); assert.ok(fs.readFileSync(path.join(site, touch)).equals(fs.readFileSync(path.join(ROOT, 'app/icons/icon-180.png')))); // a new icon has a new address
  await ctx.setOffline(true); await page.reload(); await page.locator('#hMain').click(); await ready(page, DEMO); // the demo too
  await page.reload(); await ready(page, DEMO); await page.goto(at + 'privacy.html'); assert.equal(await page.textContent('h1'), 'Privacy'); await ctx.setOffline(false);

  // a new version of the website: this page is not touched yet, so it starts again by itself, on the new files
  const sw = path.join(site, 'sw.js'), css = path.join(site, 'styles.css'), names = () => page.evaluate(() => caches.keys()), was = await names();
  const rebuild = () => { execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-site.js'), site], { env: { ...process.env, OOMPAH_SITE: 'https://new.example/' } }); };
  rebuild(); await page.goto('about:blank'); await page.goto(at + '#demo'); await page.waitForFunction(() => window.WHERE && WHERE.site === 'https://new.example/', null, { timeout: 15000 }); await ready(page, DEMO);
  assert.equal((await names()).length, 1); assert.notDeepEqual(await names(), was);

  // half published (a file that does not match the list): the version that works stays
  const kept = await names(); fs.appendFileSync(css, '/* other */'); fs.writeFileSync(sw, fs.readFileSync(sw, 'utf8').replace(/VERSION = '/, "VERSION = 'x"));
  await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const w = r.installing || await new Promise((ok) => { r.onupdatefound = () => ok(r.installing); r.update().catch(() => {}); }); if (w.state !== 'redundant') await new Promise((ok) => { w.onstatechange = () => w.state === 'redundant' && ok(); }); });
  assert.deepEqual(await names(), kept); await ctx.setOffline(true); await page.reload(); await ready(page, DEMO);
  assert.deepEqual(errors, []);
});

test('the browser closes or empties the storage under an open page: the menu works, the open song is kept', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  const errors = [], page = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await page.goto(at); await page.setInputFiles('#file', { name: 'My tune.mid', mimeType: 'audio/midi', buffer: fs.readFileSync(MID) }); await ready(page, 'My tune');
  const cut = (empty) => page.evaluate(async (all) => { // closes the player's own connection at its next use
    const real = IDBDatabase.prototype.transaction; let conn; IDBDatabase.prototype.transaction = function (...a) { conn = this; return real.apply(this, a); }; await LIBRARY.api('/api/project'); IDBDatabase.prototype.transaction = real; conn.close();
    if (all) { localStorage.clear(); await new Promise((ok, no) => { const r = indexedDB.deleteDatabase('oompah'); r.onsuccess = ok; r.onerror = r.onblocked = no; }); }
  }, empty);
  const works = async () => { await page.click('#songsBtn'); await page.locator('.songrow b', { hasText: 'My tune' }).waitFor({ timeout: 5000 }); assert.equal(await page.locator('.songrow').count(), 1); await page.keyboard.press('Escape'); };
  await cut(false); await works(); await cut(true); await works();
  await cut(true); await page.evaluate(() => { P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); }); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v2');
  await page.reload(); await ready(page, 'My tune'); assert.equal(await page.textContent('#verTxt'), 'v2');
  // a storage without its drawer (made by something else): mended at the next opening
  await page.goto('about:blank'); await page.goto(at + 'privacy.html'); await page.evaluate(async () => { await new Promise((ok) => { indexedDB.deleteDatabase('oompah').onsuccess = ok; }); await new Promise((ok) => { const r = indexedDB.open('oompah'); r.onsuccess = () => { r.result.close(); ok(); }; }); });
  await page.goto(at); await page.click('#hMain'); await ready(page, DEMO); assert.deepEqual(errors, []);
});

test('the play bar: Loop leaves first, then Click and Count-in together; the progress bar stays usable', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  for (const locale of ['en-GB', 'fr-FR']) {
    const page = await newPage(await b.newContext({ locale }), []); await page.goto(at + '#demo'); await ready(page, DEMO); let before = 3;
    for (const [width, n] of [[1280, 3], [900, 3], [700, 3], [560, 3], [530, 2], [440, 2], [430, 2], [390, 0], [320, 0]]) {
      await page.setViewportSize({ width, height: 800 });
      const { shown, bar, wide } = await page.evaluate(() => ({ shown: [...document.querySelectorAll('.quick button')].filter((x) => x.offsetWidth).map((x) => x.dataset.for), bar: document.querySelector('#seek').offsetWidth, wide: document.documentElement.scrollWidth > innerWidth }));
      assert.deepEqual(shown, ['metro', 'count', 'loop'].slice(0, n), `${locale} ${width}`); assert.ok(bar >= (n === 3 ? 155 : n ? 95 : 100), `${locale} ${width}: ${bar}px`); assert.equal(wide, false); assert.ok(n <= before); before = n;
    }
  }
});

test('info panel: the three step on every light; the slider slows them to a stop, then they go back to the song', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  const page = await newPage(await b.newContext({ locale: 'en-GB' }), []); await page.goto(at + '#demo'); await ready(page, DEMO);
  await page.evaluate(() => { window.LOG = []; const draw = SPLASH.troop; SPLASH.troop = (x) => { LOG.push([performance.now(), x.beat, lit ? lit.c : 0, x.still]); return draw(x); }; });
  await page.click('#play'); await page.click('#helpBtn'); await page.waitForTimeout(3200);
  const log = await page.evaluate(() => LOG), steps = [], lights = [];
  log.forEach(([ms, beat, c], i) => { if (!i) return; const [, was, c0] = log[i - 1]; if (Math.floor(beat) > Math.floor(was)) steps.push(ms); if (c && c !== c0) lights.push(ms); });
  assert.ok(lights.length >= 5, `${lights.length} lights`); for (const l of lights.slice(1)) assert.ok(Math.min(...steps.map((x) => Math.abs(x - l))) < 40, 'a step with each light');
  const top = () => page.evaluate(() => { const c = (q, k) => getComputedStyle(document.querySelector(q))[k]; return [c('#ksTitle', 'backgroundColor'), c('#ksTitle svg>path', 'fill'), c('.kspace circle', 'fill'), c('#ksTitle g circle', 'fill')].join(' '); });
  assert.equal(await top(), 'rgb(255, 199, 31) rgb(20, 20, 20) rgb(20, 20, 20) rgb(20, 20, 20)');
  await page.evaluate(() => PALETTE.set('forest')); assert.equal(await top(), 'rgb(221, 164, 31) rgb(23, 53, 43) rgb(23, 53, 43) rgb(23, 53, 43)', 'the panel follows the theme');
  const pace = page.locator('#ksPace'), still = () => page.evaluate(() => LOG.at(-1)[3]);
  assert.equal(await pace.inputValue(), '170'); await pace.focus(); await page.keyboard.press('Home'); await page.waitForTimeout(900); assert.equal(await still(), 1); assert.equal(await page.evaluate(() => playing), true, 'the song goes on');
  await page.waitForFunction(() => document.querySelector('#ksPace').value === '170' && LOG.at(-1)[3] === 0, null, { timeout: 8000 });
});

test('on the Home Screen of an iPhone: starts on the song of its link once, and links can be pasted', { ...opt, skip: opt.skip || (startStore ? false : noStore) }, async (t) => {
  const store = await startStore(); t.after(store.close); const at = await website(t, { OOMPAH_STORE: store.url }), b = await launch(); t.after(() => b.close());
  const errors = [], me = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await me.goto(at); await me.locator('#hMain').click(); await ready(me, DEMO);
  const link = await me.evaluate(async () => { const sh = await SHARE.fresh(); await SHARE.put(sh, await SHARE.pack({ name: 'From a friend v3.mid', bytes: P.song.bytes, project: { ...OOMPAH.project, title: 'From a friend' } })); return SHARE.link(sh); });
  const phone = async (standalone) => { const c = await b.newContext({ locale: 'en-GB', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await c.addInitScript((v) => { Object.defineProperty(navigator, 'standalone', { value: v }); }, standalone); return newPage(c, errors); };

  // in Safari: the steps are in the menu, the address keeps the link after changing song, and there is no manifest to replace it
  const safari = await phone(false); await safari.goto(link); await ready(safari, 'From a friend'); await safari.click('#songsBtn'); await safari.locator('[data-act=paste]').waitFor();
  await safari.click('[data-act=install]'); await safari.locator('#installing ol').waitFor(); await safari.click('#inOk');
  await safari.click('#songsBtn'); await safari.click('[data-act=demo]'); await ready(safari, DEMO); assert.equal(safari.url(), at + '#demo');
  await safari.click('#songsBtn'); await safari.locator('.songrow button[data-id^=o]').click(); await ready(safari, 'From a friend'); await safari.waitForFunction((x) => location.href === x, link);
  assert.equal(await safari.locator('link[rel=manifest]').count(), 0);

  // installed: opens on that song; later starts have the same address but open the home page, the song opened last on its main button
  const app = await phone(true); await app.goto(link); await ready(app, 'From a friend');
  await app.click('#songsBtn'); assert.equal(await app.locator('[data-act=install]').count(), 0); await app.click('[data-act=demo]'); await ready(app, DEMO);
  await app.goto('about:blank'); await app.goto(link); await app.waitForFunction((x) => document.querySelector('#hMain span').textContent === x, SONG);
  await app.locator('.h-row', { hasText: 'From a friend' }).click(); await ready(app, 'From a friend'); await app.reload(); await ready(app, 'From a friend'); // chosen there: it opens, though its address counted already

  // installed without a link: paste one, even inside a message
  const empty = await phone(true); await empty.goto(at); await empty.click('#hPaste');
  const boxes = () => empty.locator('.otp i').allTextContents().then((x) => x.join('')), note = (re) => empty.waitForFunction((r) => new RegExp(r).test(document.querySelector('#paNote').textContent), re);
  assert.equal(await empty.locator('#paOk').isDisabled(), true); await empty.fill('#paLink', link.slice(0, -5)); await note('10 letters'); assert.equal(await boxes(), '');
  // typed: nothing but letters, and it opens by itself at the tenth; a wrong letter is put right by tapping its box
  const code = link.slice(-12).replace(/-/g, ''), wrong = code[4] === 'a' ? 'b' : 'a'; await empty.click('#paLink', { position: { x: 5, y: 20 } });
  await empty.keyboard.type((code.slice(0, 3) + '-' + wrong.toUpperCase() + ' 7').slice(0, 4)); assert.equal(await boxes(), code.slice(0, 3)); await empty.keyboard.type(code[3] + wrong + code.slice(5)); await note('No song has this code'); assert.equal(await boxes(), code.slice(0, 4) + wrong + code.slice(5));
  await empty.locator('.otp i').nth(4).click({ force: true }); assert.equal(await empty.evaluate(() => [...document.querySelectorAll('.otp i')].findIndex((x) => x.classList.contains('on'))), 4);
  await empty.keyboard.type(code[4]); await ready(empty, 'From a friend');
  // or sent, inside a message
  await empty.click('#songsBtn'); await empty.click('[data-act=paste]'); await empty.fill('#paLink', `Our song: ${link}, see you Monday`); await empty.waitForURL(link); await ready(empty, 'From a friend');
  assert.deepEqual(errors, []);
});

test('the demo: one link for everyone, nothing stored; a version of your own gets its own link', { ...opt, skip: opt.skip || (startStore ? false : noStore) }, async (t) => {
  const store = await startStore(); t.after(store.close); const at = await website(t, { OOMPAH_STORE: store.url }), kept = () => store.db.prepare('SELECT count(*) n FROM songs').get().n;
  process.env.OOMPAH_STORE = store.url; process.env.OOMPAH_SITE = at; t.after(() => { delete process.env.OOMPAH_STORE; delete process.env.OOMPAH_SITE; });
  const { url, server, close } = await startServer({ dir: temp(t), port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const b = await launch(); t.after(() => b.close()); const errors = [];
  for (const where of [at, url]) { // on the website, and on a computer
    const page = await newPage(await b.newContext({ locale: 'en-GB' }), errors), link = async () => { await page.click('#shareBtn'); await page.locator('#shBody').waitFor(); return page.inputValue('#shLink'); };
    await page.goto(where);
    if (where === url) { await page.evaluate(() => { window.open = (u) => { window.went = u; }; }); await page.click('#hPaste'); assert.match(await page.textContent('#paText'), /on the website/); await page.keyboard.type('jktzoyykom'); assert.equal(await page.evaluate(() => window.went), at + '#jkt-zoyy-kom'); await page.waitForFunction(() => document.querySelector('#pasting').hidden); }
    await page.click('#hMain'); await ready(page, DEMO); store.db.exec('DELETE FROM songs');
    assert.equal(await link(), at + 'demo/'); assert.match(await page.textContent('#shText'), /never expires/); assert.equal(await page.locator('#shStop').isVisible(), false); assert.equal(kept(), 0); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#sharing').hidden);
    await page.evaluate(() => { P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); }); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v6');
    assert.match(await link(), /#\w{3}-\w{4}-\w{3}$/); assert.equal(kept(), 1);
  }
  const friend = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await friend.goto(at + 'demo/'); await ready(friend, DEMO); assert.equal(friend.url(), at + '#demo');
  assert.deepEqual(await friend.evaluate((u) => ['look: ' + u + ' !', u, u.slice(0, -1), 'demo', u + 'x'].map((x) => !!SHARE.find(x).demo), at + 'demo/'), [true, true, true, true, false]); // the link pasted, in a message too
  assert.equal(await friend.textContent('#verTxt'), 'v5');
  // its earlier versions come with it, each with a note, and share the same link
  const versions = async () => { await friend.click('#verBtn'); const v = await friend.locator('#verMenu b').allTextContents(); await friend.keyboard.press('Escape'); return v; };
  assert.deepEqual(await versions(), ['v5', 'v4', 'v3', 'v2', 'v1']); await friend.click('#verBtn'); assert.equal(await friend.locator('#verMenu button span').count(), 5); assert.equal(await friend.locator('#verMenu time').count(), 0);
  await friend.locator('#verMenu button', { hasText: 'v2' }).first().click(); await friend.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v2');
  await friend.click('#shareBtn'); await friend.locator('#shBody').waitFor(); assert.equal(await friend.inputValue('#shLink'), at + 'demo/'); assert.equal(kept(), 1);
  // loaded when the demo had one version, v29: untouched, it gets these versions; with a version of one's own, it stays
  const before = async (own) => {
    await friend.evaluate(async (mine) => { const d = await new Promise((ok) => { const r = indexedDB.open('oompah'); r.onsuccess = () => ok(r.result); }), o = d.transaction('songs', 'readwrite').objectStore('songs'), g = o.get('demo');
      await new Promise((ok) => { g.onsuccess = () => { const s = g.result, v = { ...s.versions.at(-1), file: 'Symphonie en Jean majeur v29.mid' }; s.versions = mine ? [v, { ...v, file: 'Symphonie en Jean majeur v30.mid' }] : [v]; delete s.project.demo; delete s.project.changelog; s.project.title = 'Symphonie en Jean majeur'; o.put(s).onsuccess = ok; }; }); d.close(); }, own);
    await friend.goto('about:blank'); await friend.goto(at + '#demo'); await ready(friend, DEMO); return versions();
  };
  assert.deepEqual(await before(false), ['v5', 'v4', 'v3', 'v2', 'v1']); assert.deepEqual(await before(true), ['v30', 'v29']); assert.deepEqual(errors, []);
});

test('deleting on the website: undo, then gone for good with its link', { ...opt, skip: opt.skip || (startStore ? false : noStore) }, async (t) => {
  const store = await startStore(); t.after(store.close); const at = await website(t, { OOMPAH_STORE: store.url }), kept = () => store.db.prepare('SELECT count(*) n FROM songs').get().n;
  const b = await launch(); t.after(() => b.close()); const errors = [], page = await newPage(await b.newContext({ locale: 'en-GB', viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true }), errors);
  await page.goto(at); await page.click('#hMain'); await ready(page, DEMO); await page.evaluate(() => { P.song.tracks[0].notes[0].p += 1; return OOMPAH.saveVersion(); }); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v6'); await page.click('#shareBtn'); await page.locator('#shBody').waitFor(); await page.keyboard.press('Escape'); assert.equal(kept(), 1);
  const drop = async () => { await page.click('#songsBtn'); await page.locator('.songrow .x').click(); await page.locator('#hImport').waitFor(); await page.waitForFunction(() => /share link will stop/.test(document.querySelector('#toastMsg').textContent)); };
  await drop(); await page.click('#toastBtn'); await ready(page, DEMO); await page.evaluate(() => { const n = Date.now; Date.now = () => n() + 20000; return LIBRARY.sweep(); }); assert.equal(kept(), 1);
  await page.reload(); await ready(page, DEMO); await drop(); await page.evaluate(() => LIBRARY.sweep()); assert.equal(kept(), 1); // still possible to undo
  const later = () => page.evaluate(async () => { const n = Date.now; Date.now = () => n() + 20000; await LIBRARY.sweep(); Date.now = n; return (await LIBRARY.api('/api/songs/restore', { method: 'POST', body: '{"id":"demo"}' })).status; });
  await page.route(store.url + '/**', (r) => r.abort()); assert.equal(await later(), 200); assert.equal(kept(), 1); await page.unroute(store.url + '/**'); await page.reload(); await page.click('.h-row'); await ready(page, DEMO); // offline: nothing is lost, the link can still be stopped
  await drop(); assert.equal(await later(), 404); assert.equal(kept(), 0); assert.deepEqual(errors, []);
});

test('voice names: saved with the song, shared, and the agent still gets the names in the file', { ...opt, skip: opt.skip || (startStore ? false : noStore) }, async (t) => {
  const store = await startStore(); t.after(store.close); const at = await website(t, { OOMPAH_STORE: store.url });
  process.env.OOMPAH_STORE = store.url; process.env.OOMPAH_SITE = at; t.after(() => { delete process.env.OOMPAH_STORE; delete process.env.OOMPAH_SITE; });
  const dir = path.join(temp(t), 'song'); fs.cpSync(EXAMPLE, dir, { recursive: true }); const { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const b = await launch(); t.after(() => b.close()); const errors = [], page = await newPage(await b.newContext({ locale: 'en-GB', viewport: { width: 1300, height: 900 } }), errors); await page.goto(url); await ready(page, SONG);
  const field = (p, i) => p.locator('.tname').nth(i), project = () => JSON.parse(fs.readFileSync(path.join(dir, 'project.json'))), name = async (p, i, v, key = 'Enter') => { await field(p, i).fill(v); await field(p, i).press(key); };
  const src = await field(page, 1).inputValue(), saved = async (f) => { for (let i = 0; i < 50 && !f(); i++) await new Promise((ok) => setTimeout(ok, 50)); assert.ok(f(), JSON.stringify(project().voiceNames)); };
  await name(page, 1, 'Nope', 'Escape'); assert.equal(await field(page, 1).inputValue(), src);
  await name(page, 1, ' Alto  <b> ', 'Tab'); await saved(() => project().voiceNames?.[src] === 'Alto <b>'); assert.equal(await field(page, 1).inputValue(), 'Alto <b>');
  await name(page, 1, 'Alto'); await saved(() => project().voiceNames?.[src] === 'Alto'); await page.reload(); await ready(page, SONG); assert.equal(await field(page, 1).inputValue(), 'Alto');

  // while a name is being saved (slowly here), what is typed next stays, and two voices named in a row both keep their name
  await page.route('**/api/voices', async (r) => { await new Promise((ok) => setTimeout(ok, 300)); await r.continue(); });
  let answered = page.waitForResponse('**/api/voices'); await name(page, 1, 'Al'); await field(page, 1).fill('Alto 2'); await answered; await page.waitForTimeout(100); assert.equal(await field(page, 1).inputValue(), 'Alto 2');
  await field(page, 1).press('Enter'); await name(page, 0, 'Lead'); await saved(() => { const n = Object.values(project().voiceNames || {}); return n.includes('Lead') && n.includes('Alto 2'); });
  await name(page, 0, ''); await name(page, 1, 'Alto'); await saved(() => Object.values(project().voiceNames).join() === 'Alto'); await page.unroute('**/api/voices');

  // an edit in a renamed voice: the file's name in what the agent gets, which `apply` understands
  await page.evaluate(() => { P.song.tracks[1].notes[0].p += 1; return OOMPAH.changed(); });
  await saved(() => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'feedback.json'))).ops.length; } catch { return false; } });
  const fb = JSON.parse(fs.readFileSync(path.join(dir, 'feedback.json'))); assert.equal(fb.ops[0].voice, src); assert.ok(fb.edits[0].text.startsWith(src + ':'));
  const cli = (...a) => execFileSync(process.execPath, [path.join(ROOT, 'bin', 'oompah.js'), ...a], { encoding: 'utf8' });
  assert.ok(cli('feedback', dir).includes(`"Alto" is ${src}`)); assert.ok(cli('info', dir).includes('the singer calls it "Alto"'));
  // the next version keeps the name; so does a friend's phone, unless the friend has their own
  await page.evaluate(() => OOMPAH.saveVersion()); await page.waitForFunction(() => document.querySelector('#verTxt').textContent === 'v6'); assert.equal(await field(page, 1).inputValue(), 'Alto');
  await page.click('#shareBtn'); await page.locator('#shBody').waitFor(); const link = await page.inputValue('#shLink'); await page.waitForFunction(() => /can hear v6/.test(document.querySelector('#shText').textContent)); await page.keyboard.press('Escape');
  const friend = await newPage(await b.newContext({ locale: 'en-GB', viewport: { width: 1300, height: 900 } }), errors); await friend.goto(link); await ready(friend, SONG); assert.equal(await field(friend, 1).inputValue(), 'Alto');
  await name(friend, 0, 'Me'); await friend.waitForFunction(() => OOMPAH.project.voiceNames && Object.values(OOMPAH.project.voiceNames).includes('Me'));
  await name(page, 1, 'Mezzo'); await saved(() => project().voiceNames[src] === 'Mezzo'); await page.click('#shareBtn'); await page.click('#shUpdate'); await page.waitForFunction(() => /now opens/.test(document.querySelector('#shNote').textContent)); await page.keyboard.press('Escape');
  await friend.reload(); await ready(friend, SONG); assert.deepEqual([await field(friend, 0).inputValue(), await field(friend, 1).inputValue()], ['Me', 'Mezzo']);
  // empty: back to the name in the file
  await name(page, 1, ''); await saved(() => !project().voiceNames); assert.equal(await field(page, 1).inputValue(), src);
  assert.deepEqual(errors, []);
});

test('the language: the browser’s own at first, then the one chosen in the settings', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  const FR = 'Importer un fichier MIDI', EN = 'Import MIDI file';
  await Promise.all([['fr-FR', FR, 'en', EN], ['fr-CA', FR, 'en', EN], ['en-GB', EN, 'fr', FR], ['de-DE', EN, 'fr', FR]].map(async ([locale, first, pick, then]) => {
    const errors = [], page = await newPage(await b.newContext({ locale }), errors), main = page.locator('#hMain'), lang = () => page.evaluate(() => document.documentElement.lang);
    await page.goto(at); await main.waitFor(); assert.equal(await main.textContent(), SONG); assert.equal(await page.textContent('#hImport'), first, locale); assert.equal(await lang(), first === FR ? 'fr' : 'en');
    await main.click(); await ready(page, DEMO); await page.evaluate((l) => document.querySelector(`[data-lang=${l}]`).click(), pick); assert.equal(await lang(), pick);
    await page.reload(); await page.waitForFunction(() => window.P && P.song); assert.equal(await lang(), pick);
    const again = await newPage(page.context(), errors); await again.goto(at); await again.waitForFunction(() => window.P && P.song); assert.equal(await again.evaluate(() => document.documentElement.lang), pick);
    assert.equal(await again.evaluate(() => document.querySelector('#hImport').textContent), then); assert.deepEqual(errors, []);
  }));
});

test('settings on the home page: the same button and panel, without what needs a song', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  await Promise.all([[1200, true], [1200, false], [390, false]].map(async ([width, pinned]) => {
    const errors = [], ctx = await b.newContext({ locale: 'en-GB', viewport: { width, height: 800 } }), page = await newPage(ctx, errors); if (pinned) await ctx.addInitScript(() => localStorage.setItem('spin', '1'));
    const rows = () => page.evaluate(() => [...document.querySelectorAll('#morePanel .srow')].filter((x) => x.offsetHeight).map((x) => x.querySelector('.slbl').textContent)), shut = () => page.waitForFunction(() => document.querySelector('#morePanel').hidden);
    await page.goto(at); await page.locator('#hTools #helpBtn + #moreBtn').click(); await page.waitForFunction(() => document.querySelector('#morePanel').classList.contains('in')); assert.deepEqual(await rows(), ['Theme']);
    await page.click('[data-pal=forest]'); assert.equal(await page.evaluate(() => document.documentElement.dataset.palette), 'forest'); await page.keyboard.press('Escape'); await shut();
    await page.click('#hTools [data-lang=fr]'); assert.equal(await page.textContent('#hImport'), 'Importer un fichier MIDI'); assert.equal(await page.getAttribute('#hTools [data-lang=fr]', 'aria-pressed'), 'true'); // the language is in the corner, not in the panel
    await page.click('#moreBtn'); await page.mouse.click(20, 300); await shut();
    assert.deepEqual(await page.locator('.homepage .credit a:visible').evaluateAll((l) => l.map((x) => x.href)), ['https://jorisdemange.fr/', 'https://github.com/jorisdemange/oompah']); // who made it: home page only
    await page.click('#hMain'); await ready(page, DEMO); assert.equal(await page.locator('.dock #moreBtn').count(), 1); assert.equal(await page.locator('.homepage .credit').isVisible(), false); await page.click('#helpBtn'); await page.locator('.ksbody .credit').scrollIntoViewIfNeeded(); assert.equal(await page.locator('.ksbody .credit a:visible').count(), 3); await page.keyboard.press('Escape'); await page.waitForFunction(() => document.querySelector('#scrim').hidden); assert.equal(await page.locator('#moreBtn').count(), 1); assert.equal(await page.evaluate(() => document.body.classList.contains('sdocked')), pinned);
    if (!pinned) await page.click('.dock #moreBtn'); assert.ok((await rows()).length >= 9); assert.equal(await page.evaluate(() => document.documentElement.dataset.palette + document.documentElement.lang), 'forestfr'); assert.deepEqual(errors, []);
  }));
});

test('the home page: every song has its address, Back goes home, and the list says what matters', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close()); const errors = [], ctx = await b.newContext({ locale: 'en-GB' }), page = await newPage(ctx, errors);
  const none = () => page.locator('#hList section > p').allTextContents(), home = (main) => page.waitForFunction((x) => document.body.classList.contains('empty') && document.querySelector('#hMain span').textContent === x, main), rows = () => page.locator('.h-row b').allTextContents(), heads = () => page.locator('#hList h2').allTextContents();
  await page.goto(at); await home(SONG); assert.equal(await page.locator('.h-row').count(), 0); assert.deepEqual(await heads(), []);
  // one kind of song shows both headings; the empty one says how to fill it. Same groups in the Songs menu
  await page.click('#hMain'); await ready(page, DEMO); const groups = () => page.evaluate(() => [...document.querySelectorAll('.songlist [role=group]')].map((g) => [g.querySelector('h3').textContent, g.querySelectorAll('.songrow').length]));
  const menu = async () => { await page.click('#songsBtn'); await page.locator('.songrow').first().waitFor(); }; await menu(); assert.deepEqual(await groups(), [['Shared with you', 1]]); await page.click('[data-act=back]'); await home(SONG); assert.deepEqual(await heads(), ['Your songs', 'Shared with you']); assert.match((await none()).join('|'), /^Import a MIDI file.*\|When someone/);
  await page.setInputFiles('#file', { name: 'Évening song.mid', mimeType: 'audio/midi', buffer: fs.readFileSync(MID) }); await ready(page, 'Évening song'); assert.equal(page.url(), at + '#my/evening-song');
  await menu(); assert.deepEqual(await groups(), [['Your songs', 1], ['Shared with you', 1]]); await page.keyboard.press('Escape');
  await page.goBack(); await home('Évening song'); assert.equal(page.url(), at); assert.deepEqual(await heads(), ['Your songs', 'Shared with you']); assert.deepEqual(await rows(), ['Évening song', SONG]); assert.equal((await none()).length, 1);
  assert.match(await page.locator('.h-row').first().textContent(), /V1.*6 voices.*2:49.*Today/); assert.match(await page.locator('.h-row').last().textContent(), /V5.*Demo.*6 voices.*2:49/);
  await page.goForward(); await ready(page, 'Évening song'); await page.reload(); await ready(page, 'Évening song');
  // renamed: the address follows; a comment typed just before leaving is kept
  await page.evaluate(() => { P.marks.push({ text: 'bar 1', com: 'softer' }); P.saveMarks(); return OOMPAH.rename('Night song'); }); assert.equal(page.url(), at + '#my/night-song');
  await page.click('#songsBtn'); await page.click('[data-act=back]'); await home('Night song'); await page.locator('.h-row', { hasText: 'Demo' }).click(); await ready(page, DEMO); assert.equal(page.url(), at + '#demo');
  await page.click('#songsBtn'); await page.click('[data-act=back]'); await home(SONG); await page.click('.h-row >> text=Night song'); await ready(page, 'Night song'); assert.equal(await page.evaluate(() => P.marks.length), 1);
  // a bookmark opens the song; an address of another device says so
  const other = await newPage(ctx, errors); await other.goto(at + '#my/night-song'); await ready(other, 'Night song'); await other.goto('about:blank'); await other.goto(at + '#my/nothing-here'); await other.waitForFunction(() => /not on this device/.test(document.querySelector('#toastMsg').textContent)); assert.equal(other.url(), at);
  // deleted from its menu: home, and it can come back
  await page.click('#songsBtn'); await page.locator('.songrow .x').first().click(); await home(SONG); await page.click('#toastBtn'); await ready(page, 'Night song'); assert.deepEqual(errors, []);
});

test('the home page on a computer: the command opens its song, home lists them all, and an open home page stays', opt, async (t) => {
  const dir = path.join(temp(t), 'Round'); fs.mkdirSync(dir); fs.copyFileSync(MID, path.join(dir, 'Round v1.mid'));
  const { url, server, close } = await startServer({ dir, port: 0, quiet: true }); t.after(() => { close(); server.closeAllConnections(); });
  const b = await launch(); t.after(() => b.close()); const errors = [], ctx = await b.newContext({ locale: 'en-GB' }), page = await newPage(ctx, errors);
  await page.goto(url); await page.waitForFunction(() => window.OOMPAH && OOMPAH.linked); assert.match(page.url(), /#my\/round$/);
  await page.click('#songsBtn'); await page.click('[data-act=back]'); await page.locator('.h-row', { hasText: 'Round' }).waitFor(); assert.match(page.url(), /#home$/); await page.reload(); await page.locator('.h-row', { hasText: 'Round' }).waitFor();
  assert.match(await page.locator('.h-row', { hasText: 'Round' }).textContent(), /V1.*Today/);
  fs.copyFileSync(MID, path.join(dir, 'Round v2.mid')); await page.locator('.h-row', { hasText: 'V2' }).waitFor(); // an agent saves a version: the list says so, home stays
  const second = await newPage(ctx, errors); await second.goto(url); await second.waitForFunction(() => window.OOMPAH && OOMPAH.linked); await second.click('#songsBtn'); await second.click('[data-act=demo]'); await ready(second, DEMO);
  await page.waitForFunction((x) => document.querySelector('#hMain span').textContent === x, SONG); await page.locator('.h-row', { hasText: 'Round' }).click(); await page.waitForFunction(() => !document.body.classList.contains('empty') && document.querySelector('#verTxt').textContent === 'v2');
  await second.waitForFunction(() => /#my\/round$/.test(location.href) && window.OOMPAH && OOMPAH.linked); assert.deepEqual(errors, []); // pages showing a song follow, as before
});

test('the home page: a song shared with you says when it changed, until you open it', { ...opt, skip: opt.skip || (startStore ? false : noStore) }, async (t) => {
  const store = await startStore(); t.after(store.close); const at = await website(t, { OOMPAH_STORE: store.url }), b = await launch(); t.after(() => b.close()); const errors = [];
  const me = await newPage(await b.newContext({ locale: 'en-GB' }), errors); await me.goto(at + '#demo'); await ready(me, DEMO);
  const send = (v) => me.evaluate(async (n) => { window.sh = window.sh || await SHARE.fresh(); await SHARE.put(window.sh, await SHARE.pack({ name: `Carol v${n}.mid`, bytes: P.song.bytes, project: { title: 'Carol' } })); return SHARE.link(window.sh); }, v);
  const link = await send(3), you = await newPage(await b.newContext({ locale: 'en-GB' }), errors), carol = you.locator('.h-row', { hasText: 'Carol' }), later = () => you.addInitScript(() => { const n = Date.now; Date.now = () => n() + 120000; });
  await you.goto(link); await ready(you, 'Carol'); await you.click('#songsBtn'); await you.click('[data-act=back]'); await carol.waitFor(); assert.match(await carol.textContent(), /V3/); assert.doesNotMatch(await carol.textContent(), /New/); assert.equal(await you.locator('#hList h2').count(), 2);
  await send(4); await later(); await you.reload(); await you.locator('.h-tag.new').waitFor(); assert.match(await carol.textContent(), /New V4/); await you.reload(); await you.locator('.h-tag.new').waitFor(); // still new: looking is not opening
  await carol.click(); await ready(you, 'Carol'); assert.equal(await you.textContent('#verTxt'), 'v4'); await you.waitForFunction(() => /v4/.test(document.querySelector('#toastMsg').textContent)); assert.equal(you.url(), link);
  await you.click('#songsBtn'); await you.click('[data-act=back]'); await carol.waitFor(); assert.equal(await you.locator('.h-tag.new').count(), 0);
  store.db.exec('DELETE FROM songs'); await you.reload(); await carol.click(); await ready(you, 'Carol'); assert.deepEqual(errors, []); // no longer shared: it stays
});

test('sound: on a phone, dragging the notes is heard without pressing Play first', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  // Chrome is kinder than an iPhone: here, as there, sound starts asleep and wakes only if asked during a finished touch; `strict`: a tap, not the end of a drag
  await Promise.all([false, true].map(async (strict) => {
    const errors = [], page = await newPage(await b.newContext({ locale: 'en-GB', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), errors);
    await page.addInitScript((tapOnly) => {
      window.NOTES = 0; let allowed = false, moved = false; addEventListener('touchstart', () => { moved = false; }, true); addEventListener('touchmove', () => { moved = true; }, true);
      for (const k of ['touchend', 'pointerup', 'click']) addEventListener(k, () => { if (tapOnly && moved) return; allowed = true; setTimeout(() => { allowed = false; }); }, true);
      const Real = window.AudioContext, resume = Real.prototype.resume; let awake = false;
      window.AudioContext = class extends Real { get state() { return awake ? 'running' : 'suspended'; } resume() { if (allowed && !awake) { awake = true; this.dispatchEvent(new Event('statechange')); } return awake ? resume.call(this) : new Promise(() => {}); } };
      const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { if (awake) window.NOTES++; return s.apply(this, a); };
    }, strict);
    await page.goto(at + '#demo'); await ready(page, DEMO); const cdp = await page.context().newCDPSession(page), touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: 450 }] });
    const drag = async () => { await touch('touchStart', 330); for (let x = 320; x > 60; x -= 20) { await touch('touchMove', x); await page.waitForTimeout(16); } await page.waitForTimeout(150); await touch('touchEnd'); }, asked = () => page.evaluate(() => !document.querySelector('#toast').hidden && /Tap the screen/.test(document.querySelector('#toastMsg').textContent));
    await drag(); await page.waitForTimeout(500); assert.equal(await asked(), strict);
    if (strict) { await page.touchscreen.tap(200, 450); await page.waitForFunction(() => document.querySelector('#toast').hidden); }
    await page.waitForFunction(() => ctx.state === 'running'); await page.evaluate(() => { window.NOTES = 0; }); await drag();
    assert.ok(await page.evaluate(() => NOTES) > 3); assert.equal(await page.evaluate(() => P.playing), false); assert.deepEqual(errors, []);
  }));
});

test('a phone’s keyboard: a window moves above it while it is open, back after, and no field makes the page zoom', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close());
  await Promise.all([[390, 844, 500], [375, 667, 363], [844, 390, 180]].map(async ([width, height, left]) => { // left: what the keyboard leaves
    const errors = [], page = await newPage(await b.newContext({ locale: 'fr-FR', viewport: { width, height }, hasTouch: true, isMobile: true }), errors);
    await page.addInitScript(() => { const v = new EventTarget(); Object.assign(v, { scale: 1, offsetTop: 0, height: innerHeight }); Object.defineProperty(window, 'visualViewport', { value: v }); window.keyboard = (h, top = 0) => { v.height = h; v.offsetTop = top; v.dispatchEvent(new Event('resize')); }; });
    await page.goto(at); await page.click('#hPaste'); await page.locator('#paOk').waitFor(); const at0 = async () => { await page.waitForTimeout(400); const r = await page.locator('#pasting').boundingBox(); return { top: r.y, bottom: r.y + r.height, mid: r.y + r.height / 2 }; };
    const near = (a, x) => assert.ok(Math.abs(a - x) < 2, `${a} ${x}`); near((await at0()).mid, height / 2);
    await page.evaluate((h) => keyboard(h), left); let r = await at0(); assert.ok(r.top >= 0 && r.bottom <= left, JSON.stringify(r)); near(r.mid, left / 2);
    await page.evaluate((h) => keyboard(h, 60), left); r = await at0(); near(r.mid, 60 + left / 2); // the phone pushed the page up as well
    await page.evaluate(() => keyboard(innerHeight, 24)); near((await at0()).mid, height / 2);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('input:not([type=range],[type=file],[type=checkbox],[readonly]),textarea:not([readonly]),select')].filter((x) => parseFloat(getComputedStyle(x).fontSize) < 16).map((x) => x.id || x.className || x.tagName)), []);
    assert.deepEqual(errors, []);
  }));
});

test('the strips behind the clock and the browser’s bar: yellow only while the opening touches that edge', opt, async (t) => {
  const at = await website(t), b = await launch(); t.after(() => b.close()); const errors = [], page = await (await b.newContext({ viewport: { width: 390, height: 740 }, colorScheme: 'dark', hasTouch: true, isMobile: true })).newPage(); page.on('pageerror', (e) => errors.push(e.message));
  // a phone browser takes the colour of what is fixed at each edge: noted at every picture of the animation
  await page.addInitScript(() => { window.SEEN = []; const look = () => { const el = document.querySelector('#splash'); if (el && el.children.length === 3) { const c = [...el.children].slice(1).map((x) => x.style.backgroundColor).join(' '); if (SEEN.at(-1) !== c) SEEN.push(c); } requestAnimationFrame(look); }; look(); });
  const YEL = 'rgb(255, 199, 31)', DARK = 'rgb(20, 20, 20)', seen = () => page.evaluate(() => SEEN), gone = () => page.waitForFunction(() => window.SEEN.length && !document.querySelector('#splash'), null, { timeout: 12000 });
  const clean = () => page.evaluate(() => [document.documentElement.style.backgroundColor, getComputedStyle(document.body).backgroundColor, [...document.querySelectorAll('body *')].filter((x) => { const s = getComputedStyle(x), r = x.getBoundingClientRect(); return s.position === 'fixed' && r.width >= innerWidth && r.bottom >= innerHeight && r.top < innerHeight && s.visibility === 'visible'; }).map((x) => x.id || x.className)]);
  await page.goto(at); await gone(); assert.deepEqual(await seen(), [`${YEL} ${YEL}`, `${YEL} ${DARK}`]); assert.deepEqual(await clean(), ['', DARK, []]); // the home page, first time
  await page.evaluate(() => { SEEN.length = 0; SPLASH.away(() => { window.LEFT = [...SEEN]; }); }); await page.waitForFunction(() => window.SEEN.length === 2, null, { timeout: 5000 }); assert.deepEqual(await seen(), [`${DARK} ${YEL}`, `${YEL} ${YEL}`]); // leaving: from the bottom up
  await page.goto('about:blank'); await page.goto(at + '#demo'); await gone(); await ready(page, DEMO); assert.deepEqual(await clean(), ['', DARK, []]); assert.deepEqual(errors, []);
});

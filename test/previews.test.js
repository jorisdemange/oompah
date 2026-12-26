// Link previews: the tags on the website's two pages, their pictures, and that none of it is downloaded for offline use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('link previews: whole addresses, pictures that fit WhatsApp, nothing offline', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'oompah-previews-')), site = path.join(dir, 'site'); t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const build = () => execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-site.js'), site], { env: { ...process.env, OOMPAH_SITE: 'https://sing.example/app/' } });
  build(); build(); // twice into the same folder: the tags are not doubled
  const read = (f) => fs.readFileSync(path.join(site, f), 'utf8'), images = new Set();
  for (const [f, at] of [['index.html', ''], ['demo/index.html', 'demo/']]) {
    const html = read(f), tag = (n) => { const m = [...html.matchAll(new RegExp(`<meta (?:property|name)="${n}" content="([^"]*)">`, 'g'))]; assert.equal(m.length, 1, `${f}: ${n}`); return m[0][1]; };
    assert.equal(tag('og:url'), 'https://sing.example/app/' + at);
    for (const n of ['og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:image:alt']) assert.ok(tag(n).length > 5, n);
    const image = tag('og:image'); assert.equal(tag('twitter:image'), image); assert.ok(image.startsWith('https://sing.example/app/share/')); images.add(image);
    const png = fs.readFileSync(path.join(site, image.slice('https://sing.example/app/'.length)));
    assert.ok(png.length < 300_000, 'WhatsApp shows no picture above about 300 KB'); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  }
  assert.equal(images.size, 2); assert.match(read('demo/index.html'), /location\.replace\('\.\.\/#demo'\)/);
  const list = JSON.parse(read('sw.js').match(/FILES = (\{[\s\S]*?\});/)[1]); assert.ok(list['./'] && list['demo/']); assert.deepEqual(Object.keys(list).filter((k) => /^share\/|index\.html$/.test(k)), []);
});

// What WhatsApp, Facebook, iMessage, Slack... show when a link to the website is shared. They read the tags of the page and never see
// what comes after #, so every link to the player has the same preview; a song with its own needs its own page, which sends people on.
// In French, because most people who get these links are. The addresses must be whole ones.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { whereJs } from '../../server/server.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = whereJs().match(/site: ['"]([^'"]+)/)[1].replace(/\/*$/, '/');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const GENERAL = {
  at: '', image: 'share/general.png', title: 'Oompah : écoutez un morceau voix par voix, puis chantez la vôtre',
  text: 'Écoutez votre voix seule ou avec les autres, ralentissez les passages difficiles et répétez-les en boucle. Gratuit, sans compte.',
  alt: 'Trois personnages courent en chantant sur le mot Oompah ; dessous, les notes de chaque voix, chacune de sa couleur',
};
const DEMO = {
  at: 'demo/', image: 'share/demo.png', title: 'Symphonie en Jean majeur',
  text: 'La Valse n° 2 de Chostakovitch, a cappella, à six voix. Écoutez-les ensemble ou une par une dans Oompah.',
  alt: 'Trois personnages courent en chantant sur le titre Symphonie en Jean majeur ; dessous, les notes de ses six voix, chacune de sa couleur',
};
const BRAND = { ...GENERAL, at: 'brand/', title: 'Oompah : la marque', text: 'Le logo, les trois personnages, les couleurs et les caractères d’Oompah.' };

const tags = (p) => [
  ['property', 'og:type', 'website'], ['property', 'og:site_name', 'Oompah'], ['property', 'og:locale', 'fr_FR'], ['property', 'og:url', site + p.at],
  ['property', 'og:title', p.title], ['property', 'og:description', p.text], ['property', 'og:image', site + p.image], ['property', 'og:image:type', 'image/png'],
  ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'], ['property', 'og:image:alt', p.alt],
  ['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:title', p.title], ['name', 'twitter:description', p.text],
  ['name', 'twitter:image', site + p.image], ['name', 'twitter:image:alt', p.alt],
].map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}">`).join('\n');

// some apps that make previews run the page's code: they must stay here, or they would show the general preview
const page = (p, to) => `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.text)}">
<link rel="canonical" href="${site + p.at}">
${tags(p)}
<script>if(!/bot|facebookexternalhit|preview|whatsapp/i.test(navigator.userAgent))location.replace('${to}')</script>
<style>html{background:#FFC71F}a{color:#141414;font:20px system-ui,sans-serif;position:absolute;inset:45% 0 auto;text-align:center}</style>
</head><body><noscript><a href="${to}">${esc(p.title)}</a></noscript></body></html>
`;

/* writes them into the website; returns the files only previews need */
export function previews(out) {
  for (const p of [GENERAL, BRAND]) {
    const index = path.join(out, p.at, 'index.html'), html = fs.readFileSync(index, 'utf8'), end = '</head>';
    if (!html.includes(end)) throw new Error(`${p.at}index.html has no </head> for the preview tags`);
    fs.writeFileSync(index, html.replace(end, () => `${tags(p)}\n${end}`));
  }
  for (const p of [GENERAL, DEMO]) { fs.mkdirSync(path.join(out, 'share'), { recursive: true }); fs.copyFileSync(path.join(here, path.basename(p.image)), path.join(out, p.image)); }
  fs.writeFileSync(path.join(out, 'demo', 'index.html'), page(DEMO, '../#demo'));
  return new Set([GENERAL.image, DEMO.image]); // demo/ itself is a link people open, offline too
}

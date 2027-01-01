// Renders public/og.png (1200×630), the link-preview image named by og:image and twitter:image in
// src/layouts/Base.astro: the site's look, a .txtab file whose system lines describe the rows under them.
// Run by hand when the tagline or the look changes, and commit the PNG:
//   node scripts/og-image.mjs          (needs sharp, which Astro installs)
//   node scripts/og-image.mjs --svg    (prints the SVG instead)
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const C = {
  bg: '#0b0e10', surface: '#0f1316', sel: '#16262b',
  text: '#d7dbd6', bright: '#f1f3ef', muted: '#8a958f',
  amber: '#e8a33d', cyan: '#6cc4d6', violet: '#b9a3e3', rose: '#ec8a9c', hit: '#ffe2b0',
};
const mono = "JetBrains Mono, Cascadia Code, Consolas, DejaVu Sans Mono, Menlo, monospace";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// A whole, valid file: the selected line (a note) and the cell it describes are lit, as on the home page.
const lines = [
  '# texttables=1',
  '# table name=orders primary-key=id',
  '# column name=id type=long',
  '# column name=status type=string',
  '# column name=amount type=decimal unit=USD',
  '# note key=1003 col=status Refund pending',
  'id;status;amount',
  '1001;paid;500.00',
  '1003;refunded;250.00',
];
const selected = 5;
const lit = { line: 8, text: 'refunded' };

const SIZE = 27.3;
const CW = 16; // the width of one character; textLength holds every font to it
const X = 96;
const STEP = 38;
const span = (fill, s) => `<tspan fill="${fill}">${esc(s)}</tspan>`;

function colour(l) {
  const m = /^# (\S+)(.*)$/.exec(l);
  if (!m) return l.split(/(;)/).map((t) => span(t === ';' ? C.muted : t === lit.text ? C.hit : C.text, t)).join('');
  const rest = m[2].split(/([a-z-]+=)/).map((t) => (/^[a-z-]+=$/.test(t) ? span(C.violet, t.slice(0, -1)) + span(C.muted, '=') : span(C.text, t)));
  return span(C.amber, '#') + ' ' + span(C.cyan, m[1]) + rest.join('');
}

function line(l, i) {
  const y = 277 + i * STEP;
  let under = '';
  if (i === selected) under = `<rect x="50" y="${y - 28}" width="1100" height="${STEP}" fill="${C.sel}"/><path d="M68 ${y - 17}l12 8-12 8z" fill="${C.cyan}"/>`;
  if (i === lit.line) under = `<rect x="${X + l.indexOf(lit.text) * CW - 2}" y="${y - 27}" width="${lit.text.length * CW + 4}" height="36" rx="4" fill="${C.amber}" fill-opacity="0.24"/>`;
  return `${under}<text x="${X}" y="${y}" xml:space="preserve" textLength="${l.length * CW}">${colour(l)}</text>`;
}

export function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="${mono}">
  <rect width="1200" height="630" fill="${C.bg}"/>
  <text x="48" y="92" font-size="56" font-weight="700" fill="${C.bright}">Plain text tables</text>
  <text x="48" y="162" font-size="56" font-weight="700" fill="${C.bright}" xml:space="preserve">that <tspan fill="${C.amber}">describe themselves</tspan>.</text>
  <text x="1152" y="90" font-size="30" font-weight="700" text-anchor="end" xml:space="preserve"><tspan fill="${C.amber}">#</tspan><tspan fill="${C.bright}"> txtab.dev</tspan></text>
  <rect x="48" y="222" width="1104" height="386" rx="12" fill="${C.surface}" stroke="${C.cyan}" stroke-opacity="0.5" stroke-width="2"/>
  <rect x="70" y="210" width="196" height="24" fill="${C.bg}"/>
  <text x="80" y="230" font-size="24" fill="${C.cyan}">orders.txtab</text>
  <g font-size="${SIZE}">
  ${lines.map(line).join('\n  ')}
  </g>
</svg>`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--svg')) {
    process.stdout.write(ogSvg());
  } else {
    const { default: sharp } = await import('sharp');
    const out = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'og.png');
    await sharp(Buffer.from(ogSvg())).png().toFile(out);
    console.log(`wrote ${out}`);
  }
}

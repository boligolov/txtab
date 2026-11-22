// Renders public/og.png (1200×630), the link-preview image named by og:image and twitter:image in
// src/layouts/Base.astro: the site's look, a .txtab file whose system lines describe the rows under them.
// Run by hand when the tagline or the look changes, and commit the PNG:
//   node scripts/og-image.mjs          (needs sharp, which Astro installs)
//   node scripts/og-image.mjs --svg    (prints the SVG instead)
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const C = {
  bg: '#0b0e10', bar: '#151a1d', surface: '#0f1316', border: '#2a3337', sel: '#16262b',
  text: '#d7dbd6', bright: '#f1f3ef', soft: '#b5bcb7', muted: '#8a958f',
  amber: '#e8a33d', cyan: '#6cc4d6', violet: '#b9a3e3', rose: '#ec8a9c', sand: '#e6d16a',
};
const mono = "JetBrains Mono, Cascadia Code, Consolas, DejaVu Sans Mono, Menlo, monospace";
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// [prefix, keyword, rest] for system lines, a plain string for data
const lines = [
  ['#', 'texttables=0.1', ' delim=comma'],
  ['#', 'table', ' name=orders rows=3 header=1'],
  ['#', 'column', ' name=amount type=decimal unit=USD'],
  ['#', 'agg-sum', ' ,,1050.50'],
  'id,status,amount',
  '1001,paid,500.00',
];

function line(l, i) {
  const y = 334 + i * 38;
  if (typeof l === 'string') return `<text x="92" y="${y}" fill="${C.soft}">${esc(l)}</text>`;
  const [p, kw, rest] = l;
  const hl = kw === 'agg-sum' ? `<rect x="61" y="${y - 27}" width="1078" height="36" fill="${C.sel}"/><text x="70" y="${y - 2}" font-size="14" fill="${C.cyan}">▶</text>` : '';
  return `${hl}<text x="92" y="${y}" xml:space="preserve"><tspan fill="${C.amber}">${p}</tspan> <tspan fill="${C.cyan}">${esc(kw)}</tspan><tspan fill="${C.soft}">${esc(rest)}</tspan></text>`;
}

export function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" font-family="${mono}">
  <rect width="1200" height="630" fill="${C.bg}"/>
  <rect width="1200" height="58" fill="${C.bar}"/>
  <rect y="58" width="1200" height="1" fill="#232b2e"/>
  <text x="48" y="38" font-size="24" font-weight="700" xml:space="preserve"><tspan fill="${C.amber}">#</tspan><tspan fill="${C.bright}"> txtab</tspan></text>
  <text x="200" y="37" font-size="19" fill="${C.muted}" xml:space="preserve">[<tspan fill="${C.sand}">0.1</tspan> draft]</text>
  <text x="1152" y="37" font-size="20" fill="${C.muted}" text-anchor="end">texttables.dev</text>
  <text x="48" y="146" font-size="56" font-weight="700" fill="${C.bright}">Plain text tables</text>
  <text x="48" y="214" font-size="56" font-weight="700" fill="${C.bright}" xml:space="preserve">that <tspan fill="${C.amber}">describe themselves</tspan>.</text>
  <rect x="48" y="272" width="1104" height="296" rx="12" fill="${C.surface}" stroke="${C.cyan}" stroke-opacity="0.5" stroke-width="1.5"/>
  <rect x="68" y="260" width="270" height="24" fill="${C.bg}"/>
  <text x="76" y="279" font-size="19" xml:space="preserve"><tspan fill="${C.muted}">¹</tspan><tspan fill="${C.cyan}">source</tspan><tspan fill="${C.muted}">  orders.txtab</tspan></text>
  <g font-size="24">
  ${lines.map(line).join('\n  ')}
  </g>
  <text x="48" y="606" font-size="20" fill="${C.muted}">CSV rows, plus the lines that say what they mean: types, units, totals, notes, SQL.</text>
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

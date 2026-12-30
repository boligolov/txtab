import type { APIRoute } from 'astro';
import { dataFiles, loadSection, navLabel, SECTIONS, SECTION_TITLES } from '../lib/docs';

// https://llmstxt.org — a plain-text map of the site for agents.
export const GET: APIRoute = ({ site }) => {
  const abs = (path: string) => new URL(path, site).href;
  const out: string[] = [
    '# Text Tables',
    '',
    '> Plain text tables that describe themselves. A .txtab file is CSV/TSV whose first line is `# texttables=0.1 …` and whose system lines (`# table rows=…`, `# column …`, `# agg-sum …`, `# meta-grain …`) describe one or more tables: types, units, totals, sources, relations, SQL and notes.',
    '',
    'Read the system lines first: they answer row counts, grain, types, currencies and totals without scanning the data. Each table declares rows=; read exactly that many records after its header.',
    '',
    '## Agent skill',
    '',
    `- [txtab skill (zip)](${abs('/skills/txtab.zip')}): reading and writing .txtab and .txtab.zip`,
    `- [SKILL.md](${abs('/skills/txtab/SKILL.md')})`,
    '',
  ];
  for (const section of SECTIONS) {
    out.push(`## ${SECTION_TITLES[section]}`, '');
    for (const page of loadSection(section)) {
      const version = page.slug.startsWith('0.1/') ? 'Text Tables 0.1: ' : '';
      out.push(`- [${version}${page.slug ? navLabel(page) : page.title}](${abs(page.url)})`);
    }
    out.push('');
  }
  out.push('## Specification as data', '', ...dataFiles().map((f) => `- [${f}](${abs(`/spec/${f}`)})`), '');
  out.push('## Optional', '', '- [Source, decisions and fixtures](https://github.com/boligolov/txtab)', '');
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

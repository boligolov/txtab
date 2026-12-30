import type { APIRoute } from 'astro';
import { command, libraries } from '../lib/libraries';
import { dataFiles, loadSection, navLabel, SECTIONS, SECTION_TITLES } from '../lib/docs';

// https://llmstxt.org — a plain-text map of the site for agents.
export const GET: APIRoute = ({ site }) => {
  const abs = (path: string) => new URL(path, site).href;
  const out: string[] = [
    '# Text Tables',
    '',
    '> Plain text tables that describe themselves. A .txtab file is CSV whose first line is `# texttables=1` and whose system lines (`# table …`, `# column …`, `# note …`, `# meta-grain …`, `# agg-sum …`) describe one or more tables: types, units, keys, totals, sources, SQL and notes. Its data is separated by `;` unless it says otherwise; it can also describe CSV files next to it.',
    '',
    'Read the system lines first: they answer what a row is, types, currencies, keys and totals without scanning the data. They always start with `# `; the data of a table ends at the next `# table` line or at the end of the file.',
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
      out.push(`- [${page.slug ? navLabel(page) : page.title}](${abs(page.url)})`);
    }
    out.push('');
  }
  out.push('## Specification as data', '', ...dataFiles().map((f) => `- [${f}](${abs(`/spec/${f}`)})`), '');
  out.push('## Libraries', '', `- [All of them, with examples](${abs('/libraries/')})`, ...libraries.map((l) => `- [${l.name}](${l.repo})`), `- [The txtab command](${command.repo})`, '');
  out.push('## Optional', '', '- [Source and fixtures](https://github.com/boligolov/txtab)', '');
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

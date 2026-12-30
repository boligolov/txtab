import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { APIRoute } from 'astro';
import { dataFiles, repoRoot } from '../../lib/docs';

// The data files of the specification and their schemas, byte for byte, at addresses that never change.
export const getStaticPaths = () => dataFiles().map((f) => ({ params: { file: f.replace(/\.json$/, '') } }));

export const GET: APIRoute = ({ params }) =>
  new Response(readFileSync(join(repoRoot(), 'spec', `${params.file}.json`)), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });

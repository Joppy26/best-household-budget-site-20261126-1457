// main.ts — RumahAnggaran entrypoint (Node 22, standard library only).
//
// The site itself is plain static files under app/ (index.html plus one
// script per job, no build step, no network). This program is only the
// hand-in: it copies app/ and screenshots/ next to this file into the
// output directory and writes dossier.json there, using the vendored
// make.fun library (vendor/makefun-frontend.ts, unchanged from the kit).
//
// The grader runs it twice into a fresh /output; outside the grader the
// MAKEFUN_OUTPUT_DIR environment variable stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

function repoRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function outputDir(): string {
  const override = process.env.MAKEFUN_OUTPUT_DIR;
  return override ? resolve(override) : '/output';
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function handIn(): void {
  const root = repoRoot();
  const out = outputDir();
  mkdirSync(out, { recursive: true });
  copyTree(join(root, 'app'), join(out, 'app'));
  const shots = join(root, 'screenshots');
  if (existsSync(shots)) {
    copyTree(shots, join(out, 'screenshots'));
  }
  const dossier = buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);
}

handIn();

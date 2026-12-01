// Ember Isle — the entry program (Node 22, standard library only).
// It hands the game in: copies this directory's game/ and screenshots/ into
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The output directory itself is never removed: on the grader it is a mount
// point whose parent is not writable, so deleting it fails. Only the entries
// inside it are cleared, after making stale copies writable.

import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Clear every entry inside `dir` (never `dir` itself), making read-only copies writable first. */
function clearInside(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = lstatSync(path);
    if (st.isDirectory()) {
      clearInside(path);
      rmSync(path, { recursive: true, force: true });
    } else {
      try { chmodSync(path, 0o644); } catch { /* already writable or gone */ }
      rmSync(path, { force: true });
    }
  }
}

mkdirSync(out, { recursive: true });
clearInside(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse
// an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files in all, or a path under
// game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

console.log(`Ember Isle handed in: ${out}/dossier.json`);

/**
 * A short report of every refusal buildDossier would make of the output
 * directory, so a local run shows them all instead of only the first one
 * buildDossier stops at. It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(gameDir)) found.push('dossier: game/ is missing (the static files, index.html at its root)');
  if (!existsSync(join(gameDir, 'index.html'))) found.push('dossier: game/index.html is missing');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (lstatSync(path).size > 262144) found.push(`dossier cap: screenshots/${name} is over 256 KiB`);
      const head = readFileSync(path).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  } else {
    found.push('dossier: screenshots/ is missing');
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
    `(caps: ${DOSSIER_MAX_IMAGES} images max, ${DOSSIER_MAX_BYTES} dossier bytes max, ${INDEX_HTML_MAX_BYTES} index.html bytes max)`,
  ].join('\n');
}

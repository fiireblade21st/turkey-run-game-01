// main.ts — hands in TURKEY RUN (Node 22, standard library only).
//
// The entry is three things beside this file: game/ (the playable turkey
// escape game as plain static files), screenshots/ (renders of the game
// itself) and this program. Running it copies game/ and screenshots/ into
// the output directory and writes dossier.json there with buildDossier
// from the vendored make.fun library, so the judge reads exactly what
// was handed in. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program is deterministic: the same entry directory always writes
// the same bytes, so the grader's two runs agree.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository root: the directory this file lives in.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, so this program refuses an entry the scorer
// would refuse instead of handing in something invalid.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) total += countFiles(full);
    else if (entry.isFile()) total += 1;
  }
  return total;
}

function totalBytes(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) total += totalBytes(full);
    else if (entry.isFile()) total += statSync(full).size;
  }
  return total;
}

function handIn() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');

  // The game must be there and openable before anything is copied.
  const indexHtml = join(gameDir, 'index.html');
  if (!existsSync(indexHtml) || !statSync(indexHtml).isFile()) {
    throw new Error('hand-in refused: game/index.html is missing, so there is no game to hand in');
  }
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    throw new Error('hand-in refused: game/ is missing');
  }

  mkdirSync(outputDir, { recursive: true });
  const outGame = join(outputDir, 'game');
  const outShots = join(outputDir, 'screenshots');
  mkdirSync(outGame, { recursive: true });
  mkdirSync(outShots, { recursive: true });

  cpSync(gameDir, outGame, { recursive: true });
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, outShots, { recursive: true });
  }

  const dossier = buildDossier(outputDir, dossierCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  const gameFiles = countFiles(outGame);
  const shotFiles = existsSync(outShots) ? countFiles(outShots) : 0;
  console.log(`turkey-run: handed in ${gameFiles} game files (${totalBytes(outGame)} bytes)`);
  console.log(`turkey-run: handed in ${shotFiles} screenshots (${totalBytes(outShots)} bytes)`);
  console.log(`turkey-run: dossier.json written (${dossier.length} bytes) -> ${outputDir}`);
}

handIn();

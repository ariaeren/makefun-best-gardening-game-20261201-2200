// main.ts — the hand-in for Mosslight Hollow (Node 22, standard library only). It copies the static
// game and its screenshots beside this file into the output folder and writes dossier.json with the
// kit's own buildDossier, the summary the judge reads. Nothing else: no build step, no network.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// In the grader the output folder is /output; here MAKEFUN_OUTPUT_DIR stands in for it.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: the text cap shapes the dossier's bytes, the rest are the gate's file rules,
// so a local run refuses what the sealed gate would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: DOSSIER_MAX_IMAGES, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });

const shots = join(root, 'screenshots');
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shots)) cpSync(shots, join(out, 'screenshots'), { recursive: true });

const index = join(out, 'game', 'index.html');
if (existsSync(index) && new TextEncoder().encode(await readText(index)).byteLength > INDEX_HTML_MAX_BYTES) {
  console.error(`main: game/index.html is over the ${INDEX_HTML_MAX_BYTES}-byte cap`);
  process.exitCode = 1;
}

try {
  const dossier = buildDossier(out, caps);
  if (Buffer.byteLength(dossier) > DOSSIER_MAX_BYTES) {
    console.error(`main: dossier.json is over the ${DOSSIER_MAX_BYTES}-byte cap`);
    process.exitCode = 1;
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main: wrote ${out}/dossier.json (${Buffer.byteLength(dossier).toLocaleString('en-US')} bytes)`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`main: ${error.message}`);
    process.exitCode = 1;
  } else {
    throw error;
  }
}

async function readText(path: string): Promise<string> {
  const { readFile } = await import('node:fs/promises');
  return readFile(path, 'utf8');
}

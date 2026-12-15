// Lentera Cove entrypoint: hand the static game, its screenshots and the
// dossier to the grader. Copies game/ and screenshots/ from this repo into
// the output directory and writes dossier.json with the kit's library.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ in repository`);
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`lentera-cove: wrote game, screenshots and dossier (${dossier.length} bytes) to ${out}`);

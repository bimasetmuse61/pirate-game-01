// Saltwind Corsair — the hand-in program. It copies game/ and screenshots/
// from this repository to /output and writes /output/dossier.json with
// buildDossier from vendor/makefun-game.ts, the kit's copy, unchanged.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, GAME_PATH_MAX_BYTES } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all,
// or a path under game/ over 1000 bytes).
const caps = {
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
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from you,
  // so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// Every refusal buildDossier would make of the game tree, one line each,
// where buildDossier itself stops at the first: a cap with the path over it
// and what was measured, or another rule a file breaks.
function refusalReport(dir, caps, err) {
  const found = [`dossier: ${err.message}`];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  const n = (v) => v.toLocaleString('en-US');

  const walk = (path, rel) => {
    let entries = 0;
    let bytes = 0;
    const stack = [rel];
    const seen = new Set();
    while (stack.length > 0) {
      const cur = stack.pop();
      let listing;
      try {
        listing = readdirSync(cur === '' ? path : join(path, cur), { withFileTypes: true });
      } catch {
        found.push(`dossier: ${cur === '' ? 'game/' : `game/${cur}/`} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const child = cur === '' ? e.name : `${cur}/${e.name}`;
        if (seen.has(child)) continue;
        seen.add(child);
        entries += 1;
        if (Buffer.byteLength(child) > GAME_PATH_MAX_BYTES) {
          found.push(`dossier cap: game/${child} path is ${n(Buffer.byteLength(child))} bytes, over ${n(GAME_PATH_MAX_BYTES)}`);
        }
        const full = join(path, child);
        if (e.isDirectory()) stack.push(child);
        else if (e.isFile()) bytes += lstatSync(full).size;
        else found.push(`dossier: game/${child} is not a plain file or directory`);
      }
    }
    return { entries, bytes };
  };

  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory');
  } else {
    const tree = walk(gameDir, '');
    if (tree.entries > caps.game_max_files) {
      found.push(`dossier cap: game/ holds ${n(tree.entries)} files and directories, over ${n(caps.game_max_files)}`);
    }
    if (tree.bytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/ holds ${n(tree.bytes)} bytes, over ${n(caps.game_max_bytes)}`);
    }
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) found.push('dossier: game/index.html is missing');
    else if (lstatSync(index).size > 1048576) {
      found.push(`dossier cap: game/index.html is ${n(lstatSync(index).size)} bytes, over 1,048,576`);
    }
  }

  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.'));
    if (shots.length > caps.screenshots.max) {
      found.push(`dossier cap: screenshots/ holds ${shots.length} images, over ${caps.screenshots.max}`);
    }
    for (const s of shots) {
      const size = lstatSync(join(shotsDir, s.name)).size;
      if (size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${s.name} is ${n(size)} bytes, over ${n(caps.screenshots.max_bytes)}`);
      }
      const head = readFileSync(join(shotsDir, s.name)).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`dossier: screenshots/${s.name} is not a whole PNG or JPEG`);
    }
  } else {
    found.push('dossier: screenshots/ is missing');
  }
  return found.join('\n');
}

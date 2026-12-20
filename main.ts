// Emberwing Courier — hand-in program for the make.fun flight-game bounty.
//
// What it does, in order:
//   1. Mirrors game/ and screenshots/ from this repository into the output
//      folder the grader mounts (MAKEFUN_OUTPUT_DIR overrides it locally).
//   2. Asks the vendored make.fun library to derive dossier.json from those
//      copied files, so the dossier can never drift from what shipped.
//
// Guarantees: Node 22 standard library only, no network, deterministic
// bytes for a given input tree, and a clean non-zero exit with a readable
// message when the dossier caps refuse the payload.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

// The repository root is wherever this file lives; the destination is the
// grader's /output unless the caller points us somewhere else for testing.
const sourceRoot = fileURLToPath(new URL(".", import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps mirror the scorer's limits: dossier text budget, up to four
// screenshots of 256 KiB each, and the game-tree size/entry ceilings.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mirrorTree(folderName: string): void {
  const from = join(sourceRoot, folderName);
  const to = join(destination, folderName);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

function deliver(): void {
  mkdirSync(destination, { recursive: true });
  mirrorTree("game");
  mirrorTree("screenshots");
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(destination, scorerCaps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error("Emberwing hand-in refused: " + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  writeFileSync(join(destination, "dossier.json"), dossier);
  console.log("Emberwing Courier delivered to " + destination);
}

deliver();

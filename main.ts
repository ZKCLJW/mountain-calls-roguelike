// Hand-in program for When the Mountain Calls (Node 22, no network).
// It copies the static game and its screenshots to the output directory
// and writes dossier.json with the kit's game library, unchanged, so the
// gate can rebuild the same dossier byte for byte and compare.
import { cpSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

for (const part of ["game", "screenshots"]) {
  const src = join(here, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ beside main.ts`);
  mkdirSync(join(out, part), { recursive: true });
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
});
writeFileSync(join(out, "dossier.json"), dossier);
if (dossier.length > 1572864) throw new Error("dossier over the 1.5 MiB cap");
console.log(`handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${out}`);

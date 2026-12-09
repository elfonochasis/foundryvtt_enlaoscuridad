/**
 * Compila los compendios (JSON en src/packs → LevelDB en packs/).
 * Uso: npm run build:packs   |   npm run unpack (packs/ → src/packs)
 */
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";
import { readdirSync, rmSync, existsSync } from "node:fs";
import path from "node:path";

const SRC = "src/packs";
const DEST = "packs";
const unpack = process.argv.includes("--unpack");

for (const name of readdirSync(unpack ? DEST : SRC)) {
  const src = path.join(SRC, name);
  const dest = path.join(DEST, name);
  if (unpack) {
    await extractPack(dest, src, { clean: true });
    console.log(`Extraído ${name}`);
  } else {
    if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
    await compilePack(src, dest, { recursive: true });
    console.log(`Compilado ${name}`);
  }
}

/** Comprobaciones estáticas: sintaxis de plantillas, JSON y módulos. */
import Handlebars from "handlebars";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let errores = 0;
for (const f of walk("templates").filter(f => f.endsWith(".hbs"))) {
  try { Handlebars.precompile(readFileSync(f, "utf8")); } catch (e) { errores++; console.error(`HBS ${f}: ${e.message}`); }
}
for (const f of [...walk("lang"), "system.json", ...walk("src/packs")].filter(f => f.endsWith(".json"))) {
  try { JSON.parse(readFileSync(f, "utf8")); } catch (e) { errores++; console.error(`JSON ${f}: ${e.message}`); }
}
for (const f of walk("module").filter(f => f.endsWith(".mjs"))) {
  try { execFileSync(process.execPath, ["--check", f], { stdio: "pipe" }); } catch (e) { errores++; console.error(`JS ${f}: ${e.stderr}`); }
}
// Las plantillas referenciadas por el código existen
const codigo = walk("module").map(f => readFileSync(f, "utf8")).join("\n");
for (const m of codigo.matchAll(/(?:renderTpl|templates\/)\(?["'`]?([a-z\-\/]+\.hbs)/g)) {
  const p = m[1].startsWith("templates/") ? m[1] : path.join("templates", m[1].replace(/^.*templates\//, ""));
  try { statSync(p); } catch { errores++; console.error(`Falta plantilla ${p}`); }
}
// Iconos referenciados
const iconos = new Set(readdirSync("assets/icons/ui").map(f => f.replace(".svg", "")));
for (const m of (codigo + walk("templates").map(f => readFileSync(f, "utf8")).join("\n")).matchAll(/eoIcon ['"]([a-z\-]+)['"]|icon\(["']([a-z\-]+)["']|icon: ["']([a-z\-]+)["']/g)) {
  const k = m[1] ?? m[2] ?? m[3];
  if (!iconos.has(k)) { errores++; console.error(`Falta icono ${k}`); }
}
for (const f of walk("src/packs")) {
  const s = readFileSync(f, "utf8");
  for (const m of s.matchAll(/systems\/enlaoscuridad\/([^"'\\]+)/g)) {
    try { statSync(m[1]); } catch { errores++; console.error(`Falta recurso ${m[1]} (${f})`); }
  }
}
if (errores) { console.error(`${errores} error(es)`); process.exit(1); }
console.log("Todo correcto.");

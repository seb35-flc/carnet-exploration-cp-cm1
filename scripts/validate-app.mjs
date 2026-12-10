import { readFile } from "node:fs/promises";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = await readFile(new URL("../www/index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script(?:\\s[^>]*)?>([\\s\\S]*?)<\\/script>/gi)]
  .map((match) => match[1])
  .filter((code) => code.trim());

assert.ok(scripts.length > 0, "Aucun script JavaScript embarqué trouvé.");
for (const [index, code] of scripts.entries()) {
  new vm.Script(code, { filename: `www/index.html:inline-script-${index + 1}` });
}

assert.match(html, /const STORAGE_KEYS = \\[STORAGE_KEY, "carnet_exploration_state_v4"\\]/,
  "La liste des clés de stockage doit inclure la clé actuelle et la clé v4.");
assert.match(html, /STORAGE_KEYS\\.forEach\\(function \\(key\\) \\{ localStorage\\.removeItem\\(key\\); \\}\\)/,
  "La réinitialisation doit supprimer toutes les clés de stockage connues.");
assert.match(html, /storageUnavailable = true/,
  "Une erreur de sauvegarde doit être détectée.");
console.log("Contrôles réussis : syntaxe JavaScript, clés de stockage, réinitialisation et détection des erreurs de sauvegarde.");

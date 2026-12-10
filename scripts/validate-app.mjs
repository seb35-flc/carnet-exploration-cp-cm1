import { readFile } from "node:fs/promises";
import vm from "node:vm";
import assert from "node:assert/strict";

const html = await readFile(new URL("../www/index.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
  .map((match) => match[1])
  .filter((code) => code.trim());

assert.ok(scripts.length > 0, "Aucun script JavaScript embarqué trouvé.");
for (const [index, code] of scripts.entries()) {
  new vm.Script(code, { filename: `www/index.html:inline-script-${index + 1}` });
}

assert.match(html, /const STORAGE_KEYS = \[STORAGE_KEY, "carnet_exploration_state_v4"\]/,
  "La liste des clés de stockage doit inclure la clé actuelle et la clé v4.");
assert.match(html, /STORAGE_KEYS\.forEach\(function \(key\) \{ localStorage\.removeItem\(key\); \}\)/,
  "La réinitialisation doit supprimer toutes les clés de stockage connues.");
assert.match(html, /storageUnavailable = true/,
  "Une erreur de sauvegarde doit être détectée.");
console.log("Contrôles réussis : syntaxe JavaScript, clés de stockage, réinitialisation et détection des erreurs de sauvegarde.");

const helperMatch = html.match(/function selectUniqueCandidate\\([\\s\\S]*?\\n      }/);
assert.ok(helperMatch, "Le sélecteur anti-doublon doit être présent.");
const selectUniqueCandidate = vm.runInNewContext("(" + helperMatch[0].trim() + ")");
const signatureOf = (item) => item.id;
const recent = [{ id: "a" }, { id: "b" }];
assert.equal(selectUniqueCandidate(recent, signatureOf, ["a"], ["b"], () => 0).id, "b",
  "Le sélecteur doit exclure les exercices déjà utilisés dans la session.");
assert.equal(selectUniqueCandidate(recent, signatureOf, [], ["a", "b"], () => 0).id, "a",
  "Quand tout a déjà été vu récemment, le sélecteur peut réutiliser un ancien exercice mais pas un doublon de session.");
assert.equal(selectUniqueCandidate(recent, signatureOf, ["a", "b"], [], () => 0), null,
  "Le sélecteur doit renvoyer null si tous les candidats sont déjà dans la session.");
assert.match(html, /if \\(!ex\\) break;/,
  "La génération doit arrêter la série plutôt que d'insérer un doublon.");
assert.match(html, /if \\(!exercises\\.length\\)/,
  "Le démarrage doit gérer proprement une banque épuisée.");
console.log("Contrôles génération réussis : exclusion des doublons de session, priorité à l'historique récent et gestion d'une banque épuisée.");


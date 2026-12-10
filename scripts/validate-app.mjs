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

const helperMatch = html.match(/function selectUniqueCandidate\([\s\S]*?\n      }/);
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
assert.match(html, /if \(!ex\) break;/,
  "La génération doit arrêter la série plutôt que d'insérer un doublon.");
assert.match(html, /if \(!exercises\.length\)/,
  "Le démarrage doit gérer proprement une banque épuisée.");
console.log("Contrôles génération réussis : exclusion des doublons de session, priorité à l'historique récent et gestion d'une banque épuisée.");


const normalizeMatch = html.match(/function normalizeAnswerValue\([\s\S]*?\n      }/);
assert.ok(normalizeMatch, "La normalisation des réponses doit être centralisée.");
const normalizeAnswerValue = vm.runInNewContext("(" + normalizeMatch[0].trim() + ")");
assert.equal(normalizeAnswerValue("  La   Terre  "), "la terre",
  "La comparaison doit ignorer la casse et les espaces superflus.");
assert.match(html, /s\.feedbackShown = true;[\s\S]*?s\.answered = false;/,
  "Une mauvaise réponse doit déclencher immédiatement un retour sans terminer l'exercice.");
assert.match(html, /Pas tout à fait\. Essaie encore\./,
  "Le retour d'une mauvaise réponse doit être explicite.");
assert.match(html, /role="status" aria-live="polite"/,
  "Le retour doit être annoncé comme statut accessible.");

const bankMatch = html.match(/const EDITORIAL_BANK = (\[[\s\S]*?\n      \]);/);
assert.ok(bankMatch, "La banque éditoriale doit pouvoir être auditée.");
const bank = vm.runInNewContext(bankMatch[1]);
const invalidItems = bank.filter((item) => {
  const labels = (item.options || []).map((option) =>
    option && typeof option === "object" ? option.label : String(option)
  );
  return !labels.some((label) => normalizeAnswerValue(label) === normalizeAnswerValue(item.answer));
});
assert.equal(invalidItems.length, 0,
  "Chaque exercice à choix multiples doit proposer sa réponse attendue parmi les choix.");
console.log("Contrôles ateliers réussis : réponse fausse signalée, nouvel essai possible, comparaison normalisée et réponses présentes dans les choix.");

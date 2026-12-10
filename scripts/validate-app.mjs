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


// Audit transversal du contrat de sortie de chaque générateur procédural.
const dataStart = html.indexOf("const CONJUGATION_DATA =");
const generatorStart = html.indexOf("function generateProceduralExercise(");
const generatorEnd = html.indexOf("\n      function defaultState", generatorStart);
assert.ok(dataStart >= 0 && generatorStart > dataStart && generatorEnd > generatorStart,
  "Les données et le générateur procédural doivent être présents.");
const runtimeSource = html.slice(dataStart, generatorStart);
const generatorSource = html.slice(generatorStart, generatorEnd);
let randomSeed = 0x5EED1234;
const generatorSandbox = { Math: Object.create(Math) };
generatorSandbox.Math.random = () => {
  randomSeed = (1664525 * randomSeed + 1013904223) >>> 0;
  return randomSeed / 0x100000000;
};
vm.createContext(generatorSandbox);
vm.runInContext(runtimeSource, generatorSandbox);
vm.runInContext(`
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pickRandom(items) {
    return items[Math.floor(Math.random() * items.length)];
  }
  function shuffleArray(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  pickFunFact = function () { return ""; };
  ${generatorSource}
`, generatorSandbox);

const curriculum = vm.runInContext("CURRICULUM", generatorSandbox);
const configuredModes = [];
for (const [profile, profileData] of Object.entries(curriculum)) {
  for (const subject of profileData.subjects) {
    for (const subtopic of subject.subtopics) {
      if (subtopic.mode && subtopic.mode.startsWith("proc_")) {
        configuredModes.push({ profile, subject: subject.id, subtopic: subtopic.id, mode: subtopic.mode });
      }
    }
  }
}
assert.ok(configuredModes.length > 0, "Aucun atelier procédural trouvé dans le programme.");
const implementedModes = new Set([
  ...[...generatorSource.matchAll(/mode === "([^"]+)"/g)].map((match) => match[1]),
  "proc_cm1_ec_civisme" // Branche finale dédiée aux scénarios de civisme.
]);
for (const entry of configuredModes) {
  assert.ok(implementedModes.has(entry.mode),
    "Aucun traitement explicite du générateur pour le mode " + entry.mode + ".");
}
const generatedCounts = {};
for (const entry of configuredModes) {
  let count = 0;
  for (const bonus of [false, true]) {
    for (let sample = 0; sample < 250; sample++) {
      const exercise = generatorSandbox.generateProceduralExercise(
        entry.mode, entry.profile, entry.subject, entry.subtopic, bonus, []
      );
      assert.ok(exercise && typeof exercise === "object",
        "Le mode " + entry.mode + " doit produire un exercice.");
      assert.ok(typeof exercise.prompt === "string" && exercise.prompt.trim(),
        "Consigne vide dans le mode " + entry.mode + ".");
      assert.ok(exercise.answer !== undefined && String(exercise.answer).trim() !== "",
        "Réponse attendue absente dans le mode " + entry.mode + ".");
      if (exercise.inputType === "choice") {
        assert.ok(Array.isArray(exercise.options) && exercise.options.length >= 2,
          "Choix insuffisants dans le mode " + entry.mode + ".");
        const labels = exercise.options.map((option) =>
          option && typeof option === "object" ? String(option.label) : String(option)
        );
        const normalizedLabels = labels.map((label) => normalizeAnswerValue(label));
        assert.equal(new Set(normalizedLabels).size, normalizedLabels.length,
          "Choix en double dans le mode " + entry.mode + ".");
        assert.equal(normalizedLabels.filter((label) =>
          label === normalizeAnswerValue(exercise.answer)
        ).length, 1, "La bonne réponse doit apparaître une seule fois dans les choix du mode " + entry.mode + ".");
      } else if (exercise.inputType === "numeric") {
        const numericAnswer = Number(String(exercise.answer).replace(",", "."));
        assert.ok(Number.isFinite(numericAnswer),
          "Réponse numérique invalide dans le mode " + entry.mode + ": " + exercise.answer);
      } else {
        assert.fail("Type de réponse inconnu dans le mode " + entry.mode + ": " + exercise.inputType);
      }
      count++;
    }
  }
  generatedCounts[entry.mode] = count;
}
console.log("Audit générateurs réussi : " + configuredModes.length + " ateliers procéduraux, " +
  Object.values(generatedCounts).reduce((sum, value) => sum + value, 0) +
  " exercices échantillonnés, réponses et choix vérifiés.");


// Vérification sémantique indépendante des principaux générateurs mathématiques.
// On relit les nombres de la consigne et on recalcule la réponse sans réutiliser
// la formule interne du générateur.
const semanticStart = html.indexOf("const CONJUGATION_DATA =");
const semanticGeneratorStart = html.indexOf("function generateProceduralExercise(");
const semanticGeneratorEnd = html.indexOf("\n      function defaultState", semanticGeneratorStart);
assert.ok(semanticStart >= 0 && semanticGeneratorStart > semanticStart && semanticGeneratorEnd > semanticGeneratorStart,
  "Le générateur doit être disponible pour l'audit sémantique.");

const semanticSandbox = { Math: Object.create(Math) };
let semanticSeed = 0x4A17C0DE;
semanticSandbox.Math.random = () => {
  semanticSeed = (1664525 * semanticSeed + 1013904223) >>> 0;
  return semanticSeed / 0x100000000;
};
vm.createContext(semanticSandbox);
vm.runInContext(html.slice(semanticStart, semanticGeneratorStart), semanticSandbox);
vm.runInContext(`
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function pickRandom(items) { return items[Math.floor(Math.random() * items.length)]; }
  function shuffleArray(items) { return items.slice(); }
  function pickFunFact() { return ""; }
  ${html.slice(semanticGeneratorStart, semanticGeneratorEnd)}
`, semanticSandbox);

function numericAnswer(exercise, expected, label) {
  const actual = Number(String(exercise.answer).replace(",", "."));
  assert.ok(Number.isFinite(actual), label + " : réponse non numérique " + exercise.answer);
  assert.equal(actual, expected, label + " : " + exercise.prompt + " → attendu " + expected + ", obtenu " + actual);
}
function decimalValue(value) {
  return Number(String(value).replace(",", "."));
}
function auditMathSemantics(mode, exercise) {
  let m;
  if (mode === "proc_cp_comp") {
    if ((m = exercise.prompt.match(/Combien manque-t-il à (\d+) pour faire (\d+)/))) {
      numericAnswer(exercise, Number(m[2]) - Number(m[1]), mode); return;
    }
    if ((m = exercise.prompt.match(/Complète pour faire (\d+) : (\d+) \+ (\d+) \+ \? =/))) {
      numericAnswer(exercise, Number(m[1]) - Number(m[2]) - Number(m[3]), mode); return;
    }
    if ((m = exercise.prompt.match(/Combien manque-t-il à (\d+) pour aller à la dizaine suivante \((\d+)\)/))) {
      numericAnswer(exercise, Number(m[2]) - Number(m[1]), mode); return;
    }
  } else if (mode === "proc_cp_du") {
    if ((m = exercise.prompt.match(/Dans (\d+), combien y a-t-il de dizaines/))) {
      numericAnswer(exercise, Math.floor(Number(m[1]) / 10), mode); return;
    }
    if ((m = exercise.prompt.match(/Dans (\d+), combien y a-t-il d'unités isolées/))) {
      numericAnswer(exercise, Number(m[1]) % 10, mode); return;
    }
    if ((m = exercise.prompt.match(/Quel nombre font (\d+) dizaines et (\d+) unités/))) {
      numericAnswer(exercise, Number(m[1]) * 10 + Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/Complète : (\d+) = (\d+) \+ \?/))) {
      numericAnswer(exercise, Number(m[1]) - Number(m[2]), mode); return;
    }
    if ((m = exercise.spokenPrompt || exercise.prompt).match(/entre (\d+) et (\d+)/)) {
      const pair = (exercise.spokenPrompt || exercise.prompt).match(/entre (\d+) et (\d+)/);
      numericAnswer(exercise, Math.max(Number(pair[1]), Number(pair[2])), mode); return;
    }
  } else if (mode === "proc_cp_calc") {
    if ((m = exercise.prompt.match(/Combien font (\d+) plus (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) + Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/Combien font (\d+) moins (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) - Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/double de (\d+)/i))) {
      numericAnswer(exercise, Number(m[1]) * 2, mode); return;
    }
    if ((m = exercise.prompt.match(/moitié de (\d+)/i))) {
      numericAnswer(exercise, Number(m[1]) / 2, mode); return;
    }
    if ((m = exercise.prompt.match(/Combien font (\d+) ([+−]) 10/))) {
      numericAnswer(exercise, Number(m[1]) + (m[2] === "+" ? 10 : -10), mode); return;
    }
  } else if (mode === "proc_cp_comp_suite") {
    if ((m = exercise.prompt.match(/plus petit entre (\d+) et (\d+)/))) {
      numericAnswer(exercise, Math.min(Number(m[1]), Number(m[2])), mode); return;
    }
    if ((m = exercise.prompt.match(/plus grand entre (\d+) et (\d+)/))) {
      numericAnswer(exercise, Math.max(Number(m[1]), Number(m[2])), mode); return;
    }
    if ((m = exercise.prompt.match(/suite : (\d+) — (\d+) — (\d+) — \?/))) {
      numericAnswer(exercise, Number(m[3]) + Number(m[2]) - Number(m[1]), mode); return;
    }
    if ((m = exercise.prompt.match(/juste après (\d+)/i))) {
      numericAnswer(exercise, Number(m[1]) + 1, mode); return;
    }
    if ((m = exercise.prompt.match(/juste avant (\d+)/i))) {
      numericAnswer(exercise, Number(m[1]) - 1, mode); return;
    }
  } else if (mode === "proc_cm1_frac_dec") {
    if ((m = exercise.prompt.match(/Calcule 1\/(\d+) de (\d+)/))) {
      numericAnswer(exercise, Number(m[2]) / Number(m[1]), mode); return;
    }
    if ((m = exercise.prompt.match(/Calcule (\d+)\/(\d+) de (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) * Number(m[3]) / Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/fraction (\d+)\/10/))) {
      assert.equal(decimalValue(exercise.answer), Number(m[1]) / 10, mode + " : conversion en dixièmes incorrecte"); return;
    }
    if ((m = exercise.prompt.match(/fraction (\d+)\/100/))) {
      assert.equal(decimalValue(exercise.answer), Number(m[1]) / 100, mode + " : conversion en centièmes incorrecte"); return;
    }
    if ((m = exercise.prompt.match(/correspond à (\d+)\/100/))) {
      assert.equal(decimalValue(exercise.answer), Number(m[1]) / 100, mode + " : conversion en centièmes incorrecte"); return;
    }
  } else if (mode === "proc_cm1_calc_div") {
    if ((m = exercise.prompt.match(/Calcule : (\d+) × (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) * Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/division euclidienne de (\d+) par (\d+), quel est le (quotient entier|reste)/))) {
      const dividend = Number(m[1]), divisor = Number(m[2]);
      numericAnswer(exercise, m[3] === "reste" ? dividend % divisor : Math.floor(dividend / divisor), mode); return;
    }
    if ((m = exercise.prompt.match(/Calcule rapidement : (\d+) × (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) * Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/Calcule : (\d+) ([+−]) (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) + (m[2] === "+" ? 1 : -1) * Number(m[3]), mode); return;
    }
  } else if (mode === "proc_cm1_mesures") {
    if ((m = exercise.prompt.match(/Convertis (\d+) km en mètres/))) {
      numericAnswer(exercise, Number(m[1]) * 1000, mode); return;
    }
    if ((m = exercise.prompt.match(/Convertis (\d+) m en centimètres/))) {
      numericAnswer(exercise, Number(m[1]) * 100, mode); return;
    }
    if ((m = exercise.prompt.match(/Convertis (\d+) kg en grammes/))) {
      numericAnswer(exercise, Number(m[1]) * 1000, mode); return;
    }
    if ((m = exercise.prompt.match(/périmètre \(en cm\) d'un carré de (\d+) cm/))) {
      numericAnswer(exercise, Number(m[1]) * 4, mode); return;
    }
    if ((m = exercise.prompt.match(/périmètre \(en cm\) d'un rectangle de longueur (\d+) cm et de largeur (\d+) cm/))) {
      numericAnswer(exercise, 2 * (Number(m[1]) + Number(m[2])), mode); return;
    }
    if ((m = exercise.prompt.match(/aire \(en cm²\) d'un rectangle de (\d+) cm sur (\d+) cm/))) {
      numericAnswer(exercise, Number(m[1]) * Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/commence à (\d+)h(\d+) et dure (\d+) minutes/))) {
      const total = Number(m[1]) * 60 + Number(m[2]) + Number(m[3]);
      const expected = Math.floor(total / 60) + "h" + String(total % 60).padStart(2, "0");
      assert.equal(String(exercise.answer), expected, mode + " : calcul de durée incorrect"); return;
    }
  } else if (mode === "proc_cm1_defis") {
    if ((m = exercise.prompt.match(/plus grand entre ([\d,]+) et ([\d,]+)/))) {
      const expected = decimalValue(m[1]) > decimalValue(m[2]) ? m[1] : m[2];
      assert.equal(String(exercise.answer), expected, mode + " : comparaison décimale incorrecte"); return;
    }
    if ((m = exercise.prompt.match(/achète (\d+) cahiers à (\d+) € l'unité et une trousse à (\d+) €/))) {
      numericAnswer(exercise, Number(m[1]) * Number(m[2]) + Number(m[3]), mode); return;
    }
    if ((m = exercise.prompt.match(/calcule (\d+) × 9/))) {
      numericAnswer(exercise, Number(m[1]) * 9, mode); return;
    }
  }
  assert.fail("Consigne non couverte par l'audit sémantique (" + mode + ") : " + exercise.prompt);
}

const semanticModes = new Set([
  "proc_cp_comp", "proc_cp_du", "proc_cp_calc", "proc_cp_comp_suite",
  "proc_cm1_frac_dec", "proc_cm1_calc_div", "proc_cm1_mesures", "proc_cm1_defis"
]);
let semanticSamples = 0;
for (const [profile, profileData] of Object.entries(semanticSandbox.CURRICULUM)) {
  for (const subject of profileData.subjects) {
    for (const subtopic of subject.subtopics) {
      const mode = subtopic.mode;
      if (!semanticModes.has(mode)) continue;
      for (const bonus of [false, true]) {
        for (let sample = 0; sample < 500; sample++) {
          const exercise = semanticSandbox.generateProceduralExercise(
            mode, profile, subject.id, subtopic.id, bonus, []
          );
          assert.ok(exercise, "Le générateur n'a rien produit pour " + mode);
          auditMathSemantics(mode, exercise);
          semanticSamples++;
        }
      }
    }
  }
}
console.log("Audit sémantique réussi : " + semanticSamples +
  " exercices mathématiques recalculés indépendamment sur 8 ateliers.");

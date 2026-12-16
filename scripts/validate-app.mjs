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
    if ((m = exercise.prompt.match(/fraction est équivalente à (\d+)\/(\d+)/))) {
      const parts=String(exercise.answer).split("/").map(Number);
      assert.equal(parts[0]*Number(m[2]),parts[1]*Number(m[1]),mode+" : fraction équivalente incorrecte");return;
    }
    if ((m = exercise.prompt.match(/Calcule 1\/(\d+) de (\d+)/))) {
      numericAnswer(exercise, Number(m[2]) / Number(m[1]), mode); return;
    }
    if ((m = exercise.prompt.match(/Calcule (\d+)\/(\d+) de (\d+)/))) {
      numericAnswer(exercise, Number(m[1]) * Number(m[3]) / Number(m[2]), mode); return;
    }
    if ((m = exercise.prompt.match(/fraction (\d+)\/10(?!0)/))) {
      assert.equal(decimalValue(exercise.answer), Number(m[1]) / 10, mode + " : conversion en dixièmes incorrecte"); return;
    }
    if ((m = exercise.prompt.match(/fraction (\d+)\/100/))) {
      assert.equal(decimalValue(exercise.answer), Number(m[1]) / 100, mode + " : conversion en centièmes incorrecte"); return;
    }
    if ((m = exercise.prompt.match(/correspond à (\d+)\/100/))) {
      assert.equal(decimalValue(exercise.answer), Number(m[1]) / 100, mode + " : conversion en centièmes incorrecte"); return;
    }
  } else if (mode === "proc_cm1_calc_div") {
    if ((m = exercise.prompt.match(/retrouver (\d+) en utilisant une multiplication/))) {
      const factors=String(exercise.answer).match(/(\d+) × (\d+)/);
      assert.ok(factors,mode+" : réponse attendue sous forme de multiplication");
      assert.equal(Number(factors[1])*Number(factors[2]),Number(m[1]),mode+" : décomposition multiplicative incorrecte");return;
    }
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
    if ((m = exercise.prompt.match(/multiple de (\d+)/))) {
      const base = Number(m[1]), answer = Number(exercise.answer);
      assert.equal(answer % base, 0, mode + " : la réponse doit être un multiple du nombre demandé");
      for (const option of exercise.options) {
        const value = Number(option && typeof option === "object" ? option.label : option);
        if (value !== answer) assert.notEqual(value % base, 0, mode + " : un distracteur est aussi un multiple");
      }
      return;
    }
  } else if (mode === "proc_cm1_mesures") {
    if ((m = exercise.prompt.match(/mesurer (une pomme|une bouteille d'eau|la distance entre deux villes|la durée d'un film)/))) {
      const expected={"une pomme":"grammes","une bouteille d'eau":"litres","la distance entre deux villes":"kilomètres","la durée d'un film":"minutes"}[m[1]];
      assert.equal(exercise.answer,expected,mode+" : unité de mesure inadaptée");return;
    }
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
    if ((m = exercise.prompt.match(/Convertis (\d+) L en centilitres/))) {
      numericAnswer(exercise, Number(m[1]) * 100, mode); return;
    }
    if ((m = exercise.prompt.match(/Compare deux angles : le premier mesure (\d+)° et le second (\d+)°/))) {
      assert.equal(exercise.answer, "Le second", mode + " : comparaison des angles incorrecte"); return;
    }
  } else if (mode === "proc_cm1_defis") {
    if ((m = exercise.prompt.match(/suite : (\d+) — (\d+) — (\d+) — \?/))) {
      const a=Number(m[1]),b=Number(m[2]),c=Number(m[3]);
      assert.equal(Number(exercise.answer),c+(b-a),mode+" : suite numérique incorrecte");return;
    }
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
  } else if (mode === "proc_cm1_geo") {
    if ((m = exercise.prompt.match(/axes de symétrie possède (un carré|un rectangle qui n'est pas un carré|un triangle équilatéral)/))) {
      const expected={"un carré":4,"un rectangle qui n'est pas un carré":2,"un triangle équilatéral":3}[m[1]];
      numericAnswer(exercise,expected,mode);return;
    }
    if ((m = exercise.prompt.match(/Combien de (côtés|sommets) possède un (triangle|quadrilatère|pentagone|hexagone)/))) {
      const expected = { triangle: 3, quadrilatère: 4, pentagone: 5, hexagone: 6 }[m[2]];
      numericAnswer({ ...exercise, answer: Number(exercise.answer) }, expected, mode); return;
    }
    if ((m = exercise.prompt.match(/Combien de (faces|sommets|arêtes) compte un (cube|pavé droit|pyramide à base carrée)/))) {
      const counts = {
        cube: { faces: 6, sommets: 8, arêtes: 12 },
        "pavé droit": { faces: 6, sommets: 8, arêtes: 12 },
        "pyramide à base carrée": { faces: 5, sommets: 5, arêtes: 8 }
      };
      numericAnswer({ ...exercise, answer: Number(exercise.answer) }, counts[m[2]][m[1]], mode); return;
    }
    if ((m = exercise.prompt.match(/avance de (\d+) cases vers la droite puis de (\d+) vers le haut/))) {
      assert.equal(String(exercise.answer), "(" + m[1] + " ; " + m[2] + ")", mode + " : coordonnées inversées ou incorrectes"); return;
    }
    if (exercise.prompt.includes("droites") || exercise.prompt.includes("rectangle")) {
      assert.ok(["perpendiculaires", "parallèles", "quatre angles droits"].includes(exercise.answer), mode + " : propriété géométrique inattendue"); return;
    }
  } else if (mode === "proc_cm1_donnees") {
    if ((m = exercise.prompt.match(/romans : (\d+), documentaires : (\d+), bandes dessinées : (\d+)/))) {
      const vals=[Number(m[1]),Number(m[2]),Number(m[3])];
      const names=["romans","documentaires","bandes dessinées"];
      const ask=exercise.prompt.includes("le plus")?"plus":"moins";
      const target=ask==="plus"?Math.max(...vals):Math.min(...vals);
      assert.equal(exercise.answer,names[vals.indexOf(target)],mode+" : comparaison des données incorrecte");return;
    }
    if ((m = exercise.prompt.match(/élèves visitent le musée le matin, (\d+) à midi et (\d+) l'après-midi/))) {
      const first=Number(exercise.prompt.match(/sortie, (\d+) élèves/)[1]);
      numericAnswer(exercise,first+Number(m[1])+Number(m[2]),mode);return;
    }
    if ((m = exercise.prompt.match(/coûte (\d+) €. Quel est le prix de (\d+) objets/))) {
      numericAnswer(exercise,Number(m[1])*Number(m[2]),mode);return;
    }
    if ((m = exercise.prompt.match(/prépare (\d+) lots contenant chacun (\d+) éléments/))) {
      numericAnswer(exercise,Number(m[1])*Number(m[2]),mode);return;
    }
    if ((m = exercise.prompt.match(/passe de (\d+) personnes à (\d+) personnes/))) {
      numericAnswer(exercise,Number(m[2])-Number(m[1]),mode);return;
    }
    if ((m = exercise.prompt.match(/(\d+) articles identiques coûtent (\d+) €. Combien coûtent (\d+) articles/))) {
      numericAnswer(exercise,Number(m[2])/Number(m[1])*Number(m[3]),mode);return;
    }
    if ((m = exercise.prompt.match(/Offre A : (\d+) objets pour (\d+) €. Offre B : (\d+) objets pour (\d+) €\./))) {
      const priceA=Number(m[2])/Number(m[1]),priceB=Number(m[4])/Number(m[3]);
      assert.equal(exercise.answer,priceA<priceB?"Offre A":"Offre B",mode+" : comparaison des prix unitaires incorrecte");return;
    }
    if ((m = exercise.prompt.match(/recette pour (\d+) personnes utilise (\d+) g de farine.*pour (\d+) personnes/))) {
      numericAnswer(exercise,Number(m[2])*Number(m[3])/Number(m[1]),mode);return;
    }
    if ((m = exercise.prompt.match(/ticket coûte (\d+) €. Pour (\d+) tickets, le prix total est-il de (\d+) €\s*\?/))) {
      assert.equal(exercise.answer,Number(m[1])*Number(m[2])===Number(m[3])?"Oui":"Non",mode+" : test de proportionnalité incorrect");return;
    }
    if ((m = exercise.prompt.match(/collecte (\d+) kg de papier lundi et (\d+) kg mardi/))) {
      numericAnswer(exercise,(Number(m[1])+Number(m[2]))/5,mode);return;
    }
    if ((m = exercise.prompt.match(/graphique indique (\d+), (\d+) et (\d+) participants/))) {
      const vals=[Number(m[1]),Number(m[2]),Number(m[3])];
      numericAnswer(exercise,Math.max(...vals)-Math.min(...vals),mode);return;
    }
    if ((m = exercise.prompt.match(/(\d+) objets à (\d+) € chacun coûtent (\d+) €/))) {
      assert.equal(exercise.answer,Number(m[1])*Number(m[2])===Number(m[3])?"Oui":"Non",mode+" : détection d'erreur incorrecte");return;
    }
  }
  assert.fail("Consigne non couverte par l'audit sémantique (" + mode + ") : " + exercise.prompt);
}

const semanticModes = new Set([
  "proc_cp_comp", "proc_cp_du", "proc_cp_calc", "proc_cp_comp_suite",
  "proc_cm1_frac_dec", "proc_cm1_calc_div", "proc_cm1_mesures", "proc_cm1_defis", "proc_cm1_geo", "proc_cm1_donnees"
]);
let semanticSamples = 0;
for (const entry of configuredModes) {
  const { profile, subject, subtopic, mode } = entry;
  if (!semanticModes.has(mode)) continue;
  for (const bonus of [false, true]) {
    for (let sample = 0; sample < 500; sample++) {
      const exercise = semanticSandbox.generateProceduralExercise(
        mode, profile, subject, subtopic, bonus, []
      );
      assert.ok(exercise, "Le générateur n'a rien produit pour " + mode);
      auditMathSemantics(mode, exercise);
      semanticSamples++;
    }
  }
}
console.log("Audit sémantique réussi : " + semanticSamples +
  " exercices mathématiques recalculés indépendamment sur 10 ateliers.");



// Contrôle de diversité réelle : diversité des formulations, familles et formats,
// au-delà du simple changement de valeurs numériques.
const dataEntry = configuredModes.find((entry) => entry.mode === "proc_cm1_donnees");
assert.ok(dataEntry, "L'atelier Données et proportionnalité doit être configuré.");
const dataSamples = Array.from({length:600}, () => semanticSandbox.generateProceduralExercise(
  dataEntry.mode,dataEntry.profile,dataEntry.subject,dataEntry.subtopic,false,[]
));
const dataPrompts = new Set(dataSamples.map((exercise) => exercise.prompt));
const dataFamilies = new Set(dataSamples.map((exercise) => exercise.signature.split(":")[1]));
const dataFormats = new Set(dataSamples.map((exercise) => exercise.inputType));
assert.ok(dataPrompts.size >= 300, "L'atelier Données doit générer au moins 300 formulations distinctes sur 600 tirages.");
assert.ok(dataFamilies.size >= 10, "L'atelier Données doit couvrir au moins 10 familles de raisonnement.");
assert.ok(dataFormats.size >= 2, "L'atelier Données doit proposer plusieurs formats de réponse.");
console.log("Diversité Données CM1 : "+dataPrompts.size+" formulations, "+dataFamilies.size+" familles, "+[...dataFormats].join(" / ")+".");

// Phase 5 — audit pédagogique du français et des sciences.
const conjugationData = vm.runInContext("CONJUGATION_DATA", generatorSandbox);
const pronouns = vm.runInContext("SUBJECT_PRONOUNS", generatorSandbox);
const tenseNames = vm.runInContext("TENSE_NAMES", generatorSandbox);
const verbKeys = Object.keys(conjugationData);
assert.equal(verbKeys.length, 20,
  "Le programme annonce 20 verbes : la banque de conjugaison doit en contenir exactement 20.");
assert.deepEqual([...tenseNames], ["présent", "futur", "imparfait"],
  "Les trois temps annoncés doivent être présents.");
assert.deepEqual([...pronouns], ["je", "tu", "il / elle", "nous", "vous", "ils / elles"],
  "Les six personnes doivent être présentes.");

for (const [key, verb] of Object.entries(conjugationData)) {
  assert.ok(verb.infinitive && verb.group, "Fiche de conjugaison incomplète : " + key);
  assert.deepEqual(Object.keys(verb.tenses).sort(), [...tenseNames].sort(),
    "Temps manquant ou inattendu pour " + verb.infinitive);
  for (const tense of tenseNames) {
    assert.deepEqual(Object.keys(verb.tenses[tense]).sort(), [...pronouns].sort(),
      "Personne manquante pour " + verb.infinitive + " au " + tense);
    for (const pronoun of pronouns) {
      const form = verb.tenses[tense][pronoun]?.form;
      assert.ok(typeof form === "string" && form.trim(),
        "Forme conjuguée absente : " + verb.infinitive + " / " + tense + " / " + pronoun);
    }
  }
}

// Repères de référence indépendants pour les formes irrégulières et les difficultés orthographiques.
const conjugationAnchors = [
  ["etre", "présent", "je", "suis"], ["etre", "futur", "nous", "serons"],
  ["etre", "imparfait", "vous", "étiez"], ["avoir", "présent", "ils / elles", "ont"],
  ["avoir", "futur", "je", "aurai"], ["aller", "présent", "ils / elles", "vont"],
  ["aller", "futur", "je", "irai"], ["faire", "présent", "vous", "faites"],
  ["faire", "futur", "je", "ferai"], ["voir", "futur", "je", "verrai"],
  ["prendre", "présent", "ils / elles", "prennent"], ["venir", "présent", "ils / elles", "viennent"],
  ["ecrire", "présent", "nous", "écrivons"], ["manger", "présent", "nous", "mangeons"],
  ["manger", "imparfait", "je", "mangeais"], ["lancer", "présent", "nous", "lançons"],
  ["lancer", "imparfait", "je", "lançais"]
];
for (const [verb, tense, pronoun, expected] of conjugationAnchors) {
  assert.equal(conjugationData[verb]?.tenses?.[tense]?.[pronoun]?.form, expected,
    "Forme de référence incorrecte : " + verb + " / " + tense + " / " + pronoun);
}

// Test exhaustif du générateur : chacune des 324 combinaisons verbe × temps × personne.
generatorSandbox.__conjugationTarget = null;
vm.runInContext(`
  pickRandom = function (items) {
    if (items.length === 20) return __conjugationTarget.verb;
    if (items.length === 3) return __conjugationTarget.tense;
    if (items.length === 6) return __conjugationTarget.pronoun;
    return items[0];
  };
`, generatorSandbox);
let conjugationSamples = 0;
for (const verb of verbKeys) {
  for (const tense of tenseNames) {
    for (const pronoun of pronouns) {
      generatorSandbox.__conjugationTarget = { verb, tense, pronoun };
      const exercise = generatorSandbox.generateProceduralExercise(
        "proc_cm1_conj", "CM1", "francais", "cm1_conjugaison", false, []
      );
      const expected = conjugationData[verb].tenses[tense][pronoun].form;
      const expectedPhrase = pronoun === "je" && /^[aeéèêiouyh]/i.test(expected)
        ? "j'" + expected : pronoun + " " + expected;
      assert.equal(exercise.answer, expectedPhrase,
        "Réponse générée incorrecte : " + verb + " / " + tense + " / " + pronoun);
      assert.ok(exercise.prompt.includes(conjugationData[verb].infinitive) &&
        exercise.prompt.includes(tense) && exercise.prompt.includes(pronoun),
        "Consigne incohérente avec la combinaison demandée.");
      const options = exercise.options.map(String);
      assert.equal(new Set(options).size, options.length,
        "Choix de conjugaison en double : " + verb + " / " + tense + " / " + pronoun);
      assert.equal(options.filter((option) => option === expectedPhrase).length, 1,
        "La bonne réponse doit apparaître une seule fois dans les choix.");
      assert.equal(options.length, 4,
        "Chaque question de conjugaison doit proposer quatre choix distincts.");
      conjugationSamples++;
    }
  }
}
console.log("Audit conjugaison réussi : " + verbKeys.length + " verbes, 3 temps, 6 personnes, " +
  conjugationSamples + " combinaisons générées et contrôlées.");

// Audit de cohérence et d'intégrité de toute la banque éditoriale.
const editorialBank = vm.runInContext("EDITORIAL_BANK", generatorSandbox);
const curriculumData = vm.runInContext("CURRICULUM", generatorSandbox);
const editorialIds = new Set();
const curriculumSubtopics = new Set();
for (const [profile, profileData] of Object.entries(curriculumData)) {
  for (const subject of profileData.subjects) {
    for (const subtopic of subject.subtopics) {
      curriculumSubtopics.add([profile, subject.id, subtopic.id].join("|"));
    }
  }
}
for (const item of editorialBank) {
  assert.ok(item.id && !editorialIds.has(item.id),
    "Identifiant éditorial absent ou dupliqué : " + item.id);
  editorialIds.add(item.id);
  assert.ok(item.prompt?.trim() && item.answer?.trim() && item.explanation?.trim(),
    "Question, réponse ou explication manquante : " + item.id);
  assert.ok(curriculumSubtopics.has([item.profile, item.subject, item.subtopic].join("|")),
    "Question rattachée à un atelier inexistant : " + item.id);
  const labels = (item.options || []).map((option) =>
    option && typeof option === "object" ? String(option.label ?? "") : String(option ?? "")
  );
  assert.ok(labels.length >= 2 && labels.every((label) => label.trim()),
    "Choix absents ou vides : " + item.id);
  const normalized = labels.map((label) => normalizeAnswerValue(label));
  assert.equal(new Set(normalized).size, normalized.length,
    "Choix identiques après normalisation : " + item.id);
  assert.equal(normalized.filter((label) =>
    label === normalizeAnswerValue(item.answer)
  ).length, 1, "La bonne réponse doit apparaître exactement une fois : " + item.id);
}
assert.ok(editorialBank.length >= 40,
  "La banque éditoriale semble avoir perdu une partie importante de ses contenus.");
console.log("Audit éditorial réussi : " + editorialBank.length +
  " questions contrôlées, identifiants uniques, rattachements, explications et choix cohérents.");

// Quelques faits scientifiques de référence, contrôlés séparément de la banque elle-même.
const scienceAnchors = {
  "cp-sci-6": "6 pattes",
  "cp-sci-14": "8 pattes",
  "cp-sci-16": "Le vélo",
  "cp-sci-5": "La Terre tourne",
  "cp-sci-18": "7 jours",
  "cm1-sci-2": "Mercure",
  "cm1-sci-5": "La rotation de la Terre sur elle-même",
  "cm1-sci-6": "Environ 365 jours (1 an)",
  "cm1-sci-7": "Le dioxygène",
  "cm1-sci-9": "Elle réfléchit la lumière du Soleil",
  "cm1-sci-10": "Jupiter",
  "cm1-sci-12": "Le cœur",
  "cm1-sci-13": "Lumière, eau et dioxyde de carbone",
  "cm1-sci-14": "Un séisme",
  "cm1-sci-15": "0 °C",
  "cm1-sci-17": "Le circuit est ouvert et le courant ne peut pas circuler",
  "cm1-sci-19": "L'énergie solaire",
  "cm1-sci-20": "Un mélange hétérogène : l'huile flotte au-dessus de l'eau",
  "cm1-sci-21": "La filtration (avec un filtre)",
  "cm1-sci-22": "Un thermomètre",
  "cm1-sci-24": "La chaîne et les pignons"
};
const editorialById = new Map(editorialBank.map((item) => [item.id, item]));
for (const [id, expectedAnswer] of Object.entries(scienceAnchors)) {
  const item = editorialById.get(id);
  assert.ok(item, "Fait scientifique de référence absent : " + id);
  assert.equal(item.answer, expectedAnswer,
    "Réponse scientifique de référence modifiée ou incorrecte : " + id);
}
console.log("Repères scientifiques réussis : " + Object.keys(scienceAnchors).length +
  " réponses de référence vérifiées. Cela ne remplace pas une relecture experte de chaque formulation.");


// Phase 6 — audit pédagogique étendu du français et des sciences.
const funFactsMatch = html.match(/const FUN_FACTS_BANK = (\[[\s\S]*?\n      \]);/);
assert.ok(funFactsMatch, "La banque de faits complémentaires doit être disponible.");
const funFacts = vm.runInNewContext(funFactsMatch[1]);
const funFactIds = new Set();
for (const fact of funFacts) {
  assert.ok(fact.id && !funFactIds.has(fact.id), "Identifiant de fait absent ou dupliqué : " + fact.id);
  funFactIds.add(fact.id);
  assert.ok(fact.profile && fact.subject && fact.subtopic && fact.text?.trim(),
    "Fait complémentaire incomplet : " + fact.id);
  assert.ok(curriculumSubtopics.has([fact.profile, fact.subject, fact.subtopic].join("|")),
    "Fait complémentaire rattaché à un atelier inexistant : " + fact.id);
}
assert.equal(funFacts.length, 109, "La banque de faits doit conserver ses 109 entrées documentées.");

const syllableReferences = {
  chat:1, bol:1, train:1, fleur:1, main:1, pain:1, loup:1, bus:1, lit:1, mer:1, pont:1, nez:1,
  bateau:2, maison:2, tortue:2, hibou:2, lapin:2, ballon:2, soleil:2, citron:2, robot:2, "fusée":2,
  moto:2, vélo:2, maman:2, papa:2, radis:2, souris:2, canard:2, mouton:2, cochon:2, renard:2,
  poisson:2, dragon:2, crayon:2, cahier:2, bonbon:2, "gâteau":2, nuage:1, "étoile":2,
  papillon:3, cartable:2, "éléphant":3, crocodile:3, chocolat:3, banane:2, tomate:2, carotte:2,
  parapluie:3, escargot:3, "hérisson":3, kangourou:3, camion:2, domino:3, pyjama:3, canapé:3,
  lavabo:3, haricot:3, abricot:3, ananas:3, dinosaure:3, coccinelle:3, sauterelle:3, libellule:3,
  ordinateur:4, "hélicoptère":4, hippopotame:4, rhinocéros:4, bibliothèque:4, télévision:4,
  téléphone:3, marguerite:3
};
generatorSandbox.__syllableIndex = 0;
vm.runInContext("pickRandom = function(items) { return items[__syllableIndex++ % items.length]; };", generatorSandbox);
for (let i = 0; i < Object.keys(syllableReferences).length; i++) {
  const exercise = generatorSandbox.generateProceduralExercise("proc_cp_syll", "CP", "francais", "cp_syllabes", false, []);
  const match = exercise.prompt.match(/« (.+) »/);
  assert.ok(match, "Mot absent de la consigne syllabique.");
  const word = match[1];
  assert.ok(Object.hasOwn(syllableReferences, word), "Mot non audité dans l'atelier syllabes : " + word);
  assert.equal(Number(exercise.answer), syllableReferences[word], "Nombre de syllabes incorrect pour « " + word + " ».");
}
assert.equal(Object.keys(syllableReferences).length, 72, "L'atelier syllabes doit contenir 72 mots vérifiés.");

generatorSandbox.__grammarIndex = 0;
vm.runInContext("pickRandom = function(items) { return items[__grammarIndex++ % items.length]; };", generatorSandbox);
const grammarSamples = [];
for (let i = 0; i < 38; i++) {
  const exercise = generatorSandbox.generateProceduralExercise("proc_cm1_gram", "CM1", "francais", "cm1_grammaire_accords", false, []);
  const labels = exercise.options.map(String);
  assert.equal(new Set(labels).size, labels.length, "Choix de grammaire dupliqués.");
  assert.equal(labels.filter((label) => label === exercise.answer).length, 1, "La réponse de grammaire doit apparaître exactement une fois.");
  assert.ok(exercise.prompt && exercise.explanation, "Consigne ou explication de grammaire manquante.");
  grammarSamples.push(exercise);
}
assert.equal(grammarSamples.filter((x) => x.context === "Accords dans le groupe nominal").length, 8,
  "Les huit exercices d'accords du groupe nominal doivent être accessibles.");

const factById = new Map(funFacts.map((fact) => [fact.id, fact]));
assert.match(factById.get("ff-cm1-f-10").text, /Un même mot peut avoir des natures différentes/);
assert.match(factById.get("ff-cm1-s-11").text, /poumons et aussi par la peau/);
assert.match(factById.get("ff-cm1-s-12").text, /très grande diversité/);
assert.match(factById.get("ff-cm1-s-9").text, /année bissextile/);
const editorialByIdPhase6 = new Map(editorialBank.map((item) => [item.id, item]));
assert.match(editorialByIdPhase6.get("cp-sci-9").explanation, /branchies/);
assert.equal(editorialByIdPhase6.get("cp-sci-10").answer, "De l'herbe et du foin");
assert.match(editorialByIdPhase6.get("cp-sci-13").explanation, /réduit le risque/);
assert.match(editorialByIdPhase6.get("cp-sci-4").prompt, /refroidit suffisamment/);
assert.match(editorialByIdPhase6.get("cp-sci-21").explanation, /moins dense/);
assert.match(editorialByIdPhase6.get("cm1-sci-16").explanation, /même sans ébullition/);
assert.match(editorialByIdPhase6.get("cm1-sci-20").explanation, /moins dense/);
assert.match(editorialByIdPhase6.get("cm1-sci-21").explanation, /sel dissous/);
assert.equal(editorialByIdPhase6.get("cm1-sci-8").explanation,
  "Les champignons et les bactéries décomposent la matière organique ; les vers de terre la fragmentent et la mélangent au sol. Ensemble, ils participent au recyclage de la matière.");

console.log("Phase 6 réussie : " + funFacts.length + " faits complémentaires contrôlés, 72 mots syllabiques vérifiés, 38 exercices de grammaire dont 8 accords du groupe nominal, et explications scientifiques corrigées.");


// Échantillonnage exhaustif des banques à choix multiples CP et CM1.
// Le choix cyclique force chaque entrée de chaque tableau à passer dans le moteur.
const exhaustiveBanks = [
  ["proc_cp_sons", "CP", "francais", "cp_sons_rimes", 30],
  ["proc_cp_sens", "CP", "francais", "cp_lexique_contraires", 30],
  ["proc_cp_genre", "CP", "francais", "cp_genre_phrases", 52],
  ["proc_cm1_homo", "CM1", "francais", "cm1_homophones_sens", 24]
];
for (const [mode, profile, subject, subtopic, count] of exhaustiveBanks) {
  generatorSandbox.__bankIndex = 0;
  vm.runInContext("pickRandom = function(items) { return items[__bankIndex++ % items.length]; };", generatorSandbox);
  for (let i = 0; i < count; i++) {
    const exercise = generatorSandbox.generateProceduralExercise(mode, profile, subject, subtopic, true, []);
    const labels = exercise.options.map((option) =>
      option && typeof option === "object" ? String(option.label) : String(option)
    );
    assert.equal(new Set(labels.map(normalizeAnswerValue)).size, labels.length,
      "Choix dupliqués dans " + mode + " : " + exercise.prompt);
    assert.equal(labels.filter((label) => normalizeAnswerValue(label) === normalizeAnswerValue(exercise.answer)).length, 1,
      "Réponse correcte absente ou répétée dans " + mode + " : " + exercise.prompt);
    assert.ok(exercise.explanation?.trim(), "Explication manquante dans " + mode + ".");
    if (mode === "proc_cp_sons" && exercise.prompt.includes("son [o] au début")) {
      assert.equal(exercise.answer, "autobus", "Le son [o] fermé doit être illustré par « autobus », pas « orange ».");
    }
    if (mode === "proc_cm1_homo" && exercise.prompt.includes("choisir le vélo")) {
      assert.ok(!exercise.prompt.includes("entre le vélo"), "Ne pas employer « entre ... ou » dans la phrase.");
    }
  }
}
console.log("Banques exhaustives réussies : 30 sons, 30 contraires, 52 déterminants et 24 phrases d'homophones.");
 
// Phase 17 — moteur de répétition espacée Leitner.
assert.ok(html.includes("const LEITNER_INTERVAL_DAYS = [1, 2, 4, 7, 21]"),
  "Le moteur Leitner doit définir cinq intervalles espacés.");
assert.ok(html.includes("if (streak >= 2 && box < 5)"),
  "Deux réussites consécutives doivent faire progresser jusqu'à la cinquième boîte.");
assert.ok(html.includes("nextReviewAt: getNextReviewTimestamp(box, now)"),
  "Chaque réponse doit planifier la prochaine révision.");
assert.ok(html.includes("box: Math.max(1, Math.min(5, Number(m.box) || 1))"),
  "Les anciennes données doivent rester compatibles avec les cinq boîtes.");
assert.ok(html.includes("Révisions intelligentes · méthode Leitner") &&
  html.includes("À réviser maintenant") && html.includes("Prochaine révision"),
  "L'espace parents doit présenter les révisions et leur échéance.");
const leitnerStart = html.indexOf("const LEITNER_INTERVAL_DAYS =");
const leitnerEnd = html.indexOf("function recordMastery", leitnerStart);
assert.ok(leitnerStart >= 0 && leitnerEnd > leitnerStart, "Le calculateur d'intervalles Leitner doit être présent.");
const leitnerSandbox = {};
const leitnerValues = vm.runInNewContext(html.slice(leitnerStart, leitnerEnd) +
  "\n({ intervals: LEITNER_INTERVAL_DAYS, next: getNextReviewTimestamp })", leitnerSandbox);
assert.deepEqual(Array.from(leitnerValues.intervals), [1, 2, 4, 7, 21],
  "Les cinq intervalles de révision doivent respecter la progression prévue.");
const reviewBase = 1_800_000_000_000;
[1, 2, 3, 4, 5].forEach((box, index) => {
  assert.equal(leitnerValues.next(box, reviewBase), reviewBase + [1, 2, 4, 7, 21][index] * 86400000,
    "Intervalle incorrect pour la boîte " + box + ".");
});
console.log("Moteur Leitner : cinq boîtes, planification et compatibilité vérifiées.");


// Phase 18 — séance quotidienne transversale et adaptative.
assert.ok(html.includes("function generateSmartSessionExercises(profile, length, bonusActive)"),
  "Le générateur de séance intelligente doit être présent.");
assert.ok(html.includes("const due = mastery.attempts > 0 && (!mastery.nextReviewAt || mastery.nextReviewAt <= now)"),
  "Les révisions échues doivent être prioritaires dans les séances intelligentes.");
assert.ok(html.includes("const fragile = mastery.attempts >= 2 && accuracy < 0.7"),
  "Les notions fragiles doivent être prises en compte dans la sélection.");
assert.ok(html.includes("const otherSubjects = available.filter(function (candidate) { return candidate.subjectId !== previous; })"),
  "La séance doit alterner les matières lorsque plusieurs sont disponibles.");
assert.ok(html.includes("signatures.push(getExerciseSignature(exercise))") && html.includes("selected.add(chosen.key)"),
  "Une séance intelligente doit éviter les doublons et les répétitions de thème.");
assert.ok(html.includes('data-action="quick-smart-session"') && html.includes("startSmartSession(state.activeProfile || \"CP\", 8)"),
  "Le tableau de bord doit proposer une séance quotidienne de huit questions.");
assert.ok(html.includes("Séance du jour terminée") && html.includes("Matières travaillées") && html.includes("subjectStatsHtml"),
  "Le bilan doit détailler les matières et les résultats de la séance.");
assert.ok(html.includes('Boîte \' + escapeHtml(m.box) + \'/5</span>'),
  "Les thèmes doivent afficher les cinq boîtes Leitner comme le suivi Parents.");
assert.ok(html.includes('const maxBox = subj.subtopics.length * 5;'),
  "Le pourcentage de progression doit utiliser les cinq boîtes Leitner.");
console.log("Phase 18 : moteur de séance mixte, priorités adaptatives, anti-doublons et bilan vérifiés.");

 // Phase 19 — tableau de bord parents, statistiques et historique détaillé.
assert.ok(html.includes('results: (Array.isArray(session.results) ? session.results : []).map(function (result)'),
  "L'historique doit conserver le détail des réponses de chaque séance.");
assert.ok(html.includes("Vue des progrès") && html.includes("Évolution des résultats") &&
  html.includes("Résultats par matière") && html.includes("Historique des séances"),
  "L'espace parents doit présenter les indicateurs, tendances, matières et historique.");
assert.ok(html.includes('data-action="filter-parent-profile"') &&
  html.includes('filterButton("CP", "CP")') && html.includes('filterButton("CM1", "CM1")'),
  "Les parents doivent pouvoir filtrer les statistiques par profil CP ou CM1.");
assert.ok(html.includes("durationSeconds") && html.includes("correctFirstTry"),
  "Les durées et scores de premier essai doivent être exploités dans le tableau de bord.");
console.log("Phase 19 : tableau de bord parents et statistiques vérifiés.");
 
// Phase 20 — nouveaux domaines CP/CM1 et philosophie réellement non notée.
const reflectionStart = html.indexOf("const REFLECTION_BANK = [");
const reflectionEnd = html.indexOf("const CREATIVE_BANK = [", reflectionStart);
assert.ok(reflectionStart >= 0 && reflectionEnd > reflectionStart, "La banque de questions philosophiques ouvertes doit être présente.");
const reflectionBank = vm.runInNewContext(html.slice(reflectionStart, reflectionEnd) + "; REFLECTION_BANK;");
assert.ok(reflectionBank.length >= 24, "La philosophie doit proposer des situations de réflexion CP et CM1.");
for (const item of reflectionBank) {
  assert.ok(["CP", "CM1"].includes(item.profile) && item.subject === "philosophie" && item.prompt && item.context &&
    Array.isArray(item.perspectives) && item.perspectives.length >= 3 && item.explanation,
    "Une question philosophique doit contenir une situation adaptée au profil, une question, des pistes et une invitation à argumenter.");
  assert.ok(curriculumSubtopics.has([item.profile, item.subject, item.subtopic].join("|")),
    "Question philosophique rattachée à un thème absent.");
}
assert.ok(reflectionBank.some((item) => item.profile === "CP") && reflectionBank.some((item) => item.profile === "CM1"),
  "La philosophie doit posséder deux banques éditoriales distinctes CP et CM1.");
assert.ok(reflectionBank.filter((item) => item.profile === "CP").every((item) => item.interaction?.type === "scenario"),
  "Les dilemmes CP doivent proposer un choix interactif et des conséquences.");
const requiredSubjects = ["histoire","geographie","philosophie","logique","creativite","medias","relations","sciences_quotidien","culture"];
for (const subjectId of requiredSubjects) {
  assert.ok(curriculumData.CM1.subjects.some((subject) => subject.id === subjectId),
    "Matière CM1 absente : " + subjectId);
}
for (const subjectId of ["histoire","geographie"]) {
  assert.ok(curriculumData.CP.subjects.some((subject) => subject.id === subjectId), "Matière CP absente : " + subjectId);
}
for (const subtopicId of ["cp_hist_temps_naturel","cp_hist_representations","cp_hist_chronologie","cp_geo_ecole","cp_geo_monde"]) {
  assert.ok(curriculumData.CP.subjects.some((subject) => subject.subtopics.some((topic) => topic.id === subtopicId)),
    "Repère CP absent : " + subtopicId);
}
const creativeStart = html.indexOf("const CREATIVE_BANK = [");
const creativeEnd = html.indexOf("// Générateur procédural massivement étoffé", creativeStart);
assert.ok(creativeStart >= 0 && creativeEnd > creativeStart, "La banque de défis créatifs doit être présente.");
const creativeBank = vm.runInNewContext(html.slice(creativeStart, creativeEnd) + "; CREATIVE_BANK;");
for (const profile of ["CP","CM1"]) {
  for (const subject of curriculumData[profile].subjects) {
    for (const topic of subject.subtopics) {
      const hasEditorial = editorialBank.some((item) => item.profile === profile && item.subject === subject.id && item.subtopic === topic.id);
      const hasReflection = reflectionBank.some((item) => item.profile === profile && item.subject === subject.id && item.subtopic === topic.id);
      const hasCreative = creativeBank.some((item) => item.profile === profile && item.subject === subject.id && item.subtopic === topic.id);
      const hasProcedural = String(topic.mode || "").startsWith("proc_");
      assert.ok(hasEditorial || hasReflection || hasCreative || hasProcedural, "Atelier sans contenu : " + profile + " / " + subject.id + " / " + topic.id);
    }
  }
}

assert.ok(creativeBank.length >= 12 && creativeBank.every((item) => item.activityLabel && item.perspectives.length >= 3),
  "La banque créative CM1 doit proposer au moins douze défis guidés avec plusieurs pistes.");
const interactiveActivities = creativeBank.filter((item) => item.interaction);
assert.ok(interactiveActivities.length >= 9, "La banque créative doit proposer au moins neuf activités interactives.");
assert.ok(interactiveActivities.some((item) => item.interaction.type === "sort") &&
  interactiveActivities.some((item) => item.interaction.type === "classify") &&
  interactiveActivities.some((item) => item.interaction.type === "scenario"),
  "Les activités interactives doivent couvrir le classement, le tri et les scénarios à conséquences.");
for (const item of interactiveActivities) {
  const interaction = item.interaction;
  assert.ok(interaction.instruction && item.prompt && item.explanation, "Chaque interaction doit avoir une consigne et une explication.");
  if (interaction.type === "sort") {
    assert.equal(interaction.items.length, interaction.correctOrder.length, "Un tri doit fournir autant de cartes que de positions attendues.");
    assert.deepEqual([...interaction.items].sort(), [...interaction.correctOrder].sort(), "Les cartes d'un tri doivent correspondre à la solution.");
  } else if (interaction.type === "classify") {
    assert.ok(interaction.categories.length >= 2 && interaction.items.every((entry) => interaction.categories.includes(entry.category)),
      "Chaque carte à classer doit avoir une catégorie valide.");
  } else if (interaction.type === "scenario") {
    assert.ok(interaction.options.length >= 2 && interaction.options.every((option) => option.label && option.consequence),
      "Chaque scénario doit proposer plusieurs choix et leurs conséquences.");
  }
}
assert.ok(html.includes("guidedSteps") && html.includes('data-action="guided-next"') &&
  html.includes('data-action="guided-scale"') && html.includes('data-action="guided-adult-help"'),
  "Les activités ouvertes doivent proposer une progression guidée, un curseur et une aide facultative pour l'adulte.");
assert.ok(html.includes("profilePool = EDITORIAL_BANK.filter") &&
  html.includes("candidates = openBank.filter(function (item) { return item.profile === profile; })"),
  "Les banques éditoriales et ouvertes doivent pouvoir élargir leur sélection au profil lorsque le sous-thème est épuisé.");
assert.ok(html.includes("attempt < 500") && html.includes("proceduralChoice") && html.includes("fallbackPool"),
  "Le générateur procédural doit explorer les variantes puis compléter avec la banque éditoriale si nécessaire.");
assert.ok(curriculumData.CM1.subjects.find((subject) => subject.id === "histoire").subtopics.length === 4 &&
  curriculumData.CM1.subjects.find((subject) => subject.id === "geographie").subtopics.length === 4,
  "Histoire et Géographie CM1 doivent suivre les quatre thèmes annuels du programme 2026.");
assert.ok(html.includes('inputType === "reflection"') && html.includes('inputType === "open_activity"') &&
  html.includes('data-action="finish-reflection"') && html.includes("firstTry:null, reflection:s.current.inputType === \"reflection\""),
  "Les réflexions et créations doivent être validées sans réponse juste/fausse ni score.");
assert.ok(html.includes("evaluatedTotal") && html.includes("reflectionCount"),
  "Les réflexions ne doivent pas fausser les statistiques de réussite.");
console.log("Phase 20 : Histoire, Géographie, philosophie ouverte, logique, créativité, médias, émotions, sciences quotidiennes et culture générale vérifiés.");
 
// Phase 24 — parcours distincts, explicites et progressifs pour Philosophie et Créativité.
assert.ok(html.includes('type: "guide"') && html.includes('label: "L’histoire"') &&
  html.includes('label: "Un autre point de vue"') && html.includes('label: "Je réfléchis encore"'),
  "Le parcours philosophie doit guider l'enfant de la situation au recul sur son avis.");
assert.ok(html.includes('label: "La mission"') && html.includes('label: "Je trouve une idée"') &&
  html.includes('label: "Je crée"') && html.includes('label: "J’améliore"') && html.includes('label: "Je présente"'),
  "Le parcours créativité doit aller de la mission à la présentation d'une production.");
assert.ok(html.includes('profile === "CP"') && html.includes('cpMode ?') &&
  html.includes('Tu peux commencer par dessiner') && html.includes('plusieurs points de vue'),
  "Les consignes doivent être adaptées au CP et au CM1.");
assert.ok(html.includes('data-action="guided-hint"') && html.includes('Besoin d’une idée ?') &&
  html.includes('guidedHintVisible = !s.guidedHintVisible'),
  "Chaque étape guidée doit pouvoir révéler puis masquer une piste sans imposer de réponse.");
assert.ok(html.includes('s.guidedHintVisible = false') &&
  html.includes('Une première version simple suffit') &&
  html.includes('Ton avis t’appartient'),
  "Les parcours doivent encourager l'essai, la liberté de réponse et réinitialiser les indices entre étapes.");
assert.ok(html.includes('s.current.inputType !== "reflection"') &&
  html.includes('s.current.inputType !== "open_activity"') &&
  html.includes('finish-reflection'),
  "Les ateliers restent des activités ouvertes, non notées.");
console.log("Phase 24 : parcours Philosophie/Créativité, différenciation CP/CM1, exemples et indices progressifs vérifiés.");

// Phase 25 — ateliers ludiques distincts, banques CP dédiées et choix interactifs non notés.
assert.ok(html.includes('CLUB DES PETITS PHILOSOPHES') && html.includes('LABORATOIRE DES INVENTEURS') &&
  html.includes('workshop-scene-label') && html.includes('workshop-banner'),
  "Les ateliers doivent avoir une identité visuelle et une mise en situation distinctes.");
assert.ok(reflectionBank.filter((item) => item.profile === "CP").length >= 10 &&
  creativeBank.filter((item) => item.profile === "CP").length >= 10 &&
  creativeBank.filter((item) => item.profile === "CM1").length >= 19,
  "Les banques doivent contenir des missions CP et CM1 en nombre suffisant.");
assert.ok(creativeBank.filter((item) => item.profile === "CP").every((item) => item.interaction) &&
  creativeBank.filter((item) => item.profile === "CM1" && item.id.startsWith("crea-cm1-")).every((item) => item.interaction),
  "Les nouvelles missions créatives doivent proposer une manipulation ou un choix interactif.");
assert.ok(html.includes('guidedSteps.splice(isReflection ? 1 : 2, 0, chosen.interaction)'),
  "Les choix interactifs doivent être intégrés à la réflexion comme à la création.");
console.log("Phase 25 : banques CP/CM1, dilemmes interactifs et identité des deux ateliers vérifiés.");





// Phase 27 — ateliers Philosophie/Créativité conservés dans le code mais masqués dans l’expérience enfant.
assert.ok(html.includes('const HIDDEN_SUBJECT_IDS = new Set(["philosophie", "creativite"])'),
  "Les deux ateliers doivent être masqués par un réglage explicite, sans suppression de leurs banques.");
assert.ok(html.includes("prof.subjects.filter(function (subj) { return !HIDDEN_SUBJECT_IDS.has(subj.id); })"),
  "Le tableau de bord enfant ne doit plus afficher Philosophie et Créativité.");
assert.ok(html.includes("if (HIDDEN_SUBJECT_IDS.has(subject.id)) return;"),
  "Les séances intelligentes ne doivent pas sélectionner les ateliers masqués.");
assert.ok(html.includes("const REFLECTION_BANK = [") && html.includes("const CREATIVE_BANK = [") &&
  html.includes("CLUB DES PETITS PHILOSOPHES") && html.includes("LABORATOIRE DES INVENTEURS"),
  "Le code, les banques et les parcours masqués doivent rester disponibles pour une réactivation ultérieure.");
console.log("Phase 27 : masquage réversible des ateliers Philosophie/Créativité vérifié.");

const phase27Questions = editorialBank.filter((item) => item.id.startsWith("p27a-"));
assert.equal(phase27Questions.length, 34, "La première vague Phase 27 doit ajouter 34 questions éditoriales distinctes.");
assert.ok(phase27Questions.every((item) => item.prompt && item.explanation && item.options.length === 4 &&
  item.options.some((option) => (typeof option === "string" ? option : option.label) === item.answer)),
  "Chaque nouvelle question doit avoir une consigne, quatre choix, une réponse présente parmi les choix et une explication.");
assert.ok(phase27Questions.every((item) => ["CP", "CM1"].includes(item.profile) &&
  ["sciences", "histoire", "geographie"].includes(item.subject)),
  "La première vague doit rester dans les matières scolaires ciblées.");
console.log("Phase 27 : 34 nouvelles questions sciences, histoire et géographie vérifiées.");


// Phase 27 : validation exécutée après correction de la séparation de la banque éditoriale.

// Phase 27 : banques enrichies rattachées à EDITORIAL_BANK.


// Phase 28.1 — moteur de missions scénarisées et progression indépendante de Leitner.
const missionCatalogMatch = html.match(/const MISSION_CATALOG = (\[[\s\S]*?\n      \]);/);
assert.ok(missionCatalogMatch, "Le catalogue de missions doit être présent et auditable.");
const missionCatalog = vm.runInNewContext(missionCatalogMatch[1]);
assert.equal(missionCatalog.length, 10, "La première vague doit contenir dix missions.");
for (const profile of ["CP", "CM1"]) {
  const profileMissions = missionCatalog.filter((mission) => mission.profile === profile);
  assert.equal(profileMissions.length, 5, "Chaque profil doit disposer de cinq missions.");
}
assert.equal(new Set(missionCatalog.map((mission) => mission.id)).size, missionCatalog.length,
  "Les identifiants de missions doivent être uniques.");
for (const mission of missionCatalog) {
  assert.ok(mission.title && mission.intro && mission.domains.length >= 2 && mission.steps.length >= 3,
    "Chaque mission doit avoir un scénario, des domaines et au moins trois étapes.");
  assert.ok(new Set(mission.steps.map((step) => step.type)).size >= 2,
    "Chaque mission doit proposer au moins deux types d'interactions.");
  for (const step of mission.steps) {
    assert.ok(step.prompt && step.hint && step.explanation, "Chaque étape doit inclure consigne, indice et explication.");
    if (step.type === "choice") assert.ok(step.options.includes(step.answer), "La réponse d'une étape à choix doit exister parmi les options.");
    else if (step.type === "number") assert.ok(Number.isFinite(Number(step.answer)), "Une étape numérique doit avoir une réponse numérique.");
    else if (step.type === "order") assert.ok(step.items.length === step.answer.length && step.answer.every((item) => step.items.includes(item)),
      "Une étape de classement doit contenir exactement les éléments attendus.");
    else if (step.type === "clue") assert.ok(step.clues.length >= 2 && step.options.includes(step.answer), "Une enquête doit contenir plusieurs indices et une solution proposée.");
    else if (step.type === "experiment") assert.ok(step.hypotheses.length >= 2 && step.result && step.conclusionPrompt && step.options.includes(step.answer), "Une expérience doit relier hypothèse, observation et conclusion.");
    else if (step.type === "scenario") assert.ok(step.options.length >= 2 && step.options.every((option) => option.label && option.consequence), "Un scénario doit présenter plusieurs choix et leurs conséquences.");
    else if (step.type === "build") assert.ok(step.options.length > step.answer.length && step.answer.every((item) => step.options.includes(item)), "Un défi de construction doit proposer des choix et plusieurs éléments attendus.");
    else assert.fail("Type d'interaction de mission inconnu : " + step.type);
  }
}
assert.ok(html.includes('data-action="open-missions"') && html.includes('data-action="start-mission"') &&
  html.includes('data-action="mission-check-choice"') && html.includes('data-action="mission-check-number"') &&
  html.includes('data-action="mission-check-order"') && html.includes('data-action="mission-reveal-clue"') &&
  html.includes('data-action="mission-run-experiment"') && html.includes('data-action="mission-scenario"') &&
  html.includes('data-action="mission-check-build"') && html.includes('data-action="mission-next"'),
  "L'interface doit proposer les interactions classiques et les nouveaux formats d'aventure.");
assert.ok(html.includes("function renderExplorationMap()") && html.includes("Mon carnet des découvertes") &&
  html.includes("discoveryLog: (state.discoveryLog || []).slice(-100)"),
  "La carte d'exploration et le carnet des découvertes doivent être accessibles et sauvegardés.");
assert.ok(html.includes("missionProgress: { CP: {}, CM1: {} }") &&
  html.includes("missionSession: state.missionSession || null") &&
  html.includes("missionProgress: state.missionProgress || { CP: {}, CM1: {} }"),
  "La progression et la reprise des missions doivent être sauvegardées localement.");
assert.ok(html.includes("boîtes de révision") && html.includes("missionCompleted") &&
  html.includes("Missions & découvertes") && html.includes('data-action="parent-propose-mission"') &&
  html.includes("suggestedMissions") && html.includes("Une mission t’attend !"),
  "Les parents doivent suivre les missions, proposer une aventure et laisser Leitner indépendant.");
console.log("Phase 28.1 : 10 missions, deux profils, interactions variées, indices, explications et sauvegarde vérifiés.");


// Phase 29 — navigation enfant simplifiée en trois activités principales.
assert.ok(html.includes('class="activity-hub"') && html.includes('data-action="go-learning"') &&
  html.includes('data-action="open-missions"') && html.includes('data-action="quick-smart-session"'),
  "Le tableau de bord doit présenter trois entrées principales : Apprendre, Explorer et Réviser.");
assert.ok(html.includes("function renderLearningHub()") && html.includes('state.view === "learning"') &&
  html.includes('data-action="go-learning"'),
  "L'entrée Apprendre doit ouvrir un écran dédié aux matières.");
assert.ok(html.includes("Une mission t’attend") && html.includes("activity-progress"),
  "La mission proposée et la progression des aventures doivent rester visibles dans l'accueil.");
console.log("Phase 29 : architecture enfant Apprendre / Explorer / Réviser vérifiée.");

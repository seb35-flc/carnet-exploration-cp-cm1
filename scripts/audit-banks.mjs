import { readFile } from "node:fs/promises";
import vm from "node:vm";

const html = await readFile(new URL("../www/index.html", import.meta.url), "utf8");

function capture(name, pattern) {
  const match = html.match(pattern);
  if (!match) throw new Error("Banque introuvable : " + name);
  return vm.runInNewContext("(" + match[1] + ")", Object.create(null), { timeout: 1000 });
}

const curriculum = capture("CURRICULUM", /const CURRICULUM = (\{[\s\S]*?\n\s*\});/);
const editorial = capture("EDITORIAL_BANK", /const EDITORIAL_BANK = (\[[\s\S]*?\n\s*\]);/);
function captureSequence(name, startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  const end = html.indexOf(endMarker, start);
  if (start < 0 || end <= start) throw new Error("Séquence de banque introuvable : " + name);
  const sandbox = Object.create(null);
  vm.runInNewContext(html.slice(start, end) + "\\nglobalThis.__capturedBank = " + name + ";", sandbox, { timeout: 1000 });
  return sandbox.__capturedBank;
}
const reflections = captureSequence("REFLECTION_BANK", "const REFLECTION_BANK = [", "const CREATIVE_BANK = [");
const creative = captureSequence("CREATIVE_BANK", "const CREATIVE_BANK = [", "// Générateur procédural massivement étoffé");

const dataStart = html.indexOf("const CONJUGATION_DATA =");
const generatorStart = html.indexOf("function generateProceduralExercise(");
const generatorEnd = html.indexOf("\n      function defaultState", generatorStart);
if (dataStart < 0 || generatorStart <= dataStart || generatorEnd <= generatorStart) {
  throw new Error("Impossible d'isoler le moteur de génération procédurale.");
}

let seed = 0x22A0D17;
const sandbox = { Math: Object.create(Math) };
sandbox.Math.random = () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 0x100000000;
};
vm.createContext(sandbox);
vm.runInContext(html.slice(dataStart, generatorStart), sandbox);
vm.runInContext(`
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function pickRandom(items) { return items[Math.floor(Math.random() * items.length)]; }
  function shuffleArray(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  pickFunFact = function () { return ""; };
  ${html.slice(generatorStart, generatorEnd)}
`, sandbox);

const rows = [];
for (const [profile, profileData] of Object.entries(curriculum)) {
  for (const subject of profileData.subjects) {
    for (const topic of subject.subtopics) {
      const filter = (item) => String(item.profile || "").trim().toUpperCase() === profile && String(item.subject || "").trim() === subject.id && String(item.subtopic || "").trim() === topic.id;
      const editorialCount = editorial.filter(filter).length;
      const reflectionCount = reflections.filter(filter).length;
      const creativeCount = creative.filter(filter).length;
      let proceduralUnique = 0;
      if (topic.mode && topic.mode.startsWith("proc_")) {
        const signatures = new Set();
        for (let i = 0; i < 500; i++) {
          const exercise = sandbox.generateProceduralExercise(
            topic.mode, profile, subject.id, topic.id, Boolean(topic.bonus), []
          );
          if (exercise && exercise.prompt && exercise.answer !== undefined) {
            const options = (exercise.options || []).map((option) =>
              option && typeof option === "object" ? option.label : option
            );
            signatures.add(JSON.stringify([exercise.prompt, exercise.answer, options]));
          }
        }
        proceduralUnique = signatures.size;
      }
      const totalStatic = editorialCount + reflectionCount + creativeCount;
      const totalAvailableSampled = totalStatic + proceduralUnique;
      const status = totalAvailableSampled < 8 ? "CRITIQUE" :
        totalAvailableSampled < 10 ? "FAIBLE" :
        totalAvailableSampled < 20 ? "À RENFORCER" : "CORRECT";
      rows.push({
        profile, subject: subject.id, subjectName: subject.name,
        subtopic: topic.id, subtopicName: topic.name,
        mode: topic.mode || "",
        editorial: editorialCount, reflections: reflectionCount, creative: creativeCount,
        proceduralSampleUnique: proceduralUnique,
        sampledTotal: totalAvailableSampled, status
      });
    }
  }
}

const knownKeys = new Set(rows.map((row) => [row.profile, row.subject, row.subtopic].join("|")));
const unmapped = [];
for (const [bankName, bank] of [["editorial", editorial], ["reflections", reflections], ["creative", creative]]) {
  for (const item of bank) {
    const key = [String(item.profile || "").trim().toUpperCase(), String(item.subject || "").trim(), String(item.subtopic || "").trim()].join("|");
    if (!knownKeys.has(key)) unmapped.push({ bank: bankName, id: item.id, key });
  }
}
const allIds = [...editorial, ...reflections, ...creative].map((item) => item.id).filter(Boolean);
const duplicateIds = allIds.filter((id, index) => allIds.indexOf(id) !== index);

const totals = rows.reduce((acc, row) => {
  acc[row.profile] ??= { topics: 0, editorial: 0, reflections: 0, creative: 0, proceduralSampleUnique: 0, critical: 0, weak: 0 };
  const p = acc[row.profile];
  p.topics++;
  p.editorial += row.editorial;
  p.reflections += row.reflections;
  p.creative += row.creative;
  p.proceduralSampleUnique += row.proceduralSampleUnique;
  if (row.status === "CRITIQUE") p.critical++;
  if (row.status === "FAIBLE") p.weak++;
  return acc;
}, {});

console.log("AUDIT DES BANQUES CP / CM1");
console.log("Banques statiques : " + editorial.length + " éditoriales, " +
  reflections.length + " réflexions, " + creative.length + " défis créatifs.");
console.log("Échantillonnage procédural : jusqu'à 500 tirages par sous-thème ; les valeurs indiquent des variantes distinctes observées, pas le nombre mathématique exhaustif.");
console.log(JSON.stringify({ totals, rows, unmapped, duplicateIds }, null, 2));

const critical = rows.filter((row) => row.status === "CRITIQUE");
const weak = rows.filter((row) => row.status === "FAIBLE");
console.log("\nSynthèse : " + critical.length + " sous-thème(s) critique(s), " +
  weak.length + " sous-thème(s) faible(s), sur " + rows.length + " sous-thèmes.");
console.log("Audit : aucun contenu non rattaché ni identifiant dupliqué n'est attendu.");
if (critical.length || unmapped.length || duplicateIds.length) process.exitCode = 1;

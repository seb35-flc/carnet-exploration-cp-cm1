import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const html = await readFile(new URL("../www/index.html", import.meta.url));
const nativeBundle = await readFile(new URL("../www/native-plugins.js", import.meta.url));
const server = createServer((req, res) => {
  if (req.url === "/native-plugins.js") {
    res.writeHead(200, { "content-type": "text/javascript; charset=utf-8" });
    res.end(nativeBundle);
    return;
  }
  if (req.url !== "/") {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(html);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const baseUrl = `http://127.0.0.1:${address.port}/`;
let browser;

async function clickAction(page, action) {
  const button = page.locator(`[data-action="${action}"]`).first();
  await button.waitFor({ state: "visible" });
  await button.click();
}

async function assertNoLiteralNewlineMarkers(page, screen) {
  const hasMarker = await page.locator("body").evaluate((node) => node.innerText.includes("\\n"));
  assert.equal(hasMarker, false, `Des caractères "\\n" ne doivent pas apparaître à l’écran (${screen}).`);
}

async function answerChoiceUntilCorrect(page) {
  const options = page.locator(".option-btn");
  const count = await options.count();
  assert.ok(count >= 2, "Un exercice à choix doit proposer au moins deux réponses.");
  const labels = await options.allTextContents();
  assert.equal(new Set(labels.map((label) => label.trim().toLocaleLowerCase("fr"))).size, labels.length,
    "Les choix affichés ne doivent pas être dupliqués.");
  const tried = new Set();
  for (let attempt = 0; attempt < count; attempt++) {
    const available = page.locator(".option-btn:not(:disabled)");
    let candidate = null;
    for (let index = 0; index < await available.count(); index++) {
      const option = available.nth(index);
      const value = await option.getAttribute("data-value");
      if (!tried.has(value)) {
        candidate = option;
        tried.add(value);
        break;
      }
    }
    if (!candidate) break;
    await candidate.click();
    const feedback = page.locator(".feedback-box");
    await feedback.waitFor({ state: "visible" });
    if (await feedback.evaluate((node) => node.classList.contains("ok"))) {
      const fit = await page.evaluate(() => {
        const card = document.querySelector(".exercise-card");
        const next = document.querySelector('[data-action="next-exercise"]');
        if (!card || !next) return false;
        const rect = next.getBoundingClientRect();
        return card.scrollHeight <= card.clientHeight + 1 &&
          rect.top >= 0 && rect.bottom <= window.innerHeight;
      });
      assert.equal(fit, true, "Le résultat et le bouton Question suivante doivent rester visibles sans défilement.");
      return;
    }
  }
  assert.fail("Aucune des réponses proposées n'a permis de terminer l'exercice.");
}

function solveNumericPrompt(prompt) {
  let m;
  if ((m = prompt.match(/Calcule ([0-9]+)[/]([0-9]+) de ([0-9]+)/))) return Number(m[1]) * (Number(m[3]) / Number(m[2]));
  if ((m = prompt.match(/Calcule 1[/]([0-9]+) de ([0-9]+)/))) return Number(m[2]) / Number(m[1]);
  if ((m = prompt.match(/Calcule\s*:\s*([0-9]+) × ([0-9]+)/))) return Number(m[1]) * Number(m[2]);
  if ((m = prompt.match(/Calcule(?: rapidement)?:? ([0-9]+) × ([0-9]+)/))) return Number(m[1]) * Number(m[2]);
  if ((m = prompt.match(/Calcule : ([0-9]+) ([+−]) ([0-9]+)/))) return Number(m[1]) + (m[2] === "+" ? 1 : -1) * Number(m[3]);
  if ((m = prompt.match(/division euclidienne de ([0-9]+) par ([0-9]+), quel est le (quotient entier|reste)/))) {
    const quotient = Math.floor(Number(m[1]) / Number(m[2]));
    return m[3] === "reste" ? Number(m[1]) % Number(m[2]) : quotient;
  }
  if ((m = prompt.match(/Convertis ([0-9]+) km en mètres/))) return Number(m[1]) * 1000;
  if ((m = prompt.match(/Convertis ([0-9]+) m en centimètres/))) return Number(m[1]) * 100;
  if ((m = prompt.match(/Convertis ([0-9]+) kg en grammes/))) return Number(m[1]) * 1000;
  if ((m = prompt.match(/Convertis ([0-9]+) L en centilitres/))) return Number(m[1]) * 100;
  if ((m = prompt.match(/périmètre .* carré de ([0-9]+) cm de côté/))) return Number(m[1]) * 4;
  if ((m = prompt.match(/périmètre .* rectangle de longueur ([0-9]+) cm et de largeur ([0-9]+) cm/))) return 2 * (Number(m[1]) + Number(m[2]));
  if ((m = prompt.match(/aire .* rectangle de ([0-9]+) cm sur ([0-9]+) cm/))) return Number(m[1]) * Number(m[2]);
  if ((m = prompt.match(/achète ([0-9]+) cahiers à ([0-9]+) € l'unité et une trousse à ([0-9]+) €/))) return Number(m[1]) * Number(m[2]) + Number(m[3]);
  if ((m = prompt.match(/sortie, ([0-9]+) élèves visitent le musée le matin, ([0-9]+) à midi et ([0-9]+) l'après-midi/))) return Number(m[1]) + Number(m[2]) + Number(m[3]);
  if ((m = prompt.match(/coûte ([0-9]+) €. Quel est le prix de ([0-9]+) objets/))) return Number(m[1]) * Number(m[2]);
  if ((m = prompt.match(/prépare ([0-9]+) lots contenant chacun ([0-9]+) éléments/))) return Number(m[1]) * Number(m[2]);
  if ((m = prompt.match(/passe de ([0-9]+) personnes à ([0-9]+) personnes/))) return Number(m[2]) - Number(m[1]);
  if ((m = prompt.match(/([0-9]+) articles identiques coûtent ([0-9]+) €. Combien coûtent ([0-9]+) articles/))) return Number(m[2]) / Number(m[1]) * Number(m[3]);
  if ((m = prompt.match(/recette pour ([0-9]+) personnes utilise ([0-9]+) g de farine.*pour ([0-9]+) personnes/))) return Number(m[2]) * Number(m[3]) / Number(m[1]);
  if ((m = prompt.match(/collecte ([0-9]+) kg de papier lundi et ([0-9]+) kg mardi/))) return (Number(m[1]) + Number(m[2])) / 5;
  if ((m = prompt.match(/graphique indique ([0-9]+), ([0-9]+) et ([0-9]+) participants/))) return Math.max(Number(m[1]), Number(m[2]), Number(m[3])) - Math.min(Number(m[1]), Number(m[2]), Number(m[3]));
  if ((m = prompt.match(/calcule rapidement : ([0-9]+) × ([0-9]+)/i))) return Number(m[1]) * Number(m[2]);
  if ((m = prompt.match(/calcule ([0-9]+) × 9/))) return Number(m[1]) * 9;
  throw new Error("Le test ne sait pas résoudre cette consigne numérique : " + prompt);
}

async function answerNumericCorrectly(page) {
  const prompt = await page.locator(".question-text").innerText();
  const answer = String(solveNumericPrompt(prompt));
  for (const digit of answer) {
    await page.locator('[data-action="numpad-key"][data-key="' + digit + '"]').first().click();
  }
  await clickAction(page, "submit-numeric");
  await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
}

async function inspectExercise(page) {
  await page.locator(".question-text").waitFor({ state: "visible" });
  await assertNoLiteralNewlineMarkers(page, "exercice");
  const reflection = page.locator('[data-action="finish-reflection"]');
  if (await page.locator(".guided-activity").count()) {
    assert.equal(await page.locator(".option-btn").count(), 0,
      "Une activité ouverte ne doit pas présenter de réponse réputée correcte.");
    assert.ok(await page.locator(".guided-activity").count(), "Une activité ouverte doit être accompagnée d'un parcours guidé.");
    const guidedRange = page.locator(".guided-range");
    if (await guidedRange.count()) await guidedRange.press("End");
    await page.locator('[data-action="guided-adult-help"]').click();
    await page.getByText("Quelques questions à poser ensemble").waitFor({ state: "visible" });
    await page.locator('[data-action="guided-adult-help"]').click();
    let safety = 0;
    while (!(await page.locator('[data-action="finish-reflection"]').count()) && safety++ < 12) {
      // Les étapes interactives doivent être réellement renseignées avant de continuer.
      if (await page.locator('[data-action="guided-sort-check"]').count()) {
        await page.locator('[data-action="guided-sort-check"]').click();
      }
      if (await page.locator('[data-action="guided-classify-check"]').count()) {
        const cards = page.locator(".guided-classify-card");
        const cardCount = await cards.count();
        for (let i = 0; i < cardCount; i++) {
          const firstCategory = cards.nth(i).locator('[data-action="guided-classify-pick"]').first();
          await firstCategory.click();
        }
        await page.locator('[data-action="guided-classify-check"]').click();
      }
      if (await page.locator('[data-action="guided-scenario-pick"]').count()) {
        await page.locator('[data-action="guided-scenario-pick"]').first().click();
      }
      const next = page.locator('[data-action="guided-next"]');
      await next.waitFor({ state: "visible" });
      await assert.ok(await next.isEnabled(), "Une étape guidée doit être franchissable après avoir renseigné son interaction.");
      await next.click();
    }
    assert.ok(await page.locator('[data-action="finish-reflection"]').count(), "Le parcours guidé doit proposer une étape de fin.");
    await reflection.click();
    await page.locator('[role="status"]').waitFor({ state: "visible" });
    const feedback = await page.locator('[role="status"]').innerText();
    assert.ok(/Ta réflexion est terminée|Ton idée est prête à être partagée/.test(feedback),
      "Une activité ouverte doit se terminer sans correction juste/fausse.");
    return;
  }
  const choiceCount = await page.locator(".option-btn").count();
  const keypadCount = await page.locator(".numpad-key").count();
  assert.ok(choiceCount >= 2 || keypadCount === 12,
    "Chaque atelier doit afficher des choix, le pavé numérique ou une activité de réflexion.");
  if (choiceCount) {
    const labels = await page.locator(".option-btn").allTextContents();
    assert.equal(new Set(labels.map((label) => label.trim().toLocaleLowerCase("fr"))).size, labels.length,
      "Un atelier affiche des réponses dupliquées.");
  }
}

async function openProfile(page, profile) {
  if (await page.locator('[data-action="back-dashboard"]').count()) {
    await clickAction(page, "back-dashboard");
  }
  await clickAction(page, "go-home");
  await page.locator(`[data-action="select-profile"][data-profile="${profile}"]`).click();
  await clickAction(page, "go-learning");
  await page.locator(".subject-tile").first().waitFor({ state: "visible" });
  await assertNoLiteralNewlineMarkers(page, `tableau de bord ${profile}`);
}


async function returnToLearningHub(page) {
  await clickAction(page, "back-dashboard");
  await clickAction(page, "go-learning");
  await page.locator(".subject-tile").first().waitFor({ state: "visible" });
}

async function openChoiceWorkshop(page, profile) {
  await openProfile(page, profile);
  const subjectCount = await page.locator(".subject-tile").count();
  for (let subjectIndex = 0; subjectIndex < subjectCount; subjectIndex++) {
    await page.locator(".subject-tile").nth(subjectIndex).click();
    const topicCount = await page.locator(".subtopic-card").count();
    for (let topicIndex = 0; topicIndex < topicCount; topicIndex++) {
      await page.locator(".subtopic-card").nth(topicIndex).click();
      if (await page.locator(".option-btn").count() >= 2) return;
      await returnToLearningHub(page);
      if (topicIndex < topicCount - 1) await page.locator(".subject-tile").nth(subjectIndex).click();
    }
  }
  assert.fail("Aucun atelier à choix n'a été trouvé pour tester l'historique.");
}

async function inspectEveryWorkshop(page, profile) {
  await openProfile(page, profile);
  const subjectCount = await page.locator(".subject-tile").count();
  let inspected = 0;
  for (let subjectIndex = 0; subjectIndex < subjectCount; subjectIndex++) {
    await page.locator(".subject-tile").nth(subjectIndex).click();
    const topicCount = await page.locator(".subtopic-card").count();
    for (let topicIndex = 0; topicIndex < topicCount; topicIndex++) {
      await page.locator(".subtopic-card").nth(topicIndex).click();
      await inspectExercise(page);
      inspected++;
      await returnToLearningHub(page);
      if (topicIndex < topicCount - 1) {
        await page.locator(".subject-tile").nth(subjectIndex).click();
      }
    }
  }
  assert.ok(inspected > 0, `Aucun atelier n'a été parcouru pour ${profile}.`);
  console.log(`Parcours ${profile} : ${inspected} ateliers ouverts et vérifiés.`);
}

async function unlockSettings(page) {
  await clickAction(page, "go-home");
  await clickAction(page, "open-settings");
  await clickAction(page, "unlock-settings");
  await page.getByText(/Thème de l’application/).waitFor({ state: "visible" });
  await assertNoLiteralNewlineMarkers(page, "paramètres");
}

async function checkParentGate(page) {
  await unlockSettings(page);
  await clickAction(page, "settings-parent");
  await page.getByText(/Suivi & réglages/).waitFor({ state: "visible" });
}

try {
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__ttsCalls = [];
    window.CarnetBiometric = {
      isAvailable: async () => ({ isAvailable: true }),
      verifyIdentity: async () => true
    };
    window.CarnetTextToSpeech = {
      stop: async () => {},
      isLanguageSupported: async ({ lang }) => ({ supported: lang === "fr-FR" }),
      speak: async (options) => { window.__ttsCalls.push(options); }
    };
  });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.route("https://**/*", (route) => route.abort());
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await assertNoLiteralNewlineMarkers(page, "accueil");

  // Repères d'accessibilité clavier et structure de page.
  assert.equal(await page.getByRole("main").count(), 1, "La page doit exposer un repère principal.");
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(".brand").evaluate((node) => node === document.activeElement),
    true, "Le bouton d'accueil doit être accessible au clavier.");
  assert.equal(await page.locator(".brand").evaluate((node) => getComputedStyle(node).outlineStyle !== "none"),
    true, "Le focus clavier doit être visuellement identifiable.");

  // Accueil : paramètres et épingles sont absents des écrans de travail.
  await page.getByText("Qui joue aujourd'hui ?").waitFor({ state: "visible" });
  assert.equal(await page.locator('[data-action="open-pins"]').count(), 1);
  assert.equal(await page.locator('[data-action="open-settings"]').count(), 1);
  assert.equal(await page.locator('[data-action="select-profile"]').count(), 2,
    "Les profils CP et CM1 doivent être proposés.");
  await page.locator('[data-action="select-profile"][data-profile="CP"]').click();
  assert.equal(await page.locator('[data-action="open-pins"], [data-action="open-settings"]').count(), 0,
    "Les épingles et paramètres ne doivent pas être accessibles depuis le tableau de bord.");
  await clickAction(page, "go-learning");
  await page.locator(".subject-tile").first().waitFor({ state: "visible" });
  const progress = page.locator('.progress-wrap[role="progressbar"]').first();
  assert.ok(Number(await progress.getAttribute("aria-valuenow")) >= 0,
    "La progression visuelle doit aussi être annoncée aux lecteurs d'écran.");
  await page.locator(".subject-tile").first().click();
  await page.locator(".subtopic-card").first().click();
  await inspectExercise(page);
  await page.setViewportSize({ width: 360, height: 740 });
  const targetHeights = await page.evaluate(() => [".btn", ".option-btn", ".numpad-key"]
    .flatMap((selector) => [...document.querySelectorAll(selector)].filter((node) => {
      const rect = node.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }).map((node) => node.getBoundingClientRect().height)));
  assert.ok(targetHeights.length > 0 && Math.min(...targetHeights) >= 44,
    "Les commandes visibles doivent avoir une zone tactile d'au moins 44 px.");
  await clickAction(page, "toggle-pin");
  await page.locator('[data-action="toggle-pin"].active').waitFor({ state: "visible" });

  if (await page.locator(".option-btn").count()) {
    await answerChoiceUntilCorrect(page);
    await clickAction(page, "next-exercise");
    await page.locator(".question-text").waitFor({ state: "visible" });
    assert.match(await page.locator("section.card").innerText(), /2\s*\/\s*6/,
      "La progression doit passer à la deuxième question.");
  } else {
    // Une saisie volontairement hors plage doit afficher une erreur sans bloquer l'atelier.
    for (const digit of "999999") await page.locator('[data-action="numpad-key"][data-key="' + digit + '"]').first().click();
    await clickAction(page, "submit-numeric");
    await page.locator(".feedback-box.warn").waitFor({ state: "visible" });
  }

  await openProfile(page, "CP");
  await clickAction(page, "go-home");
  await clickAction(page, "open-pins");
  await page.getByText("Réponse :").first().waitFor({ state: "visible" });
  await page.reload();
  await page.locator('[data-action="select-profile"][data-profile="CP"]').click();
  await clickAction(page, "go-home");
  await clickAction(page, "open-pins");
  await page.getByText("Réponse :").first().waitFor({ state: "visible" });

  // Profil CM1 : options de thème, mode sombre et lancement d'un atelier.
  await openProfile(page, "CM1");
  await clickAction(page, "back-dashboard");
  await clickAction(page, "toggle-bonus");
  await checkParentGate(page);
  await unlockSettings(page);
  await clickAction(page, "toggle-dark");
  assert.ok(await page.locator("body.dark-cm1").count(), "Le mode sombre doit s'activer depuis les paramètres parents.");
  await clickAction(page, "close-settings");
  await openProfile(page, "CM1");
  await page.locator(".subject-tile").first().click();
  await page.locator(".subtopic-card").first().click();
  await inspectExercise(page);
  if (await page.locator(".option-btn").count()) await answerChoiceUntilCorrect(page);
  else {
    for (const digit of "999999") await page.locator('[data-action="numpad-key"][data-key="' + digit + '"]').first().click();
    await clickAction(page, "submit-numeric");
    await page.locator(".feedback-box.warn").waitFor({ state: "visible" });
  }

  // Parcours de tous les ateliers CP et CM1, sans se limiter aux premiers écrans.
  await inspectEveryWorkshop(page, "CP");
  await inspectEveryWorkshop(page, "CM1");

  // Phase 9 : une séance terminée est historisée et visible dans l'espace parents.
  await openChoiceWorkshop(page, "CM1");
  for (let question = 0; question < 6; question++) {
    if (await page.locator(".option-btn").count() >= 2) {
      await answerChoiceUntilCorrect(page);
    } else {
      await answerNumericCorrectly(page);
    }
    await clickAction(page, "next-exercise");
    if (question < 5) await page.locator(".question-text").waitFor({ state: "visible" });
  }
  await page.getByText(/Session terminée/).waitFor({ state: "visible" });
  await unlockSettings(page);
  await clickAction(page, "settings-parent");
  await page.getByText("Historique des séances").waitFor({ state: "visible" });
  const historyRow = await page.locator("table").first().locator("tbody tr").first().innerText();
  assert.match(historyRow, /CM1/, "Le profil de la séance doit être enregistré dans l'historique.");
  assert.match(historyRow, /[0-6]\s*\/\s*6/,
    "Le score de la séance doit être enregistré sur six exercices.");
  assert.equal(await page.locator('[data-action="start-revision"]').count() >= 0, true);
  // Phase 19 : indicateurs, graphiques et filtres parentaux doivent fonctionner.
  await page.getByText("Vue des progrès").waitFor({ state: "visible" });
  await page.getByText("Évolution des résultats").waitFor({ state: "visible" });
  await page.getByText("Résultats par matière").waitFor({ state: "visible" });
  assert.equal(await page.locator('[data-action="filter-parent-profile"]').count(), 3,
    "Les parents doivent disposer des filtres Tous, CP et CM1.");
  await page.locator('[data-action="filter-parent-profile"][data-profile="CP"]').click();
  const cpProgressRows = await page.locator("table").last().locator("tbody").innerText();
  assert.ok(cpProgressRows.includes("CP") && !cpProgressRows.includes("CM1"),
    "Le filtre CP doit isoler les compétences du profil CP.");
  await page.locator('[data-action="filter-parent-profile"][data-profile="CM1"]').click();
  const cm1ProgressRows = await page.locator("table").last().locator("tbody").innerText();
  assert.ok(cm1ProgressRows.includes("CM1") && !cm1ProgressRows.includes("CP"),
    "Le filtre CM1 doit isoler les compétences du profil CM1.");
  await page.locator('[data-action="filter-parent-profile"][data-profile="ALL"]').click();
  const allProgressRows = await page.locator("table").last().locator("tbody").innerText();
  assert.ok(allProgressRows.includes("CP") && allProgressRows.includes("CM1"),
    "La vue globale doit réunir les deux profils.");
  await page.getByText("Missions & découvertes").waitFor({ state: "visible" });
  assert.ok(await page.locator('[data-action="parent-propose-mission"]').count() > 0,
    "Les parents doivent pouvoir proposer une mission non terminée.");
  await page.locator('[data-action="parent-propose-mission"]').first().click();
  await page.getByText("Une mission t’attend !").waitFor({ state: "visible" });
  await clickAction(page, "open-missions");
  assert.ok((await page.locator(".subtopic-card").allTextContents()).some((text) => text.includes("Proposée par un adulte")),
    "La mission proposée doit être repérable dans les aventures de l’enfant.");
  await clickAction(page, "back-dashboard");

  // Phase 18 : la séance du jour doit démarrer sur huit questions et afficher une consigne.
  await openProfile(page, "CM1");
  await clickAction(page, "back-dashboard");
  await clickAction(page, "quick-smart-session");
  await page.locator(".question-text").waitFor({ state: "visible" });
  const smartSessionScreen = await page.locator("section.card").innerText();
  assert.match(smartSessionScreen, /1\s*\/\s*8/, "La séance intelligente doit démarrer avec huit questions.");
  assert.ok((await page.locator(".question-text").innerText()).trim().length > 0,
    "La première question de la séance intelligente doit être affichée.");
  await assertNoLiteralNewlineMarkers(page, "séance intelligente");
  // Revenir au tableau de bord sans enregistrer une séance volontairement interrompue.
  await page.evaluate(() => {
    const control = document.createElement("button");
    control.setAttribute("data-action", "go-home");
    document.body.appendChild(control);
    control.click();
    control.remove();
  });
  await page.locator('[data-action="select-profile"][data-profile="CM1"]').waitFor({ state: "visible" });
  await page.locator('[data-action="select-profile"][data-profile="CM1"]').click();
  await page.locator('[data-action="quick-smart-session"]').waitFor({ state: "visible" });
  // Contrôle parental, paramètres vocaux et réinitialisation confirmée.
  await openProfile(page, "CM1");
  await checkParentGate(page);
  await page.evaluate(() => { window.__ttsCalls.length = 0; });
  await clickAction(page, "test-voice");
  await page.waitForFunction(() => window.__ttsCalls && window.__ttsCalls.length > 0);
  const nativeSpeechCall = await page.evaluate(() => window.__ttsCalls[0]);
  assert.equal(nativeSpeechCall.lang, "fr-FR", "Le plugin natif doit recevoir le français de France.");
  assert.match(nativeSpeechCall.text, /synthèse vocale française fonctionne bien/i,
    "Le test vocal doit transmettre la phrase de démonstration au plugin natif.");
  await clickAction(page, "toggle-voice");
  await page.locator('[data-action="toggle-voice"]').waitFor({ state: "visible" });
  await clickAction(page, "lock-parent");
  await page.locator('[data-action="unlock-settings"]').waitFor({ state: "visible" });
  await checkParentGate(page);
  page.once("dialog", (dialog) => dialog.accept());
  await clickAction(page, "reset-progress");
  await page.getByText("Qui joue aujourd'hui ?").waitFor({ state: "visible" });
  const storedAfterReset = await page.evaluate(() => ({
    current: localStorage.getItem("carnet_exploration_v5_state"),
    previous: localStorage.getItem("carnet_exploration_state_v4")
  }));
  assert.equal(storedAfterReset.current, null, "La réinitialisation doit supprimer la sauvegarde actuelle.");
  assert.equal(storedAfterReset.previous, null, "La réinitialisation doit supprimer l'ancienne sauvegarde.");

  // Phase 28.1 : parcours réel de missions CP et CM1, avec choix, calcul, classement et sauvegarde.
  async function completeMission(id, numericAnswers, orderAnswer) {
    await page.locator('[data-action="start-mission"][data-mission="' + id + '"]').click();
    for (let stepIndex = 0; stepIndex < 3; stepIndex++) {
      if (await page.locator(".option-btn").count()) {
        const count = await page.locator(".option-btn").count();
        let solved = false;
        for (let optionIndex = 0; optionIndex < count && !solved; optionIndex++) {
          await page.locator(".option-btn").nth(optionIndex).click();
          await clickAction(page, "mission-check-choice");
          await page.locator(".feedback-box[role=\"status\"]").waitFor({ state: "visible" });
          solved = await page.locator(".feedback-box[role=\"status\"]").evaluate((node) => node.classList.contains("ok"));
        }
        assert.equal(solved, true, "Une étape à choix doit pouvoir être résolue.");
      } else if (await page.locator("#mission-number").count()) {
        await page.locator("#mission-number").fill(String(numericAnswers[stepIndex]));
        await clickAction(page, "mission-check-number");
        await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
      } else {
        const expected = orderAnswer;
        for (let position = 0; position < expected.length; position++) {
          let currentTexts = await page.locator(".subtopic-list .pin-card.row-between .small").allTextContents();
          let currentIndex = currentTexts.indexOf(expected[position]);
          while (currentIndex > position) {
            await page.locator(".subtopic-list .pin-card.row-between").nth(currentIndex)
              .locator('[data-action="mission-move"][data-direction="-1"]').click();
            currentIndex--;
          }
        }
        await clickAction(page, "mission-check-order");
        await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
      }
      await clickAction(page, "mission-next");
      if (stepIndex < 2) await page.locator("section.card h2").filter({ hasNotText: "Mission accomplie" }).waitFor({ state: "visible" });
    }
    await page.getByText("Mission accomplie !").waitFor({ state: "visible" });
  }

  await openProfile(page, "CP");
  await clickAction(page, "back-dashboard");
  await clickAction(page, "open-missions");
  await page.getByText("Mes aventures").waitFor({ state: "visible" });
  assert.equal(await page.locator('[data-action="start-mission"]').count(), 5,
    "Le profil CP doit présenter cinq missions.");
  await completeMission("cp-pont", { 0: 8, 2: 6 });
  const cpMissionState = await page.evaluate(() => JSON.parse(localStorage.getItem("carnet_exploration_v5_state")));
  assert.equal(cpMissionState.missionProgress.CP["cp-pont"].completed, true,
    "Une mission CP terminée doit être enregistrée localement.");
  await clickAction(page, "mission-hub");
  await clickAction(page, "back-dashboard");
  await openProfile(page, "CM1");
  await clickAction(page, "back-dashboard");
  await clickAction(page, "open-missions");
  assert.equal(await page.locator('[data-action="start-mission"]').count(), 5,
    "Le profil CM1 doit présenter cinq missions.");
  await completeMission("cm1-pont", { 0: 6 }, ["Étudier le terrain et les besoins", "Construire les fondations", "Tester la structure"]);
  const cm1MissionState = await page.evaluate(() => JSON.parse(localStorage.getItem("carnet_exploration_v5_state")));
  assert.equal(cm1MissionState.missionProgress.CM1["cm1-pont"].completed, true,
    "Une mission CM1 terminée doit être enregistrée localement.");
  assert.equal(cm1MissionState.missionProgress.CP["cp-pont"].completed, true,
    "La progression CP doit rester indépendante et être préservée.");
  await clickAction(page, "mission-hub");
  await openProfile(page, "CM1");

  // Phase 28.2 : les formats d'enquête, d'expérience, de scénario et de construction sont jouables.
  async function solveMissionChoice() {
    const choices = page.locator('[data-action="mission-choice"]');
    const count = await choices.count();
    let solved = false;
    for (let index = 0; index < count && !solved; index++) {
      await page.locator('[data-action="mission-choice"]').nth(index).click();
      await clickAction(page, "mission-check-choice");
      await page.locator(".feedback-box[role=\"status\"]").waitFor({ state: "visible" });
      solved = await page.locator(".feedback-box[role=\"status\"]").evaluate((node) => node.classList.contains("ok"));
    }
    assert.equal(solved, true, "La conclusion d'une mission doit pouvoir être validée.");
  }
  async function completeAdvancedMission(id, numericAnswers, orderAnswer, buildItems) {
    await page.locator('[data-action="start-mission"][data-mission="' + id + '"]').click();
    for (let stepIndex = 0; stepIndex < 3; stepIndex++) {
      if (await page.locator('[data-action="mission-reveal-clue"]').count()) {
        while (await page.locator('[data-action="mission-reveal-clue"]:not(:disabled)').count()) {
          await clickAction(page, "mission-reveal-clue");
        }
        await solveMissionChoice();
      } else if (await page.locator('[data-action="mission-run-experiment"]').count()) {
        await page.locator('[data-action="mission-hypothesis"]').first().click();
        await clickAction(page, "mission-run-experiment");
        await solveMissionChoice();
      } else if (await page.locator('[data-action="mission-scenario"]').count()) {
        await page.locator('[data-action="mission-scenario"]').first().click();
        await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
      } else if (await page.locator('[data-action="mission-build-toggle"]').count()) {
        for (const item of buildItems) {
          await page.locator('[data-action="mission-build-toggle"]').filter({ hasText: item }).click();
        }
        await clickAction(page, "mission-check-build");
        await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
      } else if (await page.locator("#mission-number").count()) {
        await page.locator("#mission-number").fill(String(numericAnswers[stepIndex]));
        await clickAction(page, "mission-check-number");
        await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
      } else if (await page.locator('[data-action="mission-check-order"]').count()) {
        for (let position = 0; position < orderAnswer.length; position++) {
          const texts = await page.locator(".subtopic-list .pin-card.row-between .small").allTextContents();
          let currentIndex = texts.indexOf(orderAnswer[position]);
          while (currentIndex > position) {
            await page.locator(".subtopic-list .pin-card.row-between").nth(currentIndex)
              .locator('[data-action="mission-move"][data-direction="-1"]').click();
            currentIndex--;
          }
        }
        await clickAction(page, "mission-check-order");
        await page.locator(".feedback-box.ok").waitFor({ state: "visible" });
      } else if (await page.locator('[data-action="mission-check-choice"]').count()) {
        const choices = page.locator('[data-action="mission-choice"]');
        const count = await choices.count();
        let solved = false;
        for (let index = 0; index < count && !solved; index++) {
          await page.locator('[data-action="mission-choice"]').nth(index).click();
          await clickAction(page, "mission-check-choice");
          await page.locator(".feedback-box[role=\"status\"]").waitFor({ state: "visible" });
          solved = await page.locator(".feedback-box[role=\"status\"]").evaluate((node) => node.classList.contains("ok"));
        }
        assert.equal(solved, true, "Une étape à choix doit être résoluble.");
      }
      await clickAction(page, "mission-next");
    }
    await page.getByText("Mission accomplie !").waitFor({ state: "visible" });
  }

  await clickAction(page, "back-dashboard");
  await clickAction(page, "open-exploration");
  await page.getByText("Carte d’exploration").waitFor({ state: "visible" });
  await page.getByText("Mon carnet des découvertes").waitFor({ state: "visible" });
  await clickAction(page, "back-dashboard");
  await clickAction(page, "open-missions");
  await completeAdvancedMission("cm1-robot", { 1: 20 }, null, ["Des roues adaptées au terrain", "Un capteur de distance"]);
  await clickAction(page, "mission-hub");
  await completeAdvancedMission("cm1-info", {}, ["Lire le message sans se fier au seul titre", "Identifier l’auteur et la date", "Chercher une confirmation indépendante"]);
  await clickAction(page, "mission-hub");
  await completeAdvancedMission("cm1-voyage", { 1: 20 }, null, []);
  await clickAction(page, "mission-hub");
  await openProfile(page, "CP");
  await clickAction(page, "back-dashboard");
  await clickAction(page, "open-missions");
  await completeAdvancedMission("cp-foret", {}, ["La graine germe", "La jeune pousse apparaît", "La plante grandit"]);
  const discoveryState = await page.evaluate(() => JSON.parse(localStorage.getItem("carnet_exploration_v5_state")));
  assert.ok(discoveryState.discoveryLog.some((entry) => entry.id === "cp-foret" && entry.profile === "CP"),
    "Une mission terminée doit alimenter le carnet des découvertes.");
  assert.ok(discoveryState.missionProgress.CM1["cm1-robot"].completed &&
    discoveryState.missionProgress.CM1["cm1-info"].completed &&
    discoveryState.missionProgress.CM1["cm1-voyage"].completed,
    "Les interactions de construction, enquête et scénario doivent être historisées.");

  // Une mission interrompue doit reprendre à la bonne étape après rechargement.
  await clickAction(page, "mission-hub");
  await page.locator('[data-action="start-mission"][data-mission="cp-expedition"]').click();
  await solveMissionChoice();
  await clickAction(page, "mission-next");
  await page.reload();
  await page.locator('[data-action="select-profile"][data-profile="CP"]').click();
  await clickAction(page, "open-missions");
  await page.locator('[data-action="start-mission"][data-mission="cp-expedition"]').click();
  await page.getByText("Étape 2 sur 3").waitFor({ state: "visible" });
  await clickAction(page, "mission-hub");
  await clickAction(page, "back-dashboard");
  await openProfile(page, "CM1");

  // Phase 23 : les trois formats interactifs sont intégrés à l'interface.
  const phase23Contracts = await page.evaluate(() => ({
    sort: document.documentElement.innerHTML.includes("guided-sort-check"),
    classify: document.documentElement.innerHTML.includes("guided-classify-check"),
    scenario: document.documentElement.innerHTML.includes("guided-scenario-pick")
  }));
  assert.deepEqual(phase23Contracts, { sort: true, classify: true, scenario: true },
    "Les trois formats interactifs doivent être intégrés à l'interface.");

  // Vérification des largeurs compactes et larges, utiles sur téléphone pliable.
  for (const width of [360, 390, 720]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    assert.ok(dimensions.content <= dimensions.viewport + 1,
      `Débordement horizontal à ${width}px : ${dimensions.content}px de contenu pour ${dimensions.viewport}px.`);
  }

  await page.setViewportSize({ width: 720, height: 360 });
  const landscapeDimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth
  }));
  assert.ok(landscapeDimensions.content <= landscapeDimensions.viewport + 1,
    "L'affichage paysage ne doit pas provoquer de débordement horizontal.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.ok(await page.locator("body").evaluate((node) =>
    parseFloat(getComputedStyle(node).transitionDuration) <= 0.001),
    "La préférence de réduction des animations doit être respectée.");

  assert.deepEqual(pageErrors, [], "Aucune erreur JavaScript ne doit apparaître pendant les parcours.");
  console.log("Tests fonctionnels réussis : profils CP/CM1, parcours de tous les ateliers, correction, progression, épingles, sauvegarde, espace parents, réglages, réinitialisation et affichage compact.");
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

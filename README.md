# Carnet d'Exploration — CP & CM1 (v5)

Application éducative autonome et hors-ligne (CP & CM1) prête pour empaquetage Android via Capacitor.

## Nouveautés de la version 5
- **Contenu multiplié par plus de 10** sur l'ensemble des matières et niveaux (plus de 25 000 combinaisons uniques).
- **Pas de répétition au sein d'une même série** : l'application privilégie aussi les exercices absents de l'historique récent (jusqu'à 1 000 signatures). Si un thème ne contient plus assez de questions distinctes, la série est raccourcie plutôt que de réintroduire un doublon.
- **Synthèse vocale française renforcée** : prise en charge native Capacitor TTS si disponible, repli Web Speech API sécurisé pour Android WebView (délai anti-coupure après `cancel()`, référence globale anti-GC, détection asynchrone `voiceschanged`, bouton de test dans l'espace parents).

## Compilation APK Android
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```


## Audit pédagogique — phase 6

- Corrections ciblées des explications de sciences, de grammaire et de phonologie.
- Vérification indépendante des 72 mots de l'atelier de syllabes.
- Extension de la grammaire CM1 : 30 questions de nature des mots et 8 questions d'accord de l'adjectif dans le groupe nominal.
- Contrôles d'intégrité des 109 faits complémentaires et des banques de questions.
- Les ateliers restent des exercices de consolidation : ils ne constituent pas à eux seuls une couverture exhaustive des programmes officiels. Les démarches d'observation, d'expérimentation et de modélisation en sciences nécessitent aussi des activités pratiques.
- Références de cadrage : programmes de français cycle 2 (BO du 31 octobre 2024) et cycle 3 (BO du 17 avril 2025) ; programmes de sciences et technologie cycles 2 et 3 (BO du 11 juin 2026, applicables au CP et au CM1 à la rentrée 2026-2027).


## Ergonomie et accessibilité — phase 8

- Zones tactiles renforcées : boutons principaux d'au moins 48 px, choix de réponse d'au moins 56 px.
- Focus clavier nettement visible et bouton d'accueil utilisable au clavier.
- Repère principal `main` et valeurs de progression exposées aux technologies d'assistance.
- Mise en page dédiée aux petits écrans (dont 360 px), aux téléphones pliables en paysage et aux préférences de réduction des animations.
- Tests Chromium : repères accessibles, focus clavier, tailles tactiles, progression annoncée, absence de débordement en portrait/paysage et respect de `prefers-reduced-motion`.


## Phase 10 — Référentiel pédagogique

Le référentiel et l'audit pédagogique CM1 2026-2027 sont suivis dans [`docs/PHASE-10-REFERENTIEL-CM1.md`](docs/PHASE-10-REFERENTIEL-CM1.md). Il inventorie les ateliers existants, cadre les compétences avec les textes officiels et définit les contrôles à mener avant l'ajout de nouveaux contenus.

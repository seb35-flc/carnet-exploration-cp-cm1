# Roadmap — Carnet d’exploration CP–CM1

Dernière mise à jour : 16 décembre 2026

Ce document est la feuille de route de référence du projet. Il distingue les travaux réalisés, les changements encore proposés dans des pull requests non fusionnées et les prochaines priorités. Une CI réussie confirme les contrôles automatisés et la compilation concernés ; elle ne remplace pas un essai sur appareil physique.

## État général

- Le projet couvre les profils CP et CM1, avec des contenus scolaires et des activités d’exploration.
- Les activités de réflexion et de créativité sont conçues comme des activités ouvertes : elles ne doivent pas être notées comme des exercices à réponse unique.
- Le système de révision Leitner comporte cinq boîtes.
- L’espace parents donne accès au suivi et aux statistiques.
- Les phases 21, 22 et 23 sont portées par des pull requests en brouillon et non fusionnées dans `main`. La Phase 23 est construite au-dessus de la Phase 22, elle-même au-dessus de la Phase 21. Ne pas considérer ces propositions comme intégrées à `main` tant que les PR ne sont pas fusionnées.

## Historique des phases

| Phase | Sujet | État / résultat |
|---|---|---|
| 1 à 6 | Socle de l’application, mécanique d’exercices, banques de contenus, validations et stabilisation | Réalisées dans les itérations précédentes |
| 7 | Lecture vocale native (TTS) avec Capacitor | Réalisée ; fonctionnement confirmé par l’utilisateur |
| 8 | Accessibilité, ergonomie sur écran pliable et barres système | Réalisée ; PR historique #8 |
| 9 | Espace parents et premier tableau de bord | Réalisée |
| 10 | Audit pédagogique et référentiel CM1 | Réalisée ; documentation de référence |
| 11 | Enrichissement des mathématiques CM1 | Réalisée |
| 11 bis | Diversification des questions et approches mathématiques | Réalisée |
| 12 | Français CM1 | Réalisée |
| 13 | Sciences et technologie CM1 | Réalisée |
| 14 | Histoire-géographie | Réalisée |
| 15 | Langues, enseignement moral et civique et culture | Réalisée |
| 16 | « Les Curieux » : astronomie, logique, robotique, inventions, nature et défis | Réalisée |
| 17 | Révisions intelligentes avec méthode Leitner à cinq boîtes | Réalisée dans la branche de travail ; PR historique #13 |
| 18 | Séances mixtes intelligentes | Réalisée dans la branche de travail ; PR historique #14 |
| 19 | Historique des séances et statistiques parents | Réalisée dans la branche de travail ; PR historique #16 |
| 20 | Parcours d’exploration et enrichissements transversaux | Contenus et parcours documentés dans le dépôt |
| 21 | Banques ouvertes guidées et activités de réflexion/créativité | PR #17 en brouillon, non fusionnée |
| 22 | Audit quantitatif et enrichissement des banques | PR #18 en brouillon, non fusionnée |
| 23 | Interactions pédagogiques concrètes | PR #19 en brouillon, non fusionnée ; CI finale réussie, APK compilé |

### Repères des phases 17 à 23

- Leitner : cinq boîtes, révisions dues et visualisation dans l’espace parents. Le libellé des thèmes doit bien afficher une progression sur cinq boîtes.
- Suivi parents : profils CP / CM1, historique des séances, réussite au premier essai, durée, matières, évolution et distribution des cartes.
- Les activités ouvertes disposent d’un traitement distinct : elles ne gonflent pas artificiellement les scores ou les dénominateurs de réussite.
- Phase 22 : audit de 49 sous-thèmes, 297 questions éditoriales (83 CP et 214 CM1), 20 activités de réflexion et 15 défis créatifs ; aucun sous-thème critique ou faible, aucun contenu orphelin et aucun identifiant dupliqué. Trente sous-thèmes restent à renforcer en densité et en diversité.
- Phase 23 : neuf défis interactifs CM1 ajoutés à la créativité : deux chronologies, trois tris/classements et quatre scénarios à conséquences. Les activités restent ouvertes et non notées ; les choix personnels ne sont pas conservés dans les statistiques parents.
- La CI finale de la Phase 23 a réussi les validations, l’audit de densité, les tests fonctionnels navigateur et la compilation Android debug. Cela ne constitue pas un test physique sur le Galaxy Z Flip6.

## Priorité suivante — Phase 24 : refonte des ateliers Philosophie et Créativité

### Pourquoi cette phase devient prioritaire

Le retour utilisateur du 16 décembre 2026 est clair : les parties Philosophie et Créativité ne sont pas suffisamment faciles à appréhender. Le problème n’est pas d’abord le volume de questions, mais la manière dont l’enfant comprend ce qu’on attend de lui et sait comment commencer.

La Phase 24 doit donc privilégier la clarté du parcours, des situations concrètes, des exemples et un accompagnement progressif plutôt que l’ajout massif de nouveaux contenus.

### Objectifs communs

1. Présenter chaque activité avec une situation de départ immédiatement compréhensible.
2. Expliquer la consigne avec des mots adaptés à l’âge et un exemple de réponse ou de démarche.
3. Découper l’activité en petites étapes visibles, avec une progression simple.
4. Proposer une aide ou un indice lorsque l’enfant bloque, sans donner systématiquement la réponse.
5. Autoriser des réponses variées : oral, texte court, dessin, schéma, plan ou idée décrite, selon le défi.
6. Terminer par un bilan positif qui reformule ce que l’enfant a exploré ou créé, sans note ni classement.
7. Conserver une aide facultative pour l’adulte, sans rendre sa présence obligatoire.
8. Garder la compatibilité avec les données existantes, l’historique, les statistiques parents et les écrans compacts/pliables.

### Volet Philosophie — apprendre à réfléchir

Transformer les questions abstraites en petits ateliers de réflexion guidés :

1. **Une histoire ou une situation concrète** : une scène courte de la vie quotidienne, avec personnages et contexte.
2. **Une question claire** : une seule question centrale, formulée simplement.
3. **Mon premier avis** : l’enfant choisit une piste ou exprime librement son idée ; les choix ne sont pas jugés.
4. **Et si… ?** : un contre-exemple, un autre point de vue ou un changement de situation aide à approfondir.
5. **Ce que j’en pense maintenant** : l’enfant peut garder son avis ou le faire évoluer et expliquer pourquoi.

Thèmes possibles à mettre en scène : amitié, justice, bonheur, courage, liberté, émotions, vérité, respect et différence.

### Volet Créativité — imaginer et produire

Remplacer les consignes trop ouvertes par des défis concrets qui donnent un point de départ :

1. **Une mission** : un problème ou un besoin précis à résoudre.
2. **Des pistes de départ** : quelques idées, objets, contraintes ou inspirations pour débloquer l’imagination.
3. **Je construis mon idée** : l’enfant imagine, combine, transforme ou invente.
4. **Je présente ma création** : dessin, étapes, mini-histoire, plan ou description.
5. **J’améliore** : une question l’invite à ajouter un détail ou à envisager une autre possibilité.

Familles de défis à développer : inventer, imaginer, raconter, résoudre, transformer et construire. Exemple de mission : inventer un cartable qui répond à un problème choisi (trop lourd, affaires perdues, pluie), avec plusieurs pistes de conception possibles.

### Différenciation CP / CM1

- **CP** : histoires très courtes, vocabulaire concret, consignes lues ou écoutables, deux ou trois pistes de départ, dessin ou réponse orale/simple, une à deux étapes principales.
- **CM1** : situations plus nuancées, plusieurs points de vue, justification courte, possibilité de produire un plan ou une mini-présentation, trois à cinq étapes.
- Les parcours doivent rester souples : l’enfant peut demander un indice, revenir à l’étape précédente et terminer sans être obligé de produire un long texte.

### Expérience et interface

- Une entrée distincte et explicite : « Je réfléchis » pour la philosophie ; « J’invente » pour la créativité.
- Une carte d’introduction présentant la mission, le temps ou l’effort attendu sans pression et un exemple.
- Une seule consigne principale à la fois.
- Des repères visuels simples pour situer l’enfant dans les étapes.
- Des boutons explicites : indice, revenir, continuer, terminer.
- Des exemples qui aident à démarrer sans enfermer l’enfant dans une réponse modèle.
- Mise en page adaptée aux petites largeurs du Galaxy Z Flip6 et aux écrans dépliés.

### Règles pédagogiques et données

- Philosophie et créativité restent non notées.
- Ne pas présenter un avis personnel comme juste ou faux.
- Pour les scénarios, montrer des conséquences possibles sans moraliser ni prétendre qu’une seule réaction convient toujours.
- Ne pas enregistrer les choix personnels dans les statistiques de réussite.
- Préserver la distinction entre progression d’une activité ouverte et performance dans un exercice scolaire.
- Vérifier que les activités guidées existantes et les nouvelles interactions de la Phase 23 restent compatibles.

### Critères d’acceptation de la Phase 24

- Un enfant peut comprendre ce qu’il doit faire dès l’écran d’introduction, sans explication extérieure systématique.
- Chaque activité dispose d’un point de départ concret, d’une consigne, d’un exemple ou d’une piste, d’étapes adaptées au profil et d’un bilan.
- Les parcours CP et CM1 sont réellement différenciés.
- Les indices aident sans imposer une réponse.
- Les activités peuvent être terminées sans note et sans score trompeur.
- Tests fonctionnels des parcours complets, y compris reprise, retour, indice et fin d’activité.
- Tests de rendu sur largeurs compactes et dépliées ; essai réel sur Z Flip6 à effectuer séparément.
- Audit de compatibilité des anciennes données et des statistiques parents.

## Phase 28 — Missions, aventures et progression

**État : tranches 28.1 à 28.4 implémentées dans la branche `phase-28/missions-aventures-progression`, en attente de CI finale et de revue.** Cette phase transforme une partie de l'expérience en missions courtes à scénario, sans remplacer les séances classiques ni le système Leitner.

### 28.1 — Moteur de missions et première collection

- Catalogue initial de dix missions : cinq CP et cinq CM1.
- Chaque mission possède un scénario concret, un objectif, une durée indicative, plusieurs domaines et trois étapes.
- Trois interactions réutilisables : choix argumenté, réponse numérique et remise en ordre.
- Chaque étape fournit un indice facultatif et une explication après réussite ; une erreur permet de réessayer sans pénalité.
- Les missions sont jouables sans intervention obligatoire d'un adulte.
- La progression et la mission en cours sont sauvegardées localement pour permettre la reprise après fermeture.
- Les profils CP et CM1 gardent des progressions séparées.
- Les missions sont suivies dans l'espace parents, mais ne modifient ni les scores scolaires ni les boîtes Leitner.

### Étapes suivantes de la Phase 28

1. **28.2 — Diversifier les formats** : enquêtes à indices, tris/classements, expériences avec hypothèse et résultat, décisions à conséquences et mini-défis de construction.
2. **28.3 — Carte d'exploration** : territoires, carnet des découvertes et repères de progression compréhensibles par l'enfant.
3. **28.4 — Espace parents** : suivi des missions, compétences sollicitées, difficultés et sélection d'une mission à proposer.
4. **28.5 — Validation pédagogique et technique** : essais CP/CM1, reprise après fermeture, absence d'interférence avec Leitner, ergonomie sur écran pliable et APK.

### Critères d'acceptation de la Phase 28

- Les dix missions sont réellement différenciées selon le niveau et couvrent plusieurs domaines.
- Chaque mission propose au moins deux types d'interactions, un indice et une explication.
- Les erreurs n'entraînent ni perte de progression scolaire ni pénalité.
- La sauvegarde permet de reprendre une mission interrompue.
- Les profils restent indépendants et les activités n'altèrent pas les statistiques de réussite aux exercices.
- Tests de validation, tests fonctionnels navigateur et compilation Android réussis ; essai physique sur Galaxy Z Flip6 à effectuer séparément.

## Chantiers de fond à conserver dans le backlog

1. **Densité des banques** : reprendre progressivement les 30 sous-thèmes signalés « à renforcer » par l’audit de la Phase 22. Prioriser la variété des compétences et des formulations, pas seulement le nombre de questions.
2. **Relecture pédagogique** : vérifier les formulations, les niveaux de difficulté, les ambiguïtés et la qualité des distracteurs, particulièrement dans les banques générées ou procédurales.
3. **Validation sur appareil** : organiser une campagne d’essais réels sur le Galaxy Z Flip6 (écran plié/déplié, navigation, clavier, audio/TTS, reprise de session et lisibilité).
4. **Fiabilité de la livraison Android** : surveiller les échecs de dépendances externes (notamment les limitations temporaires Maven/HTTP 429) et distinguer clairement les échecs réseau des erreurs de code.
5. **Suivi parents** : continuer à vérifier que les activités ouvertes, les séances mixtes et les révisions Leitner sont représentées sans fausser les indicateurs.

## Ordre de travail proposé

1. Finaliser et valider le socle des PR #17, #18 et #19 selon les essais et décisions de l’utilisateur, sans fusion automatique.
2. Réaliser la Phase 24, consacrée à l’expérience Philosophie et Créativité.
3. Faire un essai utilisateur ciblé des deux parcours CP/CM1 et corriger les incompréhensions observées.
4. Reprendre les sous-thèmes à renforcer et la relecture pédagogique.
5. Effectuer une campagne de validation sur appareil réel.

## Règles de conduite du projet

- Travailler par phase sur une branche dédiée.
- Ouvrir les changements sous forme de pull request en brouillon pour validation.
- Ne jamais fusionner dans `main` sans accord explicite de l’utilisateur.
- Fournir un APK seulement après confirmation de la compilation et de la disponibilité de l’artefact ; vérifier le chemin réel avant de partager un lien de téléchargement.
- Distinguer systématiquement tests automatisés, compilation et essais physiques.
- Préserver les données locales existantes et documenter toute migration.


## Phase 29 — Refonte de l'expérience enfant

**État : première tranche d'interface implémentée dans la branche `phase-29/refonte-experience-enfant`, en attente de CI et de revue.**

### 29.1 — Clarifier les trois activités principales

Le tableau de bord enfant devient un point de départ simple avec trois choix explicites :

- **Apprendre** : ouvre un écran dédié aux matières et aux thèmes, avec une séance libre facultative.
- **Explorer** : ouvre les missions et aventures ; la progression terminée reste visible dès l'accueil.
- **Réviser** : lance la séance intelligente existante, qui s'appuie sur les progrès et les priorités de révision.

La carte d'exploration reste accessible comme complément de l'espace Explorer. Une mission proposée par un adulte garde une mise en évidence dédiée.

### Principes d'interface

- Une seule décision principale par écran ; les matières ne surchargent plus l'accueil.
- Des cartes tactiles larges, avec un titre d'action et une courte explication.
- Un vocabulaire d'action cohérent : Apprendre, Explorer, Réviser.
- Des repères CP/CM1 conservés, avec consignes et commandes adaptées au profil.
- Mise en page responsive pour écran compact et écran déplié du Galaxy Z Flip6.
- Aucun changement des banques, des données de progression, des missions ou du moteur Leitner dans cette tranche.

### Suite de la Phase 29

1. 29.2 — Harmoniser les écrans de sélection des matières, thèmes et aventures.
2. 29.3 — Réduire les éléments concurrents pendant un exercice et clarifier la progression.
3. 29.4 — Harmoniser les boutons, cartes, titres, espacements et retours de navigation.
4. 29.5 — Vérifier les parcours CP/CM1 en tailles compactes et dépliées, puis faire tester l'interface aux enfants.

### Critères d'acceptation

- Un enfant identifie immédiatement les trois activités principales.
- Apprendre ouvre bien les matières ; Explorer les missions ; Réviser la séance intelligente.
- Les missions proposées et les progressions restent visibles sans multiplier les blocs.
- Les anciennes données et les parcours existants restent compatibles.
- Validation automatique et compilation Android réussies ; essai réel sur Z Flip6 distinct.

# Phase 10 — Audit pédagogique et référentiel CM1

> État : audit initial du dépôt effectué ; revue détaillée des exercices et validation compétence par compétence à poursuivre.
> Branche : `phase-10/audit-referentiel`
> Base : `phase-9/suivi-pedagogique` (commit `3b3f8a27`)
> Périmètre prioritaire : CM1, sans régression du CP.

## 1. Objet de la phase

Avant d'ajouter massivement du contenu, établir un référentiel traçable entre :
- les attendus du programme officiel applicable au CM1 en 2026-2027 ;
- les compétences réellement exercées dans l'application ;
- les ateliers et générateurs qui les portent ;
- les lacunes, doublons et éventuelles erreurs à corriger ;
- les contrôles automatisés qui garantiront la fiabilité des contenus.

L'application est un outil d'entraînement et de découverte. Elle ne prétend pas remplacer les séances de classe, les manipulations matérielles, les expériences réelles, l'écriture longue accompagnée ou les échanges oraux.

## 2. État initial observé dans le code

Inventaire effectué dans `www/index.html`, objet `CURRICULUM`, branche phase 9.

### CM1 — 4 rubriques, 11 ateliers

| Rubrique actuelle | Atelier | Générateur | Positionnement initial |
|---|---|---|---|
| Mathématiques | Fractions et décimaux | `proc_cm1_frac_dec` | Présent, couverture à détailler |
| Mathématiques | Calculs, multiples et divisions | `proc_cm1_calc_div` | Présent, couverture à détailler |
| Mathématiques | Longueurs, périmètres, aires et durées | `proc_cm1_mesures` | Présent, couverture à détailler |
| Mathématiques | Défis et raisonnements (+1) | `proc_cm1_defis` | Bonus, à distinguer du socle |
| Français | Conjugaison (20 verbes · 3 temps) | `proc_cm1_conj` | Présent, vérifier les temps et formes attendus |
| Français | Grammaire, natures et accords | `proc_cm1_gram` | Présent, couverture partielle annoncée |
| Français | Homophones grammaticaux | `proc_cm1_homo` | Bonus actuellement, statut à revoir selon les attendus |
| Sciences et technologie | Le vivant, le corps et la Terre | `ed_cm1_sciences_1` | Présent, contenu à reclasser selon le nouveau programme |
| Sciences et technologie | Matière, énergie et objets techniques | `ed_cm1_sciences_2` | Présent, contenu à reclasser selon le nouveau programme |
| Esprit critique & Citoyenneté | Faits, opinions et vérification | `proc_cm1_ec_faits` | Transversal ; rattachement disciplinaire à préciser |
| Esprit critique & Citoyenneté | Intérêt général et civisme | `proc_cm1_ec_civisme` | Transversal ; rattachement EMC à préciser |

### CP — base à préserver

Le code comporte actuellement 3 rubriques et 10 ateliers :
- Nombres & Calculs : compléments, dizaines/unités, calcul mental, comparaison et suites.
- Sons & Mots : syllabes, sons/rimes, mots contraires, déterminants.
- Découvrir le monde : vivant/corps, eau/glace/temps/espace.

Aucune suppression ou modification du parcours CP n'est prévue dans cette phase d'audit, sauf correction d'une erreur avérée et testée.

## 3. Référentiel officiel de cadrage — CM1 2026-2027

Les références ci-dessous sont les textes officiels à utiliser comme source normative. Les ressources d'accompagnement Éduscol peuvent aider à concevoir les activités, mais ne remplacent pas le programme.

| Enseignement | Texte de référence | Application au CM1 |
|---|---|---|
| Français et mathématiques | BO n°16 du 17 avril 2025, arrêté MENE2504620A | Depuis la rentrée 2025-2026 |
| Sciences et technologie | BO n°24 du 11 juin 2026, arrêté MENE2611650A | Depuis la rentrée 2026-2027 |
| Histoire-géographie et EPS | BO n°22 du 28 mai 2026, arrêté MENE2608631A | Depuis la rentrée 2026-2027 |
| Langues vivantes | BO n°12 du 19 mars 2026, arrêté MENE2602911A | Depuis la rentrée 2026-2027 |
| EMC | Programme en vigueur à vérifier et citer dans la fiche de compétences dédiée | Ne pas extrapoler à partir d'anciens contenus |

Liens officiels :
- Français et mathématiques : https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A
- Sciences et technologie : https://www.education.gouv.fr/bo/2026/Hebdo24/MENE2611650A
- Histoire-géographie et EPS : https://www.education.gouv.fr/bo/2026/Hebdo22/MENE2608631A
- Langues vivantes : https://www.education.gouv.fr/bo/2026/Hebdo12/MENE2602911A
- Portail Éduscol cycle 3 : https://eduscol.education.gouv.fr/4356/enseigner-au-cycle-3

Attention aux calendriers : pour l'année 2026-2027, certains nouveaux programmes concernent le CM1 dès cette rentrée, tandis que le CM2 et la 6e basculent seulement en 2027-2028. Le référentiel de l'application doit donc être strictement celui du CM1, et non une fusion indistincte de tout le cycle 3.

## 4. Cartographie cible des compétences CM1

Cette cartographie constitue le plan de couverture à vérifier contre les annexes officielles et à détailler en identifiants de compétences dans la suite de la phase.

### 4.1 Mathématiques

- Nombres entiers : lire, écrire, représenter, décomposer, comparer et ranger les nombres attendus au CM1.
- Fractions : comprendre les fractions comme nombres, les représenter et utiliser les relations entre fractions usuelles.
- Nombres décimaux : comprendre les fractions décimales, les écritures à virgule et les relations entre unités, dixièmes et centièmes.
- Calcul mental : faits numériques, stratégies, estimation et contrôle de vraisemblance.
- Quatre opérations : sens des opérations, techniques et calculs adaptés aux nombres étudiés.
- Résolution de problèmes : choisir une démarche, organiser les étapes, expliciter et vérifier.
- Grandeurs et mesures : longueurs, masses, contenances, aires, angles, temps et durées.
- Espace et géométrie : vocabulaire, propriétés, constructions, figures planes, solides et repérage.
- Algèbre et pensée informatique : régularités, égalités, raisonnement et instructions, selon les attendus précis du CM1.

Priorités de couverture : géométrie/constructions, problèmes, grandeurs et mesures, consolidation des fractions et décimaux. Ne pas introduire prématurément des procédures de niveau supérieur (par exemple produit en croix).

### 4.2 Français

- Lecture fluide et lecture à voix haute expressive.
- Compréhension autonome de textes, documents et images ; prélèvement d'informations et inférences.
- Lecture pour apprendre dans les autres disciplines.
- Lecture d'œuvres et appropriation d'une culture littéraire et artistique.
- Grammaire : phrase, constituants, classes et fonctions conformément aux attendus CM1.
- Orthographe grammaticale et lexicale ; accords et mémorisation.
- Conjugaison : formes et temps explicitement attendus au CM1.
- Vocabulaire : précision, relations entre les mots et réemploi.
- Écriture : planifier, rédiger, réviser et améliorer des textes de genres variés.
- Oral : écouter, comprendre, raconter, expliquer et prendre part à des échanges.

Priorités de couverture : lecture/compréhension, écriture/rédaction, vocabulaire et orthographe. La production écrite libre devra rester courte et guidée au départ ; ne pas assimiler un exercice à trous à une compétence de rédaction acquise.

### 4.3 Sciences et technologie

Réorganiser les ateliers existants autour des entrées exactes du programme 2026 :
- Matière : propriétés, états, transformations et mélanges selon les attendus CM1.
- Mouvements et signaux : observer, décrire et mesurer des phénomènes adaptés au niveau.
- Unité et diversité du vivant : observer, comparer, classer et justifier à partir d'attributs.
- Développement et reproduction des êtres vivants.
- Relations entre organismes et environnement, dans le cadre prévu par le programme.
- Corps humain, cerveau, perception et apprentissages selon les attendus du texte.
- Objets techniques : besoin, fonction, matériaux, fonctionnement et évolution.
- Programmation et contrôle d'objets techniques selon les attendus.

Exigence pédagogique : une simulation ou un QCM ne remplace pas une expérience réelle. Les ateliers numériques doivent expliciter ce qu'ils permettent d'observer et ce qui nécessite du matériel ou une observation dans le monde réel. Chaque séquence doit distinguer observation, hypothèse, protocole, résultat et conclusion lorsque cela s'y prête.

### 4.4 Histoire — thèmes CM1 officiels

Le programme CM1 2026-2027 prévoit les quatre thèmes suivants :
1. La vie quotidienne au Moyen Âge (XIe-XIIIe siècles).
2. La monarchie en France (XVIe-XVIIe siècles).
3. Explorations et conquêtes par les Européens du XVe au XVIIe siècle.
4. 1789, une année révolutionnaire en France.

Les ateliers devront privilégier les documents, les traces du passé, les frises, la contextualisation et la distinction entre récit fictionnel et savoir historique. Inclure la place des femmes et des groupes sociaux conformément au programme.

### 4.5 Géographie — thèmes CM1 officiels

Le programme CM1 2026-2027 porte sur la diversité des modes de vie dans le monde :
1. Se nourrir.
2. Les inégalités dans le monde (accès à l'eau, à la santé ou à l'éducation selon l'étude retenue).
3. Se déplacer.
4. Communiquer dans le monde avec Internet.

Ateliers à concevoir autour de cartes, de documents, de comparaisons de situations et de productions graphiques simples. Éviter les généralisations caricaturales sur les pays ou les populations ; contextualiser les données et leur date.

### 4.6 Langues vivantes

Le programme CM1 des langues vivantes publié au BO du 19 mars 2026 est applicable à partir de la rentrée 2026-2027. Le parcours anglais devra être conçu à partir de ses activités langagières et attendus CM1 exacts : compréhension orale, expression/interactions, compréhension et production selon les repères du texte. L'audio est prioritaire ; la reconnaissance vocale ne sera ajoutée que si elle est fiable et compatible avec l'usage hors ligne.

### 4.7 EMC, arts, EPS et enseignements transversaux

- EMC : créer une fiche dédiée à partir du programme en vigueur et ne pas assimiler automatiquement tous les contenus « citoyenneté » à des attendus évaluables.
- Arts et culture : proposer des découvertes et activités complémentaires, en les distinguant des compétences fondamentales déjà couvertes.
- EPS : ne pas prétendre évaluer une compétence motrice avec un questionnaire mobile ; proposer au mieux des connaissances, règles, préparation et suivi d'activités réelles.
- Éducation aux médias et esprit critique : conserver une dimension transversale, avec des sources, des indices et des explications vérifiables.

## 5. Règles de classification du contenu

Chaque atelier et chaque exercice devra porter un statut explicite :
- **Programme CM1** : directement rattaché à un attendu officiel identifié.
- **Consolidation** : entraînement d'une compétence du programme, sans prétendre couvrir tout l'attendu.
- **Approfondissement** : contenu allant au-delà du niveau attendu, clairement signalé.
- **Culture / découverte** : enrichissement non évalué comme compétence scolaire.
- **Pratique réelle nécessaire** : activité numérique préparatoire ou complémentaire qui ne remplace pas la manipulation, l'expérience, la lecture longue ou l'échange.

Ne pas utiliser un badge « maîtrisé » à partir d'une seule réponse. Le suivi pédagogique doit rester fondé sur plusieurs observations, des exercices variés et une règle de validation documentée.

## 6. Audit détaillé restant à effectuer

Pour chacun des 11 ateliers CM1 :
1. Lire l'intégralité des banques et des branches de génération.
2. Lister les compétences réellement travaillées et les types de réponse.
3. Vérifier la justesse des consignes, réponses et explications.
4. Contrôler que les distracteurs sont plausibles sans créer d'ambiguïté.
5. Contrôler les variantes générées, y compris les cas limites et les niveaux bonus.
6. Identifier les répétitions pédagogiques et les contenus hors niveau.
7. Associer les exercices à un ou plusieurs identifiants de compétences.
8. Ajouter ou corriger les tests automatiques correspondants.

Livrable attendu : une matrice atelier × compétence avec les colonnes « couverture », « preuve dans le code », « défaut constaté », « action » et « test de non-régression ».

## 7. Roadmap après la phase 10

- **Phase 10 — Audit et référentiel** : inventaire, vérification, matrice des compétences, corrections indispensables et tests de référence.
- **Phase 11 — Mathématiques CM1** : combler les lacunes de couverture et ajouter des interactions de manipulation.
- **Phase 12 — Français CM1** : lecture, compréhension, vocabulaire, orthographe et expression écrite.
- **Phase 13 — Sciences et technologie CM1** : ateliers restructurés selon le BO 2026, démarche d'investigation et limites des simulations.
- **Phase 14 — Histoire et géographie CM1** : parcours documentaires, frises et cartes conformes aux thèmes de l'année.
- **Phase 15 — Langues vivantes, EMC et culture** : anglais audio en priorité, EMC documenté, arts et culture.
- **Phase 16 — Les Curieux** : astronomie, logique, robotique, inventions, nature et défis d'approfondissement.
- **Phase 17 — Progression pédagogique** : compétences observées, révisions espacées, règles de maîtrise et tableau de bord parental.

## 8. Contraintes techniques à préserver

- Conserver l'identifiant Android `fr.famille.carnetexploration` et Capacitor 7.
- Préserver le fonctionnement hors ligne.
- Préserver le CP et les données déjà enregistrées ; toute évolution de stockage doit être migrée et testée.
- Conserver les protections de l'espace parents et les réglages existants.
- Conserver les corrections immédiates des réponses fausses et le passage fiable à l'exercice suivant.
- Conserver les améliorations d'accessibilité, les zones tactiles et les insets Android.
- Ajouter des tests de contenu et des tests fonctionnels ; ne pas se contenter d'une compilation APK.
- Travailler sur des branches et PR successives ; ne pas modifier ni fusionner `main` sans validation explicite.

## 9. Sources officielles

- BO n°16 du 17 avril 2025 — français et mathématiques cycle 3 : https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A
- BO n°24 du 11 juin 2026 — sciences et technologie cycles 2 et 3 : https://www.education.gouv.fr/bo/2026/Hebdo24/MENE2611650A
- BO n°22 du 28 mai 2026 — histoire-géographie et EPS cycles 2 et 3 : https://www.education.gouv.fr/bo/2026/Hebdo22/MENE2608631A
- Annexe 4 — programme d'histoire-géographie cycle 3 : https://www.education.gouv.fr/sites/default/files/document/annexe-4-programme-histoire-geographie-cycle-3-524652.pdf
- BO n°12 du 19 mars 2026 — langues vivantes à l'école élémentaire : https://www.education.gouv.fr/bo/2026/Hebdo12/MENE2602911A
- Éduscol — enseigner au cycle 3 : https://eduscol.education.gouv.fr/4356/enseigner-au-cycle-3

---
Document de travail évolutif. Toute validation finale d'une compétence doit être reliée à l'annexe officielle correspondante et à un contrôle du contenu réel de l'application.

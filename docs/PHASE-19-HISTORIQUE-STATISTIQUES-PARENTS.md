# Phase 19 — Historique et statistiques dans l’espace Parents

## Objectif

Transformer les résultats déjà enregistrés en un tableau de bord lisible pour suivre séparément les profils CP et CM1, sans perdre la vue familiale globale.

## Tableau de bord

- Filtres « Les deux profils », « CP » et « CM1 » qui appliquent la sélection aux statistiques, aux révisions, aux thèmes à retravailler et aux tableaux de progression.
- Indicateurs : séances terminées, réussite au premier essai, nombre de questions et temps d’apprentissage cumulé.
- Évolution du score de premier essai sur les sept dernières séances.
- Résultats par matière, calculés à partir des réussites et tentatives cumulées des compétences.
- Répartition Leitner sur les cinq boîtes, nombre de révisions échues et accès direct à une révision.
- Liste des thèmes fragiles et progression détaillée par thème.
- Historique enrichi avec date, profil, matières, type de séance, score et durée.

## Données

Les séances terminées enregistrent désormais le détail des réponses par matière et par thème, ainsi que la réussite au premier essai. Les séances déjà enregistrées restent compatibles : elles apparaissent dans l’historique et les indicateurs généraux, mais ne disposent pas rétroactivement du détail par question ni de la durée si ces données n’avaient pas été enregistrées.

Toutes les données restent locales sur l’appareil. Aucun compte ni synchronisation distante n’est ajouté.

## Vérifications

- Validation statique de la présence des indicateurs, du graphique, des filtres et de la conservation des résultats.
- Test fonctionnel de l’affichage du tableau de bord et de l’isolation des profils CP et CM1.
- Tests navigateur, validation du contenu et compilation Android via GitHub Actions avant livraison.

## Suite

- Phase 20 : paramètres parentaux pour adapter les matières et la durée des séances.
- Phase 21 : difficulté adaptative en fonction des résultats.

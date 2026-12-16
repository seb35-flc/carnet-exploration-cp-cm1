# Phase 22 — Audit et enrichissement des banques

## Objectif

Mesurer la densité réelle des contenus CP et CM1, identifier les sous-thèmes qui risquent de se répéter rapidement, puis enrichir les plus faibles sans ajouter de contenu artificiel.

## Méthode d'audit

Le script `npm run audit:banks` parcourt chaque sous-thème du référentiel et compte séparément :

- les questions éditoriales ;
- les activités de réflexion ;
- les défis créatifs ;
- les variantes procédurales distinctes observées sur 500 tirages déterministes.

Le nombre de variantes procédurales est un échantillonnage reproductible, pas une preuve du nombre exhaustif de variantes possibles. Les résultats sont ventilés par profil, matière et sous-thème.

## Seuils de vigilance

Le score de densité combine les entrées statiques et les variantes procédurales observées :

- **CRITIQUE** : moins de 8 contenus observés ;
- **FAIBLE** : de 8 à 9 ;
- **À RENFORCER** : de 10 à 19 ;
- **CORRECT** : 20 ou plus.

Ces seuils sont des indicateurs de volume, pas une évaluation de la qualité pédagogique. Un thème classé « à renforcer » peut déjà offrir un stock utilisable, mais mérite davantage de diversité. Les activités ouvertes et les questions à choix ne sont pas strictement interchangeables ; les compteurs restent donc séparés.

## Règles d'enrichissement

1. Priorité aux sous-thèmes critiques et faibles.
2. Éviter les doublons de formulation, de réponse et de raisonnement.
3. Vérifier la justesse de la réponse indépendamment de la question.
4. Fournir une explication compréhensible et utile.
5. Adapter vocabulaire, longueur et difficulté au CP ou au CM1.
6. Préserver les identifiants existants et les anciennes données.
7. Ne pas gonfler artificiellement un thème avec des variantes superficielles.

## Limites

L'échantillonnage procédural dépend du générateur et de son hasard contrôlé. Il fournit un indicateur comparable entre versions. Les fallbacks de la phase 21 évitent les séances trop courtes, mais ne remplacent pas un stock suffisant dans chaque sous-thème.

## Résultat de la première passe d'enrichissement

L'audit automatisé porte sur **49 sous-thèmes** (15 CP et 34 CM1).

Après enrichissement :

- **297 questions éditoriales** : 83 CP et 214 CM1 ;
- **20 activités de réflexion guidées** ;
- **15 défis créatifs** ;
- **1 639 variantes procédurales CP** et **4 152 CM1** observées sur les échantillons déterministes ;
- **19 sous-thèmes classés corrects** et **30 à renforcer** ;
- aucun sous-thème critique ou faible ;
- aucun contenu orphelin et aucun identifiant dupliqué.

La première passe a ajouté 174 questions éditoriales, 12 activités de réflexion et 3 défis créatifs. Les seuils de densité ne mesurent pas la qualité pédagogique : les 30 thèmes « à renforcer » constituent les prochaines priorités de diversification et de relecture.

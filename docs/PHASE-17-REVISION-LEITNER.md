# Phase 17 — Révisions intelligentes et méthode Leitner

## Objectif

Transformer le suivi de maîtrise existant en un véritable système de répétition espacée, transversal aux ateliers CP et CM1, avec un accès visuel immédiat depuis l'espace Parents.

## Fonctionnement pédagogique

Chaque sous-compétence possède sa propre progression et son propre calendrier. Une compétence ne progresse pas parce qu'une réponse isolée est correcte : deux réussites consécutives sont nécessaires. Une erreur ramène la compétence en boîte 1.

| Boîte | Niveau indicatif | Délai avant révision |
|---|---|---:|
| 1 | À revoir | 1 jour |
| 2 | En cours | 2 jours |
| 3 | En bonne voie | 4 jours |
| 4 | Bien acquis | 7 jours |
| 5 | Maîtrisé | 21 jours |

Les délais sont des paramètres initiaux, ajustables après observation de l'usage réel.

## Espace Parents

L'accès protégé présente :
- une vue visuelle des cinq boîtes et du nombre de compétences dans chacune ;
- le nombre de compétences à réviser maintenant ;
- un accès direct pour lancer une révision ciblée ;
- la date de prochaine révision dans le tableau de progression ;
- la distinction entre difficultés récurrentes et révisions simplement arrivées à échéance.

Les données sont stockées localement sur l'appareil, dans la continuité du suivi existant.

## Règles de sélection

Les compétences échues sont favorisées lors de la sélection des exercices. Les compétences non échues restent disponibles dans les séances ordinaires, mais sont moins prioritaires. Une révision lancée depuis l'espace Parents ouvre directement l'atelier correspondant.

## Compatibilité et garde-fous

- Les données historiques des quatre anciennes boîtes sont conservées ; la boîte 4 n'est pas rétrogradée lors de la migration.
- Les valeurs de boîte sont bornées entre 1 et 5.
- Une notion jamais travaillée n'est pas comptée comme une révision en retard.
- Une erreur remet le niveau à 1 et programme une nouvelle révision.
- La répétition espacée suit la compétence, pas une question exacte : les ateliers peuvent générer des énoncés différents pour vérifier le transfert.

## Vérifications

Le contrôle automatisé vérifie les cinq intervalles, le calcul des échéances, la progression vers la boîte 5, la compatibilité des anciennes données et la présence du tableau de bord Parents. Les tests fonctionnels navigateur et la compilation Android restent requis avant livraison.

## Évolutions possibles

- Révisions quotidiennes mixtes entre matières.
- Vue détaillée des compétences par enfant/profil.
- Historique de progression dans le temps.
- Ajustement pédagogique des délais à partir de la stabilité des réussites.

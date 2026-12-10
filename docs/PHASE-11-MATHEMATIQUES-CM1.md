# Phase 11 — Mathématiques CM1

## Objectif

Compléter progressivement la couverture des mathématiques du CM1 à partir du programme officiel du cycle 3 publié au BO n°16 du 17 avril 2025. Les dispositions CM1 s'appliquent depuis la rentrée 2025-2026.

Références :
- [Arrêté du 10 avril 2025 — programmes de français et de mathématiques du cycle 3](https://www.education.gouv.fr/bo/2025/Hebdo16/MENE2504620A)
- [Ressources d'accompagnement du programme de mathématiques au cycle 3 — Éduscol](https://eduscol.education.gouv.fr/5712/ressources-d-accompagnement-du-programme-de-mathematiques-au-cycle-3)

Le programme met au centre la résolution de problèmes et les six compétences : chercher, modéliser, représenter, raisonner, calculer et communiquer. Il organise les apprentissages autour des nombres/calculs/problèmes, des grandeurs et mesures, de l'espace et de la géométrie, des données et probabilités, de la proportionnalité et de la pensée informatique.

## Évolutions de cette phase

### 1. Géométrie et espace — nouvel atelier

Mode procédural `proc_cm1_geo`, rattaché au profil CM1 uniquement :
- dénombrer côtés et sommets de polygones usuels ;
- reconnaître les propriétés de cubes, pavés droits et pyramides à base carrée (faces, sommets, arêtes) ;
- distinguer droites parallèles et perpendiculaires et reconnaître les angles droits du rectangle ;
- lire un repérage simple sur quadrillage (abscisse puis ordonnée).

### 2. Données et proportionnalité — nouvel atelier

Mode procédural `proc_cm1_donnees`, rattaché au profil CM1 uniquement :
- lire et comparer des données présentées sous forme de tableau ;
- additionner des données issues de deux périodes ;
- résoudre des situations multiplicatives simples à prix unitaire constant ;
- modéliser des groupes de même taille.

### 3. Grandeurs et mesures — extension de l'atelier existant

Le mode `proc_cm1_mesures` propose désormais aussi :
- conversion de litres en centilitres ;
- comparaison de deux angles.

Les exercices existants sur les longueurs, masses, périmètres, aires et durées sont conservés. Le mode de calcul ajoute aussi une question explicite de reconnaissance des multiples, qui manquait malgré le titre de l’atelier.

## Vérifications ajoutées

Le contrôle sémantique indépendant recalcule les résultats à partir des données visibles dans les consignes pour les deux nouveaux ateliers, et vérifie aussi les conversions de contenances et comparaisons d'angles. Le contrôle générique vérifie pour chaque mode procédural que les consignes, réponses et choix sont présents, que les choix sont distincts et que la bonne réponse apparaît exactement une fois.

Le test fonctionnel existant parcourt chaque atelier CP et CM1. Le profil CP, ses ateliers et les mécanismes de progression ne sont pas modifiés dans cette phase.

## Limites assumées / suites nécessaires

Cette phase enrichit l'application, mais ne prétend pas couvrir à elle seule tout le programme de mathématiques :
- la géométrie nécessite aussi des constructions réelles à la règle, à l'équerre et au compas ; le quiz ne les remplace pas ;
- les tableaux sont travaillés, mais la lecture de graphiques et les probabilités restent à développer ;
- les conversions de contenances et les comparaisons d'angles constituent une première extension, pas une progression complète ;
- les nombres entiers jusqu'à six chiffres, l'estimation, le calcul posé sur les décimaux et les problèmes multi-étapes doivent encore être renforcés ;
- l'initiation à la pensée informatique fera l'objet d'une activité dédiée plutôt que d'être artificiellement assimilée à un QCM.

La suite devra donc poursuivre la couverture compétence par compétence, avec des exercices gradués et des situations de résolution de problèmes, tout en gardant les approfondissements clairement identifiés.

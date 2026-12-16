# Phase 24 — Refonte des ateliers Philosophie et Créativité

## Objectif

Répondre au retour utilisateur : les rubriques Philosophie et Créativité étaient difficiles à appréhender. La priorité est désormais la compréhension immédiate de l'activité et l'accompagnement de l'enfant, pas l'augmentation du nombre de questions.

## Philosophie — un atelier pour apprendre à réfléchir

Chaque activité suit un cheminement explicite :
1. **L'histoire** : comprendre une situation concrète.
2. **La question** : découvrir le sujet de réflexion.
3. **Mon premier avis** : expliquer une première intuition.
4. **Un autre point de vue** : envisager une autre lecture de la situation.
5. **Je réfléchis encore** : garder ou faire évoluer son avis, sans réponse imposée.

Des amorces de réponse aident l'enfant à commencer (« Je pense que… parce que… »). Les pistes sont des invitations, pas des réponses attendues.

## Créativité — un atelier pour imaginer et produire

Chaque défi suit cinq étapes :
1. **La mission** : comprendre le besoin ou le problème.
2. **Je trouve une idée** : découvrir une piste de départ.
3. **Je crée** : dessiner, raconter, décrire ou concevoir librement.
4. **J'améliore** : ajouter un détail ou imaginer une autre possibilité.
5. **Je présente** : expliquer sa création.

L'application ne contraint pas la production à un format unique. Un croquis ou une explication orale peut suffire.

## Différenciation

- **CP** : phrases plus courtes, consignes concrètes, dessin et réponse orale encouragés.
- **CM1** : analyse de la situation, justification, comparaison de points de vue et amélioration plus poussée.
- Les activités conservent leurs contenus et leur statut ouvert ; la progression est adaptée au profil actif.

## Aides et interface

- Une étape principale à la fois, avec son intitulé et une progression visible.
- Une piste facultative « Besoin d'une idée ? » qui révèle un exemple ou une amorce, sans donner une solution unique.
- L'aide facultative pour l'adulte est conservée.
- Le contexte de l'activité reste visible au-dessus du parcours.
- Les styles s'appuient sur les composants existants et les règles de largeur compacte / écran pliable.

## Données et évaluation

- Aucun avis personnel ou résultat créatif n'est noté juste/faux.
- Aucun score de réussite n'est ajouté aux statistiques parents.
- Les interactions déjà présentes (tri, classement, scénarios) restent compatibles lorsqu'une activité en possède une.
- Les choix et productions personnels ne sont pas envoyés ni ajoutés à l'historique de performance.

## Vérifications

- Contrôles de syntaxe et assertions dédiées aux deux parcours.
- Vérification de la différenciation CP / CM1 et des pistes facultatives.
- Tests fonctionnels navigateur sur les ateliers existants.
- Contrôle des largeurs compactes et larges déjà couvert par les tests.
- La CI et la compilation Android ne remplacent pas un essai réel sur le Galaxy Z Flip6.

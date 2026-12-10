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

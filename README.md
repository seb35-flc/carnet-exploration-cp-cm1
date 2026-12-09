# Carnet d'Exploration — CP & CM1 (v5)

Application éducative autonome et hors-ligne (CP & CM1) prête pour empaquetage Android via Capacitor.

## Nouveautés de la version 5
- **Contenu multiplié par plus de 10** sur l'ensemble des matières et niveaux (plus de 25 000 combinaisons uniques).
- **Zéro doublon garanti** : pré-génération complète des séries de 6 questions avec signatures uniques (`seenSignatures`) et mémorisation persistante des 1 000 derniers exercices et fun facts déjà vus.
- **Synthèse vocale française renforcée** : prise en charge native Capacitor TTS si disponible, repli Web Speech API sécurisé pour Android WebView (délai anti-coupure après `cancel()`, référence globale anti-GC, détection asynchrone `voiceschanged`, bouton de test dans l'espace parents).

## Compilation APK Android
```bash
npm install
npx cap add android
npx cap sync android
npx cap open android
```

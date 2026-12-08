# Carnet d'Exploration — CP & CM1

Application éducative destinée aux parcours CP et CM1.

## Générer l'APK

Chaque push sur `main` lance automatiquement la compilation Android via GitHub Actions. L'APK de débogage est publié comme artefact `carnet-exploration-debug-apk` dans l'exécution du workflow.

## Compilation locale

```bash
npm install
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

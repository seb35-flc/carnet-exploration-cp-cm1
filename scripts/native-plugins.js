import { TextToSpeech } from "@capacitor-community/text-to-speech";

// Capacitor registers the native Android implementation during cap sync.
// Keep a single stable bridge for the plain HTML application.
window.CarnetTextToSpeech = window.CarnetTextToSpeech || TextToSpeech;

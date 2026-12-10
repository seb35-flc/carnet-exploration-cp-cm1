import { TextToSpeech } from "@capacitor-community/text-to-speech";
import { App } from "@capacitor/app";
import { NativeBiometric } from "@capgo/capacitor-native-biometric";

// Capacitor registers the native Android implementation during cap sync.
// Keep a single stable bridge for the plain HTML application.
window.CarnetTextToSpeech = window.CarnetTextToSpeech || TextToSpeech;
window.CarnetApp = window.CarnetApp || App;

window.CarnetBiometric = window.CarnetBiometric || NativeBiometric;

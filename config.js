// config.js — Firebase project config for this app.
//
// TEMPLATE — the apiKey below is a placeholder. The real key is
// injected at deploy time by the GitHub Actions workflow
// (.github/workflows/deploy-pages.yml) from the FIREBASE_API_KEY
// repository secret. Never commit a real key here.
//
// Values for the Firebase project "Hybrid Sanity Check"
// (projectId: hybrid-sanity-check), created 2026-11-29 for the
// #BuildHybridAI 2026 entry. A web app's Firebase config values are
// public identifiers, not secret keys — they are meant to ship in
// client code. Access is governed by Firebase App Check (enforced
// for the AI Logic API on this project) and the project's quotas.

export const firebaseConfig = {
  apiKey: "__FIREBASE_API_KEY__",
  authDomain: "hybrid-sanity-check.firebaseapp.com",
  projectId: "hybrid-sanity-check",
  storageBucket: "hybrid-sanity-check.firebasestorage.app",
  messagingSenderId: "128873513558",
  appId: "1:128873513558:web:698fcdec3b6ba67dbcf1f7",
};

// The cloud model the hybrid call falls back to when the on-device model
// cannot answer. It is named here so the routing receipt can say exactly
// which cloud model a fallback used.
// HISTORY: gemini-2.5-flash was retired for new users — the live smoke
// test on 2026-11-29 got a 404 from the endpoint naming gemini-3.8-flash
// as its replacement; gemini-3.8-flash then failed the same day with a
// 503 deadline-expired after 179 s. The model below is the JS SDK's own
// built-in hybrid fallback default — the fastest, lightest cloud leg.
// Change this one line to change the cloud leg.
export const CLOUD_MODEL = "gemini-3.5-flash-lite";

// The on-device leg is Gemini Nano, served by Chrome's Prompt API through
// the Firebase AI Logic SDK. There is no model name to set for it; this
// label is what the receipt shows when the on-device leg answers.
export const ON_DEVICE_MODEL_LABEL = "Gemini Nano (on-device, via Chrome Prompt API)";

export function isFirebaseConfigured(cfg) {
  return Boolean(
    cfg &&
      cfg.apiKey &&
      !cfg.apiKey.startsWith("YOUR_") &&
      cfg.projectId &&
      !cfg.projectId.startsWith("YOUR_")
  );
}

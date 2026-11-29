// firebase-config.example.js — EXAMPLE ONLY. The app does not import this
// file. Copy the values from your own Firebase project into config.js.
//
// Where to find these values:
//   Firebase console > Project settings (gear icon) > General tab >
//   "Your apps" > the web app you added > "Firebase SDK snippet" > Config.
//
// The project also needs, in the console:
//   - AI Logic set up: Build > AI Logic > Get started, choosing the
//     Gemini Developer API as the provider.
//   - App Check set up for the web app. The debug provider is fine while
//     developing; see the TODO note in app.js.

export const exampleFirebaseConfig = {
  apiKey: "AIza... (from the console)",
  authDomain: "<project-id>.firebaseapp.com",
  projectId: "<project-id>",
  storageBucket: "<project-id>.appspot.com",
  messagingSenderId: "<sender id, digits only>",
  appId: "1:<sender id>:web:<hex id>",
};

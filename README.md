# One-Box Hybrid Check — Sanity Check, hybrid edition

A #BuildHybridAI 2026 entry. One page, one box, one button, one hybrid AI
call.

Paste a description of your software architecture, press **Run the hybrid
check**, and a single Firebase AI Logic hybrid-inference call reviews it in
plain language. The call prefers the **on-device** model — Gemini Nano in
Chrome — and falls back to a **cloud** Gemini model when the device cannot
answer. Under the result, a **routing receipt** shows which leg answered,
which model ran, how long the call took, and what data left the device.

## How hybrid inference is used

All of it lives in `app.js`, on the button click:

1. A model is created with the Firebase AI Logic JS SDK (v13.4.0, loaded
   from the official CDN by import map in `index.html`):

   ```js
   const ai = getAI(app, { backend: new GoogleAIBackend() });
   const model = getGenerativeModel(ai, {
     mode: InferenceMode.PREFER_ON_DEVICE,
     inCloudParams: { model: CLOUD_MODEL, generationConfig: { maxOutputTokens: 1024 } },
     onDeviceParams: { createOptions: { /* Prompt API session options */ } },
   });
   ```

2. `model.initializeDeviceModel()` is awaited (the docs require it on or
   after a user interaction, before the first prompt). A download-progress
   callback drives the status line.
3. `model.generateContent(prompt)` makes the one call.
4. The receipt reads the leg from the SDK response itself —
   `result.response.inferenceSource` (`ON_DEVICE` or `IN_CLOUD`, SDK
   v12.5.0+) — whenever the SDK reports it. (In the 2026-11-29 live test
   the v13 SDK response carried no `inferenceSource`; in that case, when
   Chrome's own availability probe reports the on-device model
   unavailable and an answer returns, the receipt derives the cloud leg
   from those two facts and labels it as derived, with a Leg evidence
   row. Otherwise it says the leg is unknown.) A Chrome Prompt API
   availability probe (`LanguageModel.availability()`) is shown too,
   labelled as a pre-flight probe only.

Honesty rules baked in:

- If the on-device model is unavailable, the SDK falls back to the cloud
  and the receipt says **Cloud (fallback)**, naming the cloud model and
  stating that the pasted text went to the cloud. Nothing ever claims an
  on-device answer that did not happen.
- If Firebase is not configured, or the call fails, the page says so and
  shows no result.
- The pasted text is capped at 12,000 characters for the on-device
  model's context window; the receipt states when the cap applied.

App Check: the AI Logic console flow enforces App Check, so `app.js`
initializes App Check using the documented debug-provider path for local
development (`FIREBASE_APPCHECK_DEBUG_TOKEN`), with a TODO marking where
the parent swaps in a real reCAPTCHA Enterprise site key before any
public launch.

## Run it locally

No build step. Serve the folder and open it in Chrome:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

Before the AI call can run, two things are needed:

1. **A Firebase project config.** `config.js` ships with placeholder
   values. Follow `firebase-config.example.js` to fill in a real project's
   web config, with AI Logic set up in the console (Gemini Developer API
   provider).
2. **Chrome 139+ on desktop** for the on-device leg, with
   `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` enabled.
   Without it, every call simply takes the cloud leg — the receipt shows
   that.

`SMOKE-TEST.md` is the full live check, step by step, with pass/fail
blanks.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The page: one textarea, one button, result + receipt. Import map pins the Firebase JS SDK at 13.4.0. |
| `app.js` | The one hybrid call, the receipt, and all the honesty paths. |
| `config.js` | Firebase config (placeholders) and the cloud model name. |
| `firebase-config.example.js` | Annotated example of where config values come from. |
| `styles.css` | Plain one-column styling. |
| `rules.js` | A small deterministic text scanner with its own fixture tests. It is **not** wired into the page; it is kept in the repo as a tested building block from the same sitting. |
| `test/` | Node tests for `rules.js` (`npm test`): clean and dirty fixtures, determinism, edge cases. |
| `SMOKE-TEST.md` | The live smoke test for the hybrid call, with blanks. |
| `LICENSE` | Apache License 2.0. |

## What was here before, and what is new

Disclosure, as the contest rules ask:

- **Pre-existing:** the idea and the report shape come from the entrant's
  existing product, **Technical Architecture Sanity Check** by AIMLDS —
  an architecture first-pass review that answers in plain language and
  states what it did not check. The habit of showing your working (here,
  the routing receipt) comes from that product too.
- **New in the contest period:** every line of code in this repo —
  the page, the hybrid-inference wiring, the receipt, the deterministic
  scanner and its tests — was written during the #BuildHybridAI 2026
  contest period. No code from the existing product is reused; the
  existing product is a server-side service and shares no code with this
  page.

## License

Apache License 2.0 — see `LICENSE`.

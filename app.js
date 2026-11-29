// app.js — One-Box Hybrid Check.
//
// One textarea, one button, ONE Firebase AI Logic hybrid-inference call.
// The call asks the SDK to prefer the on-device model (Gemini Nano in
// Chrome) and fall back to a cloud model when the device cannot answer:
//
//   getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, ... })
//
// Which leg actually answered is read back from the SDK response itself
// (response.inferenceSource, JS SDK v12.5.0+) and shown in the routing
// receipt. This page never guesses the leg, and never fakes a result:
// if the call fails, or Firebase is not configured, the receipt says so.

import { initializeApp } from "firebase/app";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
} from "firebase/ai";

import {
  firebaseConfig,
  CLOUD_MODEL,
  ON_DEVICE_MODEL_LABEL,
  isFirebaseConfigured,
} from "./config.js?v=20261129d";

// Prompt budget. The on-device model has a small context window, so the
// pasted text is capped; the receipt states when the cap applied.
const MAX_CHARS = 12000;

const els = {
  input: document.getElementById("archInput"),
  run: document.getElementById("runBtn"),
  status: document.getElementById("statusLine"),
  banner: document.getElementById("setupBanner"),
  resultSection: document.getElementById("resultSection"),
  resultTag: document.getElementById("resultTag"),
  resultText: document.getElementById("resultText"),
  receiptSection: document.getElementById("receiptSection"),
  receiptBody: document.getElementById("receiptBody"),
};

let ai = null;
let initError = null;

function initFirebase() {
  if (!isFirebaseConfigured(firebaseConfig)) return false;
  try {
    const app = initializeApp(firebaseConfig);

    // TODO(parent): App Check. The AI Logic setup flow in the Firebase
    // console turns App Check enforcement on, so an App Check provider
    // must be in place before cloud calls succeed. While developing
    // locally, the documented debug path is used: setting
    // FIREBASE_APPCHECK_DEBUG_TOKEN to true makes the SDK use the debug
    // provider in place of the one named below, and the debug token it
    // prints to the console must be added in the console under
    // App Check > Apps > Manage debug tokens. Before any public launch,
    // replace the placeholder site key with a real reCAPTCHA Enterprise
    // site key and remove the debug line.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = "15fb5207-4d09-4add-a582-c4f89bcc2e97";
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(
        "TODO_REPLACE_WITH_RECAPTCHA_ENTERPRISE_SITE_KEY"
      ),
      isTokenAutoRefreshEnabled: true,
    });

    ai = getAI(app, { backend: new GoogleAIBackend() });
    return true;
  } catch (err) {
    initError = err;
    return false;
  }
}

const firebaseReady = initFirebase();
if (!firebaseReady && !initError) {
  els.banner.hidden = false;
}

function setStatus(msg) {
  els.status.textContent = msg;
}

function receiptRow(label, value) {
  const tr = document.createElement("tr");
  const th = document.createElement("th");
  th.scope = "row";
  th.textContent = label;
  const td = document.createElement("td");
  td.textContent = value;
  tr.append(th, td);
  els.receiptBody.append(tr);
}

function showReceipt(rows) {
  els.receiptBody.replaceChildren();
  for (const [label, value] of rows) receiptRow(label, value);
  els.receiptSection.hidden = false;
}

// Pre-flight signal only: what Chrome's built-in Prompt API says about the
// on-device model on this machine. The receipt labels it as a probe; the
// leg that answered is taken from the SDK response, not from this probe.
async function probeOnDevice() {
  try {
    if (typeof LanguageModel === "undefined" || !LanguageModel.availability) {
      return "Not available — this browser has no Chrome Prompt API (on-device needs Chrome 139+ on desktop, with the Prompt API flag on).";
    }
    const state = await LanguageModel.availability();
    return "Chrome Prompt API reports: " + state + ".";
  } catch (err) {
    return "Probe failed: " + (err && err.message ? err.message : err);
  }
}

function buildPrompt(text) {
  return [
    "Review the software architecture description below.",
    "Reply in plain language, in two parts:",
    "1) A verdict paragraph that a non-engineer can follow.",
    "2) A short list of the most important risks, each with one line on what to do about it.",
    "Keep the whole reply under 350 words. Do not mention these directions; just give the review.",
    "",
    "Architecture description:",
    text,
  ].join("\n");
}

async function runCheck() {
  const text = els.input.value.trim();
  els.resultSection.hidden = true;
  els.receiptSection.hidden = true;

  if (!text) {
    setStatus("Paste an architecture description first — the box is empty.");
    return;
  }

  const wasCut = text.length > MAX_CHARS;
  const sentText = wasCut ? text.slice(0, MAX_CHARS) : text;
  const textUsedLine = wasCut
    ? "First " + MAX_CHARS.toLocaleString("en-US") + " of " + text.length.toLocaleString("en-US") + " characters (capped for the on-device model's context window)."
    : "All " + text.length.toLocaleString("en-US") + " characters.";

  if (!firebaseReady) {
    setStatus("Firebase is not configured, so no call was made.");
    showReceipt([
      ["Mode requested", "Hybrid — on-device preferred, cloud fallback (not called)"],
      ["Answered by", "Nothing — the call was not made."],
      [
        "Why",
        initError
          ? "Firebase setup failed: " + (initError.message || initError)
          : "config.js still holds placeholder values. Add a real Firebase project config and reload.",
      ],
      ["Text used", textUsedLine],
      ["Data that left this device", "Nothing."],
    ]);
    return;
  }

  els.run.disabled = true;
  setStatus("Running the hybrid check…");
  try {
    const probe = await probeOnDevice();

    // The model instance is created inside the click handler on purpose:
    // the Firebase AI Logic docs require getGenerativeModel and
    // initializeDeviceModel to be called on or after a user interaction.
    const model = getGenerativeModel(ai, {
      mode: InferenceMode.PREFER_ON_DEVICE,
      inCloudParams: {
        model: CLOUD_MODEL,
        generationConfig: { maxOutputTokens: 512 },
      },
      onDeviceParams: {
        createOptions: {
          expectedInputs: [{ type: "text", languages: ["en"] }],
          expectedOutputs: [{ type: "text", languages: ["en"] }],
        },
      },
    });

    // VERIFY: the docs say initializeDeviceModel must be called before
    // generateContent, and that awaiting it matters most for
    // ONLY_ON_DEVICE. In PREFER_ON_DEVICE mode a failure here (for
    // example, no on-device model at all) must not block the cloud
    // fallback, so a failure is noted on the receipt and the call goes
    // ahead; the SDK still routes, and inferenceSource reports the leg.
    let initNote = null;
    try {
      await model.initializeDeviceModel((v) => {
        setStatus("Downloading the on-device model: " + Math.round(v * 100) + "%");
      });
    } catch (err) {
      initNote = "On-device init reported: " + (err && err.message ? err.message : err);
    }
    setStatus("Running the hybrid check…");

    const started = performance.now();
    let result;
    try {
      result = await model.generateContent(buildPrompt(sentText));
    } catch (err) {
      const ms = Math.round(performance.now() - started);
      setStatus("The hybrid call failed.");
      showReceipt([
        ["Mode requested", "Hybrid — on-device preferred, cloud fallback"],
        ["On-device probe (pre-flight)", probe],
        ["Answered by", "Nothing — the call failed."],
        ["Error", err && err.message ? err.message : "" + err],
        ["Latency", ms.toLocaleString("en-US") + " ms (until the failure)"],
        ["Text used", textUsedLine],
        ["Data that left this device", "Unknown — a failed cloud attempt may have sent the text. Treat it as sent."],
      ]);
      return;
    }
    const ms = Math.round(performance.now() - started);

    const source = result.response.inferenceSource; // "ON_DEVICE" | "IN_CLOUD" | undefined
    const answer = result.response.text();

    let legLine, modelLine, dataLine, tagLine, derivedNote = null;
    if (source === "ON_DEVICE") {
      legLine = "On-device";
      modelLine = ON_DEVICE_MODEL_LABEL;
      dataLine = "Nothing — the model ran on this device.";
      tagLine = "Answered on this device. Nothing was sent to the cloud.";
    } else if (source === "IN_CLOUD") {
      legLine = "Cloud (fallback)";
      modelLine = CLOUD_MODEL + " (cloud, via Firebase AI Logic)";
      dataLine = "Your pasted text (" + sentText.length.toLocaleString("en-US") + " characters) went to the cloud model.";
      tagLine = "Answered by the cloud model — the on-device leg did not answer this time.";
    } else if (probe.includes("reports: unavailable.")) {
      // The SDK did not report inferenceSource, but the leg is still
      // provable from the probe: Chrome itself said the on-device model
      // is unavailable on this machine, and an answer came back — so the
      // cloud leg answered. Labelled as derived, never as SDK-reported.
      legLine = "Cloud (fallback) — derived from the probe, see Leg evidence";
      modelLine = CLOUD_MODEL + " (cloud, via Firebase AI Logic)";
      dataLine = "Your pasted text (" + sentText.length.toLocaleString("en-US") + " characters) went to the cloud model.";
      tagLine = "Answered by the cloud model — the on-device model is unavailable on this machine.";
      derivedNote = "The SDK response carried no inferenceSource. The probe above is Chrome's own report: on-device unavailable. An answer returned, so the cloud leg answered. This line is a derivation from those two facts, not an SDK report.";
    } else {
      legLine = "Not reported by this SDK version";
      modelLine = "Unknown — the SDK response carried no inferenceSource.";
      dataLine = "Unknown — check the probe line and treat the text as possibly sent.";
      tagLine = "The SDK did not say which leg answered; the receipt shows that honestly.";
    }

    const rows = [
      ["Mode requested", "Hybrid — on-device preferred, cloud fallback"],
      ["On-device probe (pre-flight)", probe],
      ["Answered by", legLine],
      ["Model", modelLine],
      ["Latency", ms.toLocaleString("en-US") + " ms for the model call"],
      ["Text used", textUsedLine],
      ["Data that left this device", dataLine],
    ];
    if (derivedNote) rows.push(["Leg evidence", derivedNote]);
    if (initNote) rows.push(["On-device init note", initNote]);
    showReceipt(rows);

    els.resultTag.textContent = tagLine;
    els.resultText.textContent = answer;
    els.resultSection.hidden = false;
    setStatus("Done.");
  } finally {
    els.run.disabled = false;
  }
}

els.run.addEventListener("click", runCheck);

# Smoke test — One-Box Hybrid Check

Run this once the real Firebase config lands in `config.js`. Fill in every
blank; a step passes only when the page itself shows the expected thing.

Tester: ____________   Date: ____________
Chrome version: ____________   OS: ____________

## Step 0 — Serve the folder

- [ ] Run `python3 -m http.server 8000` in this folder (or `npm run serve`).
- [ ] Open http://localhost:8000 in Chrome. The page loads with one box,
      one button, no setup banner.

Result: PASS / FAIL    Notes: ______________________________

## Step 1 — Chrome and the on-device model

- [ ] Chrome is version 139 or higher (chrome://settings/help).
- [ ] `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` is set
      to Enabled, and Chrome was restarted after the change.
- [ ] In DevTools Console, run `await LanguageModel.availability()` and
      write the value here: ____________
      (`available`, `downloadable` or `downloading` can answer on-device;
      `unavailable` cannot.)

Result: PASS / FAIL    Notes: ______________________________

## Step 2 — Firebase config and App Check

- [ ] Real project values are in `config.js` (AI Logic set up in the
      console with the Gemini Developer API provider). Reload: the setup
      banner is gone.
- [ ] DevTools Console shows an App Check debug token line. If cloud calls
      are rejected by App Check enforcement, add that token in the console
      under App Check > Apps > Manage debug tokens, then retry.

Result: PASS / FAIL    Notes: ______________________________

## Step 3 — On-device leg (needs Step 1 to report the model as usable)

- [ ] Paste the text of `test/fixtures/dirty.txt` into the box.
- [ ] Press “Run the hybrid check”.
- [ ] The routing receipt appears and shows:
  - Mode requested: Hybrid — on-device preferred, cloud fallback.
  - Answered by: **On-device**.
  - Model: Gemini Nano (on-device, via Chrome Prompt API).
  - Latency: a number in ms.
  - Data that left this device: Nothing.
- [ ] A plain-language result appears above the receipt, tagged as
      answered on this device.

Result: PASS / FAIL    Latency seen: ____________ ms
Notes: ______________________________

## Step 4 — Cloud leg (fallback honesty)

Use a browser with no Prompt API (for example Firefox or Safari), or a
Chrome profile where Step 1 reported `unavailable`.

- [ ] Paste the same fixture text, press the button.
- [ ] The receipt shows:
  - Answered by: **Cloud (fallback)**.
  - Model: the cloud model named in `config.js`.
  - Data that left this device: the pasted text went to the cloud model.
- [ ] Nothing on the page claims the answer came from the device.

Result: PASS / FAIL    Latency seen: ____________ ms
Notes: ______________________________

## Step 5 — No-config and empty-box honesty

- [ ] Put the placeholder values back in `config.js`, reload, paste any
      text, press the button. The page states that Firebase is not
      configured and that no call was made. No result is shown.
- [ ] Empty the box and press the button. The page asks for a description
      and makes no call.

Result: PASS / FAIL    Notes: ______________________________

## Sign-off

All steps pass: YES / NO
Blocking issue, if any: ______________________________

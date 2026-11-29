# Smoke test results — 2026-11-29

Live runs against the public deployment
(https://nrupala.github.io/one-box-hybrid-check/), Firebase project
`hybrid-sanity-check`, fixture = the 609-character "dirty" architecture
text (shared password, .env in repo, single region, untested backups,
group-chat on-call, unsupervised AI agent, plain-HTTP admin panel,
forever logs). Testers: two independent cloud Chrome browsers.

## Verdict

- **Cloud leg: PASS.** Repeated end-to-end runs produced a real
  assessment via Firebase AI Logic (cloud model
  `gemini-3.5-flash-lite`), latencies 2,360 ms / 2,438 ms / 3,681 ms /
  3,650 ms across four successful runs, with the routing receipt fully
  populated.
- **App Check: PASS on the public build.** The final run used the real
  reCAPTCHA Enterprise provider (no debug token in the code) from the
  GitHub Pages domain: no attestation error, no 403.
- **On-device leg: NOT RUN.** No browser available to the testers has
  the Chrome Prompt API (probe reports `unavailable` in both), so no
  on-device answer has been observed. The app requests
  `PREFER_ON_DEVICE` and would use Gemini Nano where Chrome offers it;
  that path is code-complete and unproven live. The submission says so.

## Findings from the runs (all fixed and re-verified)

1. `gemini-2.5-flash` is retired for new users — the endpoint's own 404
   named `gemini-3.8-flash` as replacement.
2. `gemini-3.8-flash` deadline-expired server-side (503 after 179 s) on
   this tier. The shipped cloud model is the SDK's built-in hybrid
   fallback default, `gemini-3.5-flash-lite`, with a 512-token cap.
3. The v13 SDK response carried no `inferenceSource` in any run. The
   receipt now derives the cloud leg from Chrome's own probe
   (on-device unavailable + an answer returned) and labels it derived,
   with a Leg evidence row; it never presents the derivation as an SDK
   report.
4. Two test runs failed on the test browser's own stale cache, not the
   app (proven by reading the live files). The app now versions its
   module imports (`?v=`), so a stale page cannot silently run an old
   config.

## Honesty paths

- Failure receipts were observed live for the retired-model and
  deadline-expired runs: "Answered by: Nothing — the call failed", the
  error quoted verbatim, and "Data that left this device: Unknown — a
  failed cloud attempt may have sent the text. Treat it as sent."
- The no-config and empty-box paths are implemented and code-reviewed;
  they were not re-run live in this session (NOT RUN).

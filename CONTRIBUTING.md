# Contributing to zec-link-check

This project follows the contribution standards of the Zcash ecosystem
(clear commits, tests for every change, no drive-by rewrites), using the
`librustzcash` style guides as a reference for review discipline.

## Registry changes (the important part)

The registry is a trust artifact, so every change needs evidence:

- **Adding an official domain/org:** link a source that proves ownership —
  ideally the project's own already-listed site linking to it, or the
  z.cash ecosystem directory. Set `status: "verified"` only with that
  source and today's date in `checked`. Otherwise use `"unverified"`.
- **Adding a reported impersonation domain:** link a public report
  (phishing database, project warning, forum thread). Do not visit or
  interact with the suspected site to gather evidence. Status is
  `"reported"`, never a claim of first-hand verification.
- **False-positive appeal / correction:** open an issue titled
  `registry appeal: <domain>` with proof of ownership or of the error.
  Appeals are reviewed before the next registry release; a wrong entry is
  removed or downgraded with the reason recorded in the commit message.
- Edit `lib/registry.js`, then regenerate `registry.json`
  (`node tools/sync-registry.mjs`) so the test that keeps them identical
  passes.

## Code changes

- Zero dependencies is a feature: the checker must keep working offline
  from a single static folder. New dependencies need a strong reason.
- Every detection rule needs a test in `test/check.test.js`, including a
  false-positive guard (a legitimate input that must *not* be flagged).
- Verdict language stays cautious: never label anything "safe".
- Run `node --test` before opening a pull request.

## Reporting a scam link

Open an issue with the domain and where you saw it (screenshot or archived
copy if you have one). Never paste a seed phrase, viewing key, or personal
data into an issue.

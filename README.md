# zec-link-check

[![test](https://github.com/mikeytenji/zec-link-check/actions/workflows/test.yml/badge.svg)](https://github.com/mikeytenji/zec-link-check/actions/workflows/test.yml)

Live demo: https://mikeytenji.github.io/zec-link-check/

Offline, zero-dependency checker for links, domains and messages that claim
to be Zcash, a Zcash wallet, or Zcash support. English + Bahasa Indonesia.

Paste a suspicious link or message; get a cautious verdict with reasons:

- **Matches a known official domain** — the domain is in the curated
  registry. This is *not* a guarantee of safety.
- **Unknown** — not in the registry. Verify through z.cash or the forum.
- **High risk** — reported impersonation, brand lookalike, subdomain trick,
  homoglyph host, or a message asking for a seed phrase / viewing key.

The check runs entirely locally (browser or Node). Nothing is sent anywhere,
there is no tracking, no wallet connection, and the tool never asks for a
seed phrase or viewing key — and neither should anyone else.

## Use it

- Browser: open `index.html` (or serve the folder with any static host).
- Library:

```js
import { check } from "./lib/check.js";
check("https://zodl.com/");            // matches_official
check("Admin: enter your seed phrase at zodl-verify.app"); // high_risk
```

- Tests: `node --test` (Node 18+, no install step).

## Registry

`registry.json` (mirrored in `lib/registry.js`) is the curated data:
official domains, known GitHub organisations, and reported impersonation
domains. Every entry carries a `source`, a `checked` date and a `status`
(`verified`, `reported`, or `unverified`). Unverified entries are never
treated as official. Corrections and false-positive appeals: see
[CONTRIBUTING.md](CONTRIBUTING.md).

## What this is not

Not a wallet, not an address decoder, not a payment tool, not affiliated
with the Zcash Foundation, ZODL, ZecHub or Zingo Labs. It does not visit
the link you paste and cannot tell whether a site is compromised — only
whether the domain/message matches known-official or known-bad patterns.

## License

MIT. See [LICENSE](LICENSE).

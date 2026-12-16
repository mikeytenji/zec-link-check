// Curated registry for zec-link-check. Every entry carries its evidence:
// where the domain was verified, when, and its status. An entry without a
// source must be marked "unverified" and is never treated as official.
// registry.json in the repo root is the same data for non-JS consumers;
// a test asserts the two stay identical.

export const REGISTRY = {
  version: "0.1.1",
  updated: "2026-12-16",
  official: [
    {
      domain: "z.cash",
      name: "Zcash (official site, run by the Zcash Foundation)",
      status: "verified",
      source: "https://z.cash/ecosystem/zcash-foundation/",
      checked: "2026-12-15",
      note: "Subdomains such as zips.z.cash belong to the same site.",
    },
    {
      domain: "zfnd.org",
      name: "Zcash Foundation",
      status: "verified",
      source: "https://z.cash/ecosystem/zcash-foundation/",
      checked: "2026-12-15",
      note: "Includes zebra.zfnd.org (Zebra book).",
    },
    {
      domain: "zodl.com",
      name: "Zodl wallet / Zcash Open Development Lab (formerly Zashi)",
      status: "verified",
      source: "https://z.cash/ecosystem/zodl/",
      checked: "2026-12-15",
      note: "Zodl is a mobile app. There is no official Zodl web wallet; a site offering to restore a Zodl seed in the browser is impersonation.",
    },
    {
      domain: "forum.zcashcommunity.com",
      name: "Zcash Community Forum",
      status: "verified",
      source: "https://zcashcommunitygrants.org/selection/",
      checked: "2026-12-15",
      note: "Linked as the required posting venue from the official ZCG grant process page.",
    },
    {
      domain: "zcashcommunitygrants.org",
      name: "Zcash Community Grants (ZCG)",
      status: "verified",
      source: "https://zcashcommunitygrants.org/selection/",
      checked: "2026-12-15",
      note: "Official grant process page.",
    },
    {
      domain: "zechub.wiki",
      name: "ZecHub (community education hub)",
      status: "verified",
      source: "https://zechub.wiki/zcash-organizations/zcash-community-grants",
      checked: "2026-12-15",
      note: "Community-run, not the Zcash Foundation.",
    },
    {
      domain: "zingolabs.org",
      name: "Zingo Labs / Zingo! wallet",
      status: "verified",
      source: "https://zechub.wiki/zcash-organizations/zingo-labs",
      checked: "2026-12-15",
      note: "Downloads for Zingo! are linked from this site.",
    },
  ],
  // Known GitHub organisations. github.com itself is generic; only these
  // first path segments count as matching a known Zcash project.
  githubOrgs: [
    { org: "zcash", name: "Zcash core", status: "verified", source: "https://github.com/zcash/zcash", checked: "2026-12-15" },
    { org: "ZcashFoundation", name: "Zcash Foundation", status: "verified", source: "https://github.com/ZcashFoundation/zebra", checked: "2026-12-15" },
    { org: "zodl-inc", name: "Zodl", status: "verified", source: "https://github.com/zodl-inc/zodl-android", checked: "2026-12-15" },
    { org: "zingolabs", name: "Zingo Labs", status: "verified", source: "https://github.com/zingolabs/zingo-mobile", checked: "2026-12-15" },
    { org: "ZcashCommunityGrants", name: "Zcash Community Grants", status: "verified", source: "https://github.com/ZcashCommunityGrants/zcashcommunitygrants", checked: "2026-12-15" },
    { org: "ZecHub", name: "ZecHub", status: "verified", source: "https://github.com/ZecHub/zechub", checked: "2026-12-16", note: "GitHub user account (not an org) linked from the zechub.wiki contributing guide; profile blog points back to zechub.wiki. Re-verified 2026-12-16." },
  ],
  // Reported impersonation domains. "reported" means a public source flagged
  // it; this project did not visit the site. Kept as evidence, with dates,
  // so entries can be corrected or removed through the appeal process.
  reported: [
    {
      domain: "myzodl.com",
      status: "reported",
      source: "https://zecwallet.at/zcash-scams/",
      checked: "2026-12-15",
      note: "Reported as a fake Zodl web wallet, flagged Aug 2026, offline since Sep 2026 per source. Zodl has no web version.",
    },
    {
      domain: "zcash-foundation.com",
      status: "reported",
      source: "https://zecwallet.at/zcash-scams/",
      checked: "2026-12-15",
      note: "Reported as a wallet drainer impersonating the Zcash Foundation (real site: zfnd.org).",
    },
    {
      domain: "zcashfoundation.com",
      status: "reported",
      source: "https://phishdestroy.io/domain/zcashfoundation.com/",
      checked: "2026-12-15",
      note: "Classified wallet/seed phishing by PhishDestroy, last checked by them 2026-12-14. Not the Zcash Foundation (zfnd.org).",
    },
  ],
  // URL shorteners hide the real destination. Not proof of a scam by
  // themselves; the verdict is "unknown" with a warning unless combined
  // with other signals.
  shorteners: [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "rb.gy", "cutt.ly",
    "shorturl.at", "is.gd", "s.id", "rebrand.ly", "ow.ly", "buff.ly",
  ],
  // Brand words impersonators put in domains. A domain that contains one of
  // these but is not in the official list is treated as high risk.
  brands: ["zcash", "zodl", "zashi", "zingo", "zechub", "zfnd", "zecwallet", "zallet"],
};

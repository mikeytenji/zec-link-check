// zec-link-check core. Pure functions, zero dependencies, no network.
// Input: a URL, a bare domain, or a pasted message that may contain links.
// Output: a cautious verdict with machine-readable reason codes.
// Verdicts: "matches_official" | "unknown" | "high_risk".
// This tool never says a link is "safe": matching an official domain only
// means the domain is the one in the curated registry.

import { REGISTRY } from "./registry.js";

// Lookalike characters impersonators use (Cyrillic/Greek/fullwidth letters
// that render like Latin ones), mapped by code point to avoid raw bytes.
const HOMOGLYPHS = new Map([
  [0x0430, "a"], [0x0435, "e"], [0x043e, "o"], [0x0440, "p"], [0x0441, "c"],
  [0x0443, "y"], [0x0445, "x"], [0x0456, "i"], [0x0458, "j"], [0x0455, "s"],
  [0x04bb, "h"], [0x0501, "d"], [0x0261, "g"], [0x03bf, "o"], [0x03b1, "a"],
  [0x0437, "3"], [0xff41, "a"], [0xff45, "e"], [0xff4f, "o"], [0xff43, "c"],
  [0xff53, "s"], [0xff58, "x"], [0xff5a, "z"], [0x2010, "-"], [0x2215, "/"],
]);

function foldHomoglyphs(s) {
  let out = "";
  let changed = false;
  for (const ch of s) {
    const mapped = HOMOGLYPHS.get(ch.codePointAt(0));
    if (mapped !== undefined) { out += mapped; changed = true; }
    else out += ch;
  }
  return { text: out, changed };
}

// Leetspeak-ish folding for brand comparison only: z0dl -> zodl, zcash1 -> zcash.
function foldLeet(s) {
  return s.replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e")
    .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/\$/g, "s");
}

function editDistance(a, b) {
  const m = a.length, n = b.length;
  if (Math.abs(m - n) > 2) return 99;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[m][n];
}

// Minimal RFC 3492 punycode decoder so xn-- hosts can be inspected for
// homoglyphs in the browser too (URL parsers punycode-encode Unicode hosts).
function punycodeDecode(input) {
  const base = 36, tmin = 1, tmax = 26, skew = 38, damp = 700;
  const initialBias = 72, initialN = 128;
  const adapt = (delta, numPoints, first) => {
    delta = first ? Math.floor(delta / damp) : delta >> 1;
    delta += Math.floor(delta / numPoints);
    let k = 0;
    while (delta > ((base - tmin) * tmax) >> 1) {
      delta = Math.floor(delta / (base - tmin));
      k += base;
    }
    return k + Math.floor(((base - tmin + 1) * delta) / (delta + skew));
  };
  const digit = (c) => {
    const cp = c.codePointAt(0);
    if (cp >= 48 && cp <= 57) return cp - 48 + 26;
    if (cp >= 97 && cp <= 122) return cp - 97;
    if (cp >= 65 && cp <= 90) return cp - 65;
    return base;
  };
  let output = [];
  let idx = input.lastIndexOf("-");
  if (idx < 0) idx = 0;
  for (let i = 0; i < idx; i++) output.push(input[i].codePointAt(0));
  let n = initialN, i = 0, bias = initialBias;
  let pos = idx > 0 ? idx + 1 : 0;
  while (pos < input.length) {
    const oldi = i;
    let w = 1;
    for (let k = base; ; k += base) {
      if (pos >= input.length) return null;
      const d = digit(input[pos++]);
      if (d >= base) return null;
      i += d * w;
      const t = k <= bias ? tmin : k >= bias + tmax ? tmax : k - bias;
      if (d < t) break;
      w *= base - t;
    }
    const outLen = output.length + 1;
    bias = adapt(i - oldi, outLen, oldi === 0);
    if (Math.floor(i / outLen) > 0x10ffff - n) return null;
    n += Math.floor(i / outLen);
    i %= outLen;
    output.splice(i, 0, n);
    i++;
  }
  return String.fromCodePoint(...output);
}

function decodeHost(host) {
  return host.split(".").map((label) => {
    if (!label.startsWith("xn--")) return label;
    const decoded = punycodeDecode(label.slice(4));
    return decoded === null ? label : decoded;
  }).join(".");
}

const URL_RE = /(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi;
const BARE_DOMAIN_RE = /\b(?:[a-z0-9-]+\.)+(?:com|org|net|io|wiki|app|xyz|info|site|online|cash|money|exchange|support|help|live|click|link|top|club|pro|dev|co|me|id)\b(?:\/[^\s<>"')\]]*)?/gi;

export function extractLinks(text) {
  const found = new Set();
  for (const m of text.match(URL_RE) || []) found.add(m.replace(/[.,;!?]+$/, ""));
  const rest = text.replace(URL_RE, " ");
  for (const m of rest.match(BARE_DOMAIN_RE) || []) found.add(m.replace(/[.,;!?]+$/, ""));
  return [...found];
}

function parseHost(link) {
  let raw = link.trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;
  try {
    const u = new URL(raw);
    return { url: u, host: u.hostname.toLowerCase(), protocol: u.protocol, path: u.pathname };
  } catch {
    return null;
  }
}

function registrable(host) {
  const parts = host.split(".").filter(Boolean);
  return parts.length <= 2 ? host : parts.slice(-2).join(".");
}

function isOfficialHost(host, registry) {
  return registry.official.find(
    (e) => e.status === "verified" && (host === e.domain || host.endsWith("." + e.domain)),
  ) || null;
}

function checkLink(link, registry) {
  const reasons = [];
  const parsed = parseHost(link);
  if (!parsed) return { link, host: null, verdict: "unknown", reasons: [{ code: "unparseable" }] };
  const { host, protocol, path } = parsed;
  const reg = registrable(host);
  let score = 0; // >=3 high risk

  const official = isOfficialHost(host, registry);
  const reported = registry.reported.find((e) => host === e.domain || host.endsWith("." + e.domain));
  if (reported) {
    reasons.push({ code: "reported_impersonation", detail: reported.domain, source: reported.source });
    score += 5;
  }

  // Homoglyph / punycode host. URL parsers punycode-encode Unicode hosts,
  // so decode first, then look for lookalike characters.
  const decodedHost = decodeHost(host);
  const folded = foldHomoglyphs(decodedHost);
  if (folded.changed) { reasons.push({ code: "homoglyph_host", detail: folded.text }); score += 4; }
  if (host.split(".").some((p) => p.startsWith("xn--"))) {
    reasons.push({ code: "punycode_host" }); score += 2;
  }

  // Brand as subdomain of someone else's domain: zodl.com.evil.example,
  // z.cash.login.example, forum.zcashcommunity.com.evil.example
  if (!official) {
    for (const e of registry.official) {
      if (host.startsWith(e.domain + ".") || host.includes("." + e.domain + ".")) {
        reasons.push({ code: "official_domain_as_subdomain", detail: e.domain });
        score += 5;
        break;
      }
    }
  }

  // Brand word inside a non-official registrable domain.
  const regFolded = foldLeet(foldHomoglyphs(decodeHost(reg)).text).replace(/[^a-z.]/g, "");
  const regLabel = regFolded.split(".")[0];
  if (!official && !reported) {
    const brandHit = registry.brands.find((b) => regLabel.includes(b));
    if (brandHit) {
      reasons.push({ code: "brand_in_unknown_domain", detail: brandHit });
      score += 4;
    } else {
      // Near-miss of a brand word: zcah, zodd, zingoo...
      const nearBrand = registry.brands.find(
        (b) => b.length >= 4 && editDistance(regLabel.replace(/-/g, ""), b) === 1,
      );
      if (nearBrand) {
        reasons.push({ code: "lookalike_domain", detail: nearBrand });
        score += 4;
      }
      // Near-miss of an official domain label: zod1, zfndd...
      for (const e of registry.official) {
        const label = e.domain.split(".")[0].replace(/-/g, "");
        const d = editDistance(regLabel.replace(/-/g, ""), label);
        if (d === 1 && label.length >= 4) {
          reasons.push({ code: "lookalike_domain", detail: e.domain });
          score += 4;
          break;
        }
      }
    }
  }

  if (registry.shorteners.includes(reg)) {
    reasons.push({ code: "url_shortener", detail: reg });
    score += 1;
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) { reasons.push({ code: "ip_host" }); score += 2; }
  if (protocol === "http:" && !official) { reasons.push({ code: "plain_http" }); score += 1; }
  if (link.includes("@") && link.indexOf("@") < link.indexOf(host)) {
    reasons.push({ code: "userinfo_trick" }); score += 3;
  }

  // github.com is only as trustworthy as the organisation in the path.
  let githubOrg = null;
  if (reg === "github.com") {
    const org = path.split("/").filter(Boolean)[0] || "";
    githubOrg = registry.githubOrgs.find((g) => g.org.toLowerCase() === org.toLowerCase()) || null;
    if (githubOrg && githubOrg.status === "verified") {
      reasons.push({ code: "known_github_org", detail: githubOrg.org });
    } else if (org) {
      reasons.push({ code: "unknown_github_org", detail: org });
      const brandHit = registry.brands.find((b) => foldLeet(org.toLowerCase()).includes(b));
      if (brandHit) score += 3;
    }
  }

  let verdict;
  if (score >= 3) verdict = "high_risk";
  else if (official && score === 0) {
    verdict = "matches_official";
    reasons.push({ code: "official_domain", detail: official.domain, source: official.source });
  } else if (githubOrg && githubOrg.status === "verified" && score === 0) {
    verdict = "matches_official";
  } else verdict = "unknown";

  return { link, host, verdict, score, reasons };
}

// Message-level red flags, English + Bahasa Indonesia. Asking for a seed or
// viewing key is disqualifying on its own: no legitimate Zcash team, wallet
// or support agent ever needs them.
const MESSAGE_RULES = [
  {
    code: "asks_seed_phrase", weight: 5,
    re: /(seed phrase|recovery phrase|mnemonic|frasa (pemulihan|seed)|kata pemulihan|12\/24 words|24 words).{0,60}(enter|type|input|send|share|paste|masukkan|kirim|ketik|isi)|(enter|type|input|send|share|paste|masukkan|kirim|ketik|isi).{0,60}(seed phrase|recovery phrase|mnemonic|frasa (pemulihan|seed)|kata pemulihan)/i,
  },
  {
    code: "asks_viewing_or_private_key", weight: 5,
    re: /(viewing key|private key|spending key|kunci (pribadi|privat|melihat)).{0,60}(send|share|enter|paste|kirim|masukkan)|(send|share|enter|paste|kirim|masukkan).{0,60}(viewing key|private key|spending key|kunci (pribadi|privat|melihat))/i,
  },
  {
    code: "validate_or_sync_wallet", weight: 4,
    re: /(validate|verify|sync|synchroni[sz]e|rectify|migrate|upgrade).{0,30}(your )?(wallet|account)|(validasi|verifikasi|sinkronisasi|migrasi|upgrade).{0,30}(dompet|wallet|akun)/i,
  },
  {
    code: "fake_support_dm", weight: 3,
    re: /(official support|support team|admin).{0,40}(dm|direct message|message (you|me)|hubungi|chat)|(tim support|admin resmi|layanan pelanggan).{0,40}(dm|chat|hubungi|pesan)/i,
  },
  {
    code: "giveaway_urgency", weight: 3,
    re: /(giveaway|airdrop|double your|2x your|free zec|claim (now|your)|hadiah|bagi-bagi|gratis zec|klaim sekarang|gandakan).{0,80}(now|today|hurry|limited|expires|sekarang|hari ini|terbatas|segera|cepat)/i,
  },
  {
    code: "web_wallet_restore", weight: 4,
    re: /(restore|recover|import|pulihkan|impor).{0,40}(wallet|dompet).{0,40}(browser|web|online|website|situs)|(web wallet|dompet web|wallet online).{0,40}(zodl|zashi|zcash)/i,
  },
];

// Educational warnings ("never share your seed phrase", "jangan masukkan
// frasa pemulihan") mention the same words as a scam ask. For the seed/key
// rules only, a negation right before or inside the match means the message
// is warning against the act, not requesting it.
const NEGATION_RE = /(never|don't|do not|jangan|tidak pernah|tidak boleh|dilarang)/i;
const NEGATION_GUARDED = new Set(["asks_seed_phrase", "asks_viewing_or_private_key"]);

export function checkMessage(text, registry = REGISTRY) {
  const reasons = [];
  let score = 0;
  for (const rule of MESSAGE_RULES) {
    const m = rule.re.exec(text);
    if (!m) continue;
    if (NEGATION_GUARDED.has(rule.code)) {
      const context = text.slice(Math.max(0, m.index - 25), m.index) + m[0];
      if (NEGATION_RE.test(context)) continue;
    }
    reasons.push({ code: rule.code });
    score += rule.weight;
  }
  return { score, reasons };
}

export function check(input, registry = REGISTRY) {
  const text = String(input || "").trim();
  if (!text) return { verdict: "unknown", links: [], message: { score: 0, reasons: [] }, reasons: [{ code: "empty_input" }] };
  const links = extractLinks(text).map((l) => checkLink(l, registry));
  const message = checkMessage(text, registry);
  const reasons = [...message.reasons];

  let verdict;
  if (message.score >= 3 || links.some((l) => l.verdict === "high_risk")) {
    verdict = "high_risk";
  } else if (links.length > 0 && links.every((l) => l.verdict === "matches_official") && message.score === 0) {
    verdict = "matches_official";
  } else {
    verdict = "unknown";
    if (links.length === 0 && message.score === 0) reasons.push({ code: "no_link_found" });
  }
  return { verdict, links, message, reasons };
}

export { REGISTRY };

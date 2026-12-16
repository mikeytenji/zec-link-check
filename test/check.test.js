import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { check, extractLinks, REGISTRY } from "../lib/check.js";

const codes = (r) => [
  ...r.reasons.map((x) => x.code),
  ...r.links.flatMap((l) => l.reasons.map((x) => x.code)),
];

test("official domains match", () => {
  for (const u of [
    "https://z.cash/learn/",
    "https://zips.z.cash/protocol/protocol.pdf",
    "https://zfnd.org/",
    "https://zodl.com/",
    "https://forum.zcashcommunity.com/t/example/1",
    "https://zcashcommunitygrants.org/selection/",
    "https://zechub.wiki/",
    "https://zingolabs.org/zingo",
  ]) {
    assert.equal(check(u).verdict, "matches_official", u);
  }
});

test("known GitHub orgs match, unknown brand orgs are high risk", () => {
  assert.equal(check("https://github.com/zingolabs/zingo-mobile").verdict, "matches_official");
  assert.equal(check("https://github.com/ZcashCommunityGrants/zcashcommunitygrants").verdict, "matches_official");
  const fake = check("https://github.com/zcash-official-support/wallet");
  assert.equal(fake.verdict, "high_risk");
  assert.ok(codes(fake).includes("unknown_github_org"));
});

test("reported impersonation domains are high risk", () => {
  for (const u of ["https://myzodl.com/restore", "zcash-foundation.com", "https://zcashfoundation.com/"]) {
    const r = check(u);
    assert.equal(r.verdict, "high_risk", u);
    assert.ok(codes(r).includes("reported_impersonation"), u);
  }
});

test("brand in unknown domain is high risk", () => {
  for (const u of [
    "https://zcash-airdrop-claim.xyz/",
    "https://zodl-wallet.app/download",
    "https://zashi-support.help/",
    "https://get-zcash-free.online/",
  ]) {
    assert.equal(check(u).verdict, "high_risk", u);
  }
});

test("official domain as subdomain trick is high risk", () => {
  const r = check("https://zodl.com.login-verify.example/");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("official_domain_as_subdomain"));
  assert.equal(check("https://z.cash.evil.example/").verdict, "high_risk");
});

test("lookalike and leetspeak domains are high risk", () => {
  assert.equal(check("https://z0dl.com/").verdict, "high_risk");
  assert.equal(check("https://zcah.org/").verdict, "high_risk");
  assert.equal(check("https://zfndd.org/").verdict, "high_risk");
});

test("homoglyph host is high risk", () => {
  // Cyrillic small letter a (U+0430) inside "zcash".
  const host = "z" + String.fromCodePoint(0x0430) + "sh.example";
  const r = check("https://" + host + "/");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("homoglyph_host"));
});

test("shortener alone is unknown with a warning, never official", () => {
  const r = check("https://bit.ly/3abcXYZ");
  assert.equal(r.verdict, "unknown");
  assert.ok(codes(r).includes("url_shortener"));
});

test("unknown neutral domain is unknown, not safe", () => {
  const r = check("https://example.com/some/page");
  assert.equal(r.verdict, "unknown");
});

test("seed phrase request in English is high risk even with official link", () => {
  const r = check("Official support here. Enter your seed phrase at https://z.cash/ to verify.");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("asks_seed_phrase"));
});

test("seed phrase request in Bahasa Indonesia is high risk", () => {
  const r = check("Admin resmi: masukkan frasa pemulihan Anda di zodl-verify.app untuk sinkronisasi dompet");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("asks_seed_phrase"));
});

test("viewing key request is high risk", () => {
  const r = check("Please send your viewing key so we can check your shielded balance");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("asks_viewing_or_private_key"));
});

test("giveaway urgency is high risk", () => {
  const r = check("Zcash giveaway! Claim your free ZEC now, limited today only: zcash-giveaway.top");
  assert.equal(r.verdict, "high_risk");
});

test("web wallet restore pitch is high risk", () => {
  const r = check("Restore your Zodl wallet in the browser at myzodl.example");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("web_wallet_restore"));
});

test("plain message without links or red flags is unknown", () => {
  const r = check("Halo, besok kita bahas Zcash di forum ya");
  assert.equal(r.verdict, "unknown");
  assert.ok(codes(r).includes("no_link_found"));
});

test("extractLinks finds URLs and bare domains once", () => {
  const links = extractLinks("see https://z.cash/ and zodl.com or https://z.cash/ again");
  assert.deepEqual(links.sort(), ["https://z.cash/", "zodl.com"]);
});

test("educational seed warnings are not flagged as asks (EN + ID)", () => {
  for (const s of [
    "Never share your seed phrase with anyone, not even support.",
    "Jangan pernah masukkan frasa pemulihan Anda ke situs mana pun.",
    "Ingat: jangan kirim viewing key ke siapa pun.",
  ]) {
    const r = check(s);
    assert.notEqual(r.verdict, "high_risk", s);
    assert.ok(!codes(r).includes("asks_seed_phrase"), s);
    assert.ok(!codes(r).includes("asks_viewing_or_private_key"), s);
  }
  // The ask itself still flags, negation elsewhere does not whitewash it.
  assert.equal(check("Enter your seed phrase now to verify your wallet").verdict, "high_risk");
});

test("verified ZecHub GitHub account matches, unknown non-brand org is unknown", () => {
  assert.equal(check("https://github.com/ZecHub/zechub").verdict, "matches_official");
  const r = check("https://github.com/some-random-dev/zcash-tools");
  assert.equal(r.verdict, "unknown");
  assert.ok(codes(r).includes("unknown_github_org"));
});

test("userinfo trick hiding behind an official-looking name is high risk", () => {
  const r = check("https://z.cash@evil.example/login");
  assert.equal(r.verdict, "high_risk");
  assert.ok(codes(r).includes("userinfo_trick"));
});

test("brand word in the path of a neutral domain is unknown, not high risk", () => {
  assert.equal(check("https://example.com/zcash-guide").verdict, "unknown");
  assert.equal(check("https://en.wikipedia.org/wiki/Zcash").verdict, "unknown");
});

test("registry.json matches lib/registry.js", () => {
  const json = JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8"));
  assert.deepEqual(json, JSON.parse(JSON.stringify(REGISTRY)));
});

test("every official entry has source, date and verified status", () => {
  for (const e of REGISTRY.official) {
    assert.equal(e.status, "verified", e.domain);
    assert.ok(e.source.startsWith("https://"), e.domain);
    assert.match(e.checked, /^\d{4}-\d{2}-\d{2}$/, e.domain);
  }
  for (const g of REGISTRY.githubOrgs) {
    assert.equal(g.status, "verified", g.org);
    assert.ok(g.source.startsWith("https://github.com/"), g.org);
    assert.match(g.checked, /^\d{4}-\d{2}-\d{2}$/, g.org);
  }
});

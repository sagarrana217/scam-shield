// Unit tests for the Scam Check analyzer: each detector, and real-looking messages it must
// not flag. Run: node --test "scam-check/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { Analyzer } from "../js/analyzer.js";
import { ScamData } from "../js/scam-data.js";

/**
 * Titles of the signals for a message.
 *
 * :param text: The message.
 * :return: The signal titles.
 */
function titles(text) {
  return Analyzer.analyzeMessage(text).signals.map((signal) => signal.title);
}

test("every invented example is rated very likely a scam", () => {
  for (const sample of ScamData.SAMPLES) {
    const result = Analyzer.analyzeMessage(sample.text);
    assert.equal(result.verdict.level, "high", `${sample.id}: ${result.score}`);
  }
});

test("ordinary and genuine messages raise nothing", () => {
  const clean = [
    "Hi, are we still meeting for lunch at 1pm tomorrow? The train gets in at 12.",
    "Your Amazon order has shipped. Track it at https://www.amazon.in/gp/your-orders",
    "Rs 1,250 debited from A/c XX1234 on 05-12-26 to VPA grocer@okaxis. Not you? Call the number on your card.",
    "Your OTP for login is 482913. Do not share it with anyone.",
    "Meeting notes are on https://docs.google.com/document/d/abc and the slides on https://sbi.co.in/web/personal-banking",
    "Please read the public notice at https://www.incometax.gov.in/iec/foportal/ before filing.",
  ];
  for (const text of clean) {
    const result = Analyzer.analyzeMessage(text);
    assert.equal(result.verdict.level, "none", `${text} -> ${titles(text).join(", ")}`);
  }
});

test("official domains, reserved namespaces and sub-domains are recognised", () => {
  for (const url of ["https://retail.onlinesbi.sbi/x", "https://www.hdfcbank.com", "https://echallan.parivahan.gov.in", "https://www.sbi.bank.in", "https://services.example.nic.in"]) {
    const link = Analyzer.inspectLink(url);
    assert.equal(link.official, true, url);
    assert.deepEqual(link.flags, [], url);
  }
});

test("look-alike brand domains are flagged, including typos and digits", () => {
  for (const [url, brand] of [["hdfcbnak.com", "HDFC Bank"], ["sb1-yono.xyz", "State Bank of India"], ["paytrn-kyc.in", "Paytm"], ["myaadhaar-update.online", "UIDAI"], ["secure.icicibank.com.verify-login.top", "ICICI"]]) {
    const link = Analyzer.inspectLink(url);
    assert.ok(link.flags.some((flag) => flag.title.startsWith("Fake") && flag.title.includes(brand)), `${url}: ${link.flags.map((f) => f.title)}`);
  }
});

test("link tricks: IP host, punycode, shortener, APK, '@' and fake government", () => {
  assert.ok(titles("Login http://103.21.4.9/sbi").includes("Link goes to a bare IP address"));
  assert.ok(titles("Visit https://xn--hdfcbnk-9za.com now").includes("Link uses look-alike letters"));
  assert.ok(titles("Claim at tinyurl.com/abc").includes("Shortened link hides where it goes"));
  assert.ok(titles("Install https://update-app.in/yono.apk").includes("Link downloads an Android app (APK)"));
  assert.ok(titles("Go to https://www.google.com@evil.example.com/").includes("Link hides its real address after '@'"));
  assert.ok(titles("Pay at https://traffic-gov-in.com/pay").includes("Pretends to be a government site"));
});

test("UPI IDs: brand names and help-desk names are flagged, plain ones are not", () => {
  const brand = Analyzer.extract("send to sbi.care@ybl").upiIds[0];
  assert.ok(brand.flags.some((flag) => flag.title.includes("sbi")));
  const plain = Analyzer.extract("paid ravi.kumar@okaxis").upiIds[0];
  assert.deepEqual(plain.flags, []);
  assert.equal(plain.app, "okaxis");
  assert.deepEqual(Analyzer.extract("mail me at ravi@gmail.com").upiIds, []);
  // A UPI ID at the end of a sentence keeps its full stop out.
  assert.deepEqual(Analyzer.extract("Send Rs 10 to hdfc.kyc.help@ybl. Thanks").upiIds.map((upi) => upi.id), ["hdfc.kyc.help@ybl"]);
});

test("phone numbers: Indian ones are plain, foreign ones are named", () => {
  const found = Analyzer.extract("Call 98765 01234 or +92 300 1234567 or 0-9876501234").phones;
  assert.deepEqual(found.map((phone) => phone.country), ["India", "Pakistan"]);
  assert.equal(found[1].international, true);
});

test("phrases match whole words only", () => {
  // "trai" must not match "train", nor "won" match "wonderful".
  assert.deepEqual(titles("The train was wonderful and on time."), []);
});

test("refuses empty and over-long messages without throwing", () => {
  assert.equal(Analyzer.analyzeMessage("").ok, false);
  assert.equal(Analyzer.analyzeMessage(null).ok, false);
  assert.equal(Analyzer.analyzeMessage("a".repeat(Analyzer.MAX_LENGTH + 1)).ok, false);
  assert.equal(Analyzer.analyzeMessage("a".repeat(Analyzer.MAX_LENGTH)).ok, true);
});

test("reporting guide: every channel link is https and every situation resolves", () => {
  for (const channel of ScamData.CHANNELS) {
    assert.ok(!channel.link || channel.link.startsWith("https://"), channel.id);
  }
  for (const situation of ["suspicious_message", "lost_money", "shared_details", "lost_phone", "aadhaar_misuse", "spam_calls", "bank_not_helping", "organisation_incident", "all"]) {
    const channels = Analyzer.reportingGuide(situation);
    assert.ok(channels.length > 0 && channels.every(Boolean), situation);
  }
});

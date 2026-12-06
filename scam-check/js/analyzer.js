// The Scam Check analyzer. Pure functions: no page, no network, no clock. The page, the
// site actions and the action bridge all call analyzeMessage(), so the visitor, this
// site's assistant and other agent sites get the same answer for the same text.
import { ScamData } from "./scam-data.js";

/**
 * Finds the warning signs in a message and scores how likely it is to be a scam.
 */
export class Analyzer {
  /** Longest message the analyzer reads, in characters. */
  static MAX_LENGTH = 4000;

  /**
   * Verdict bands, highest first. A score at or above "min" gets that band.
   */
  static VERDICTS = [
    { level: "high", min: 60, label: "Very likely a scam", summary: "This message matches several known scam tricks. Do not click, call back, pay or share any code." },
    { level: "medium", min: 30, label: "Suspicious", summary: "This message has clear warning signs. Check with the organisation through its official app or number before doing anything." },
    { level: "low", min: 10, label: "Some warning signs", summary: "A few things here are often seen in scams. Be careful, and verify before acting." },
    { level: "none", min: 0, label: "No common scam signs found", summary: "None of the checks matched. That is not a guarantee: new scams appear all the time, so still verify unexpected requests." },
  ];

  /**
   * Analyse one message.
   *
   * :param text: The message as the visitor received it.
   * :return: {ok: true, verdict, score, signals, extracted, patterns, advice, channels} or
   *   {ok: false, reason} when there is nothing to read.
   */
  static analyzeMessage(text) {
    if (typeof text !== "string" || !text.trim()) {
      return { ok: false, reason: "Paste the message you want to check first.", field: "text" };
    }
    if (text.length > Analyzer.MAX_LENGTH) {
      return { ok: false, reason: `The message is too long. Paste at most ${Analyzer.MAX_LENGTH} characters.`, field: "text" };
    }
    const lower = Analyzer.normalise(text);
    const extracted = Analyzer.extract(text);
    const signals = [];
    const patterns = [];
    for (const pattern of ScamData.PATTERNS) {
      const hits = Analyzer.findPhrases(lower, pattern.phrases);
      if (hits.length) {
        patterns.push({ id: pattern.id, name: pattern.name, matched: hits.slice(0, 4), why: pattern.why });
        signals.push({ kind: "pattern", severity: pattern.weight >= 40 ? "high" : "medium", title: pattern.name, evidence: hits.slice(0, 4).join(", "), why: pattern.why, weight: pattern.weight + Math.min(hits.length - 1, 3) * 5 });
      }
    }
    for (const tone of ScamData.PRESSURE) {
      const hits = Analyzer.findPhrases(lower, tone.phrases);
      if (hits.length) {
        signals.push({ kind: "tone", severity: tone.weight >= 15 ? "medium" : "low", title: tone.name, evidence: hits.slice(0, 4).join(", "), why: Analyzer.toneWhy(tone.id), weight: tone.weight });
      }
    }
    for (const link of extracted.links) {
      for (const flag of link.flags) {
        signals.push({ kind: "link", severity: flag.severity, title: flag.title, evidence: link.url, why: flag.why, weight: flag.weight });
      }
    }
    for (const phone of extracted.phones) {
      if (phone.international) {
        signals.push({ kind: "contact", severity: "medium", title: `International number (${phone.country})`, evidence: phone.number, why: "Job, investment and 'customer care' scams aimed at India often use foreign WhatsApp numbers.", weight: 15 });
      }
    }
    for (const upi of extracted.upiIds) {
      for (const flag of upi.flags) {
        signals.push({ kind: "contact", severity: flag.severity, title: flag.title, evidence: upi.id, why: flag.why, weight: flag.weight });
      }
    }
    const score = Math.min(100, signals.reduce((sum, signal) => sum + signal.weight, 0));
    const verdict = Analyzer.VERDICTS.find((band) => score >= band.min);
    signals.sort((a, b) => b.weight - a.weight);
    return {
      ok: true,
      verdict: { level: verdict.level, label: verdict.label, summary: verdict.summary },
      score: score,
      signals: signals.map(Analyzer.publicSignal),
      patterns: patterns.map((pattern) => ({ id: pattern.id, name: pattern.name, matched: pattern.matched })),
      extracted: {
        links: extracted.links.map((link) => ({ url: link.url, domain: link.domain, official: link.official, flags: link.flags.map((flag) => flag.title) })),
        upiIds: extracted.upiIds.map((upi) => ({ id: upi.id, app: upi.app, flags: upi.flags.map((flag) => flag.title) })),
        phones: extracted.phones.map((phone) => ({ number: phone.number, country: phone.country })),
        emails: extracted.emails,
        amounts: extracted.amounts,
      },
      advice: Analyzer.advice(patterns, extracted, verdict.level),
      channels: Analyzer.channelsFor(verdict.level, patterns),
      note: "Automatic checks on the text only. Links are not opened. Always verify through the organisation's official app or number.",
    };
  }

  /**
   * Drop the weight, which is internal to scoring.
   *
   * :param signal: A signal with weight.
   * :return: The signal without weight.
   */
  static publicSignal(signal) {
    return { kind: signal.kind, severity: signal.severity, title: signal.title, evidence: signal.evidence, why: signal.why };
  }

  /**
   * Lowercase the text and fold the look-alike characters scammers use to dodge filters.
   *
   * :param text: The raw message.
   * :return: The folded text.
   */
  static normalise(text) {
    return text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, "\"").replace(/\s+/g, " ");
  }

  /**
   * Find which of the phrases occur in the text, as whole words.
   *
   * :param lower: The normalised text.
   * :param phrases: Lowercase phrases.
   * :return: The phrases found, in list order.
   */
  static findPhrases(lower, phrases) {
    const found = [];
    for (const phrase of phrases) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const start = /^[a-z0-9]/.test(phrase) ? "(?<![a-z0-9])" : "";
      const end = /[a-z0-9]$/.test(phrase) ? "(?![a-z0-9])" : "";
      if (new RegExp(start + escaped + end).test(lower)) {
        found.push(phrase);
      }
    }
    return found;
  }

  /**
   * Explain a tone signal.
   *
   * :param id: The PRESSURE id.
   * :return: One sentence.
   */
  static toneWhy(id) {
    return {
      urgency: "Scams rush you so you act before checking.",
      threat: "Threats of blocks, fines or arrest are used to scare people into paying.",
      secrecy: "Being told to keep it secret stops you asking family or the bank, who would spot the scam.",
      sensitive: "No bank, government office or company asks for a PIN, CVV, password or OTP in a message.",
      payment: "The message asks you to pay or move money.",
    }[id];
  }

  /**
   * Pull out links, UPI IDs, phone numbers, email addresses and amounts.
   *
   * :param text: The raw message.
   * :return: The items found, each link and UPI ID with its own warning flags.
   */
  static extract(text) {
    const emails = Analyzer.unique(text.match(/[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+\b/gi) || []).map((email) => email.toLowerCase());
    const upiIds = [];
    for (const match of text.matchAll(/(?<![a-z0-9._%+-])([a-z0-9][a-z0-9._-]{1,60})@([a-z][a-z0-9]{1,30})(?![a-z0-9@-]|\.[a-z0-9])/gi)) {
      const id = match[0].toLowerCase();
      if (!upiIds.some((upi) => upi.id === id)) {
        upiIds.push(Analyzer.inspectUpi(id, match[1].toLowerCase(), match[2].toLowerCase()));
      }
    }
    const links = [];
    const seenHosts = new Set();
    const bare = ScamData.BARE_TLDS.join("|");
    // Links with a scheme first, from the raw text, so "https://a.com@b.com" stays whole.
    // Then blank them and the email addresses, and look for www. and bare domains.
    const schemeRe = /https?:\/\/[^\s<>"']+/gi;
    const bareRe = new RegExp(`(?:www\\.[^\\s<>"']+|(?<![@a-z0-9.-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+(?:${bare})(?![a-z0-9-])(?:\\/[^\\s<>"']*)?)`, "gi");
    const blank = (m) => " ".repeat(m.length);
    const rest = text.replace(schemeRe, blank).replace(/[a-z0-9._%+-]+@[a-z0-9.-]+/gi, blank);
    const matches = [...text.matchAll(schemeRe), ...rest.matchAll(bareRe)].sort((a, b) => a.index - b.index);
    for (const match of matches) {
      const url = match[0].replace(/[.,;:!?)\]]+$/, "");
      const link = Analyzer.inspectLink(url);
      if (link && !seenHosts.has(link.url.toLowerCase())) {
        seenHosts.add(link.url.toLowerCase());
        links.push(link);
      }
    }
    const phones = [];
    for (const match of text.matchAll(/(?<![\d+])(\+\d{1,3}[\s-]?)?(\d[\d\s-]{8,14}\d)(?!\d)/g)) {
      const phone = Analyzer.inspectPhone(match[1] || "", match[2]);
      if (phone && !phones.some((p) => p.number === phone.number)) {
        phones.push(phone);
      }
    }
    const amounts = Analyzer.unique((text.match(/(?:₹|rs\.?|inr)\s?\d[\d,]*(?:\.\d+)?/gi) || []).map((amount) => amount.trim()));
    return { links: links.slice(0, 10), upiIds: upiIds.slice(0, 10), phones: phones.slice(0, 10), emails: emails.slice(0, 10), amounts: amounts.slice(0, 10) };
  }

  /**
   * Remove repeated values, keeping the first.
   *
   * :param values: Any list.
   * :return: The list without repeats.
   */
  static unique(values) {
    return [...new Set(values)];
  }

  /**
   * Read a phone number and note whether it is outside India.
   *
   * :param code: The "+NN" prefix as written, or "".
   * :param rest: The digits, with spaces or dashes.
   * :return: The number, or null when it is not a phone number.
   */
  static inspectPhone(code, rest) {
    const digits = rest.replace(/\D/g, "");
    const cc = code.replace(/\D/g, "");
    if (!cc) {
      // Indian mobiles: 10 digits from 6 to 9, optionally with a 0 or 91 in front.
      const local = digits.replace(/^(?:91|0)(?=[6-9]\d{9}$)/, "");
      if (/^[6-9]\d{9}$/.test(local)) {
        return { number: `+91 ${local.slice(0, 5)} ${local.slice(5)}`, country: "India", international: false };
      }
      // A landline or toll-free number such as 1800... is kept without a flag.
      if (digits.length >= 10 && digits.length <= 12) {
        return { number: digits, country: "unknown", international: false };
      }
      return null;
    }
    if (cc === "91") {
      return { number: `+91 ${digits}`, country: "India", international: false };
    }
    const country = ScamData.COUNTRY_CODES[cc] || `country code +${cc}`;
    return { number: `+${cc} ${digits}`, country: country, international: true };
  }

  /**
   * Check a UPI ID: an unknown app handle, or a name that pretends to be a bank or brand.
   *
   * :param id: The whole UPI ID, lowercase.
   * :param name: The part before "@".
   * :param handle: The part after "@".
   * :return: The UPI ID with its flags.
   */
  static inspectUpi(id, name, handle) {
    const flags = [];
    const known = ScamData.UPI_HANDLES.includes(handle);
    const brand = Analyzer.brandInWords(name.split(/[._-]+/));
    if (brand) {
      flags.push({ severity: "high", weight: 25, title: `UPI ID uses the name "${brand.word}"`, why: `This looks like an official ${brand.brand.name} ID, but anyone can pick any name for a UPI ID. Banks and companies do not ask you to pay a personal UPI ID.` });
    }
    if (/refund|cashback|reward|prize|helpdesk|help|support|care|desk|kyc|verify|officer|police|govt/.test(name)) {
      flags.push({ severity: "medium", weight: 15, title: "UPI ID named like a help desk or refund", why: "Refunds and support never need you to pay or approve a request to a UPI ID." });
    }
    return { id: id, app: known ? handle : "unknown app", flags: flags };
  }

  /**
   * Check one link without opening it.
   *
   * :param raw: The link as written in the message.
   * :return: The link with its host, registrable domain, whether it is official, and its
   *   flags, or null when it has no host.
   */
  static inspectLink(raw) {
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `http://${raw}`;
    let url;
    try {
      url = new URL(withScheme);
    } catch {
      return null;
    }
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!host.includes(".")) {
      return null;
    }
    const flags = [];
    const domain = Analyzer.registrableDomain(host);
    const reserved = ScamData.RESERVED.find((item) => domain.endsWith(`.${item.suffix}`) || domain === item.suffix);
    const brandOwner = ScamData.BRANDS.find((brand) => brand.domains.includes(domain) || brand.domains.includes(host));
    const official = Boolean(reserved || brandOwner);
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
      flags.push({ severity: "high", weight: 25, title: "Link goes to a bare IP address", why: "Real organisations use a domain name, not a number like 103.21.4.9." });
    }
    if (host.split(".").some((label) => label.startsWith("xn--")) || /[^\x00-\x7f]/.test(raw.split("/").slice(0, 3).join("/"))) {
      flags.push({ severity: "high", weight: 30, title: "Link uses look-alike letters", why: "The address mixes in letters from other alphabets that look like English ones, a trick to copy a real site's name." });
    }
    if (ScamData.SHORTENERS.includes(domain) || ScamData.SHORTENERS.includes(host)) {
      flags.push({ severity: "medium", weight: 15, title: "Shortened link hides where it goes", why: "Link shorteners hide the real address. Banks and government offices do not send them for payments or KYC." });
    }
    if (!official) {
      const labels = host.split(".");
      const words = labels.slice(0, -1).flatMap((label) => label.split("-"));
      const brand = Analyzer.brandInWords(words) || Analyzer.brandInLabels(labels.slice(0, -1));
      if (brand) {
        const real = brand.brand.domains[0];
        flags.push({ severity: "high", weight: 35, title: `Fake ${brand.brand.name} address`, why: `The address uses "${brand.word}" but is not ${brand.brand.name}'s domain (${real}). Anyone can register a name like this.` });
      }
      const govLike = /(?:^|[.-])(gov|govt|nic|sarkari)(?:[.-]|$)/.test(host);
      if (govLike) {
        flags.push({ severity: "high", weight: 30, title: "Pretends to be a government site", why: "Indian government sites end in .gov.in or .nic.in. This one does not." });
      }
      const tld = labels[labels.length - 1];
      if (ScamData.RISKY_TLDS.includes(tld)) {
        flags.push({ severity: "medium", weight: 15, title: `Cheap ".${tld}" domain`, why: "Domains ending like this cost very little and are often used for short-lived scam sites." });
      }
      if (ScamData.FREE_HOSTS.some((free) => host === free || host.endsWith(`.${free}`))) {
        flags.push({ severity: "low", weight: 10, title: "Free website host", why: "Anyone can make a page on this host in minutes. A bank or office would use its own domain." });
      }
      if (/^http:\/\//i.test(raw)) {
        flags.push({ severity: "low", weight: 5, title: "Not a secure (https) link", why: "Pages that ask for logins or payments use https." });
      }
    }
    if (url.username || raw.includes("@")) {
      flags.push({ severity: "high", weight: 25, title: "Link hides its real address after '@'", why: "Everything before '@' in a link is ignored, so the real site is the part after it." });
    }
    if (/\.apk(?:$|[?#])/i.test(url.pathname + url.search)) {
      flags.push({ severity: "high", weight: 35, title: "Link downloads an Android app (APK)", why: "APK files from messages can read your SMS and OTPs and take over your phone." });
    }
    if (host.split(".").length > 4) {
      flags.push({ severity: "low", weight: 5, title: "Unusually long address", why: "Long chains of sub-domains are used to push the real domain out of sight." });
    }
    return { url: raw, host: host, domain: domain, official: official, officialOwner: reserved ? reserved.who : brandOwner ? brandOwner.name : null, flags: flags };
  }

  /**
   * The registrable part of a host name, such as "sbi.co.in" for "retail.sbi.co.in".
   *
   * :param host: A lowercase host name.
   * :return: The registrable domain.
   */
  static registrableDomain(host) {
    const labels = host.split(".");
    const lastTwo = labels.slice(-2).join(".");
    if (labels.length >= 3 && ScamData.SECOND_LEVEL.includes(lastTwo)) {
      return labels.slice(-3).join(".");
    }
    return lastTwo;
  }

  /**
   * Find a brand word among the words of a host name or UPI name, allowing one typo and
   * digits used as letters ("hdfcbnak", "sb1", "paytrn").
   *
   * :param words: Lowercase words.
   * :return: {brand, word} or null.
   */
  static brandInWords(words) {
    for (const raw of words) {
      const word = Analyzer.foldDigits(raw);
      if (!word) {
        continue;
      }
      for (const brand of ScamData.BRANDS) {
        for (const key of brand.keys) {
          if (word === key || (key.length >= 5 && Analyzer.distance(word, key) <= 1)) {
            return { brand: brand, word: raw };
          }
        }
      }
    }
    return null;
  }

  /**
   * Find a long brand word inside a host label, as in "sbiyonoupdate" or "myhdfcbank".
   *
   * :param labels: Lowercase host labels, without the top-level domain.
   * :return: {brand, word} or null.
   */
  static brandInLabels(labels) {
    for (const raw of labels) {
      const label = Analyzer.foldDigits(raw.replace(/-/g, ""));
      for (const brand of ScamData.BRANDS) {
        for (const key of brand.keys) {
          if (key.length >= 4 && label.includes(key)) {
            return { brand: brand, word: key };
          }
        }
      }
    }
    return null;
  }

  /**
   * Read digits and letter pairs that scammers swap in for letters.
   *
   * :param word: A lowercase word.
   * :return: The folded word.
   */
  static foldDigits(word) {
    return word.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w");
  }

  /**
   * Levenshtein edit distance, capped for speed.
   *
   * :param a: One word.
   * :param b: Another word.
   * :return: The number of single-letter edits from a to b.
   */
  static distance(a, b) {
    if (Math.abs(a.length - b.length) > 1) {
      return 2;
    }
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i += 1) {
      let previous = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j += 1) {
        const current = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
        previous = current;
      }
    }
    return row[b.length];
  }

  /**
   * What to do now, from the patterns found and the verdict.
   *
   * :param patterns: The matched patterns.
   * :param extracted: The extracted items.
   * :param level: The verdict level.
   * :return: Short steps, most important first, without repeats.
   */
  static advice(patterns, extracted, level) {
    const steps = [];
    if (level !== "none") {
      steps.push("Do not click links, call numbers or reply to this message.");
    }
    for (const pattern of patterns) {
      const full = ScamData.PATTERNS.find((item) => item.id === pattern.id);
      steps.push(...full.advice);
    }
    if (extracted.upiIds.length && level !== "none") {
      steps.push("Do not pay or approve a request from a UPI ID in a message you did not expect.");
    }
    if (level === "high" || level === "medium") {
      steps.push("If you already paid or shared a PIN, OTP or card number, call 1930 and your bank now.");
      steps.push("Report the message on Sanchar Saathi (Chakshu) so the number can be blocked.");
    } else {
      steps.push("If unsure, contact the organisation using its official app or the number on its website.");
    }
    return Analyzer.unique(steps).slice(0, 8);
  }

  /**
   * Which reporting channels fit this result.
   *
   * :param level: The verdict level.
   * :param patterns: The matched patterns.
   * :return: The channel ids, most relevant first.
   */
  static channelsFor(level, patterns) {
    const ids = [];
    if (level === "high" || level === "medium") {
      ids.push("chakshu", "helpline_1930", "cybercrime_portal");
    }
    if (patterns.some((pattern) => ["kyc_block", "upi_collect", "otp_request", "remote_access"].includes(pattern.id))) {
      ids.push("bank");
    }
    if (patterns.some((pattern) => pattern.id === "telecom_threat")) {
      ids.push("chakshu");
    }
    return Analyzer.unique(ids);
  }

  /**
   * The reporting channels, optionally only those for one situation.
   *
   * :param situation: "suspicious_message", "lost_money", "shared_details", "lost_phone",
   *   "aadhaar_misuse", "spam_calls", "bank_not_helping", "organisation_incident" or "all".
   * :return: The channels that fit.
   */
  static reportingGuide(situation) {
    const map = {
      suspicious_message: ["chakshu", "cybercrime_portal"],
      lost_money: ["helpline_1930", "bank", "cybercrime_portal", "rbi_cms"],
      shared_details: ["bank", "helpline_1930", "cybercrime_portal"],
      lost_phone: ["ceir", "bank", "cybercrime_portal"],
      aadhaar_misuse: ["uidai", "cybercrime_portal"],
      spam_calls: ["dnd_1909", "chakshu"],
      bank_not_helping: ["rbi_cms"],
      organisation_incident: ["cert_in", "cybercrime_portal"],
    };
    const ids = map[situation] || ScamData.CHANNELS.map((channel) => channel.id);
    return ids.map((id) => ScamData.CHANNELS.find((channel) => channel.id === id));
  }
}

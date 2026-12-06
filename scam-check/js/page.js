// The Scam Check page. One page object, App.page, does everything the page can do; its
// buttons, the assistant's site actions and the tests all call the same methods.
import { Analyzer } from "./analyzer.js";
import { ScamData } from "./scam-data.js";
import { SiteConfig } from "./site-config.js";

/**
 * The page's state and operations.
 */
export class ScamCheckPage {
  /**
   * Find the page's elements and wire the buttons.
   *
   * :param doc: The page's document.
   */
  constructor(doc) {
    this.doc = doc;
    this.message = doc.getElementById("message");
    this.counter = doc.getElementById("message-count");
    this.error = doc.getElementById("message-error");
    this.report = doc.getElementById("report");
    this.reportEmpty = doc.getElementById("report-empty");
    this.verdict = doc.getElementById("verdict");
    this.verdictLabel = doc.getElementById("verdict-label");
    this.verdictScore = doc.getElementById("verdict-score");
    this.verdictSummary = doc.getElementById("verdict-summary");
    this.signalList = doc.getElementById("signal-list");
    this.foundList = doc.getElementById("found-list");
    this.adviceList = doc.getElementById("advice-list");
    this.channelList = doc.getElementById("channel-list");
    this.sampleList = doc.getElementById("sample-list");
    this.guideList = doc.getElementById("guide-list");
    this.partnerLink = doc.getElementById("partner-link");
    this.footerPartner = doc.getElementById("footer-partner");
    this.last = null;
    this.checks = 0;
    doc.getElementById("check-button").addEventListener("click", this.onCheck.bind(this));
    doc.getElementById("clear-button").addEventListener("click", this.onClear.bind(this));
    this.message.addEventListener("input", this.updateCount.bind(this));
    this.partnerLink.href = SiteConfig.PARTNER.page;
    this.footerPartner.href = SiteConfig.PARTNER.page;
    this.renderSamples();
    this.renderGuide();
    this.updateCount();
  }

  /**
   * Plain JSON the assistant reads: what the box holds, the report shown, the examples and
   * the page's facts.
   *
   * :return: A copy of the page state.
   */
  getState() {
    return {
      messageInBox: this.message.value.slice(0, Analyzer.MAX_LENGTH),
      reportShown: this.last ? { verdict: this.last.verdict.label, score: this.last.score, signals: this.last.signals.map((signal) => signal.title) } : null,
      checksThisVisit: this.checks,
      examples: ScamData.SAMPLES.map((sample) => ({ id: sample.id, label: sample.label })),
      pageFacts: {
        whatThisPageDoes: "Checks a pasted SMS, WhatsApp or email message for common Indian scam tricks: fake bank and government links, UPI tricks, foreign numbers and pressure tactics. Nothing is stored; links are never opened.",
        recoverySite: { name: SiteConfig.PARTNER.name, link: SiteConfig.PARTNER.page, what: "Step-by-step help after money was lost or details were shared." },
        reportingChannelsOnPage: ScamData.CHANNELS.map((channel) => channel.name),
        maxMessageLength: Analyzer.MAX_LENGTH,
      },
    };
  }

  /**
   * Check a message and show the report on the page.
   *
   * :param text: The message to check.
   * :return: The analysis, or {ok: false, reason, field} when the text is refused.
   */
  checkMessage(text) {
    const result = Analyzer.analyzeMessage(text);
    if (!result.ok) {
      this.showError(result.reason);
      return result;
    }
    this.message.value = text;
    this.updateCount();
    this.showError("");
    this.last = result;
    this.checks += 1;
    this.renderReport(result);
    return result;
  }

  /**
   * Empty the box and hide the report.
   *
   * :return: The new state.
   */
  clear() {
    this.message.value = "";
    this.last = null;
    this.showError("");
    this.updateCount();
    this.report.hidden = true;
    this.reportEmpty.hidden = false;
    return this.getState();
  }

  /**
   * Put an example message in the box and check it.
   *
   * :param id: A SAMPLES id.
   * :return: The analysis, or {ok: false, reason} for an unknown id.
   */
  loadSample(id) {
    const sample = ScamData.SAMPLES.find((item) => item.id === id);
    if (!sample) {
      return { ok: false, reason: `There is no example called "${id}".`, field: "id" };
    }
    return this.checkMessage(sample.text);
  }

  /** Handle the Check button. */
  onCheck() {
    const result = this.checkMessage(this.message.value);
    if (result.ok) {
      this.verdict.focus?.();
    } else {
      this.message.focus?.();
    }
  }

  /** Handle the Clear button. */
  onClear() {
    this.clear();
    this.message.focus?.();
  }

  /** Show how many characters are left. */
  updateCount() {
    const used = this.message.value.length;
    this.counter.textContent = `${used} / ${Analyzer.MAX_LENGTH}`;
  }

  /**
   * Show or clear the message under the box.
   *
   * :param text: The error, or "" to clear it.
   */
  showError(text) {
    this.error.textContent = text;
    this.error.hidden = !text;
  }

  /**
   * Draw the report.
   *
   * :param result: A successful analysis.
   */
  renderReport(result) {
    this.report.hidden = false;
    this.reportEmpty.hidden = true;
    this.verdict.className = `verdict verdict-${result.verdict.level}`;
    this.verdictLabel.textContent = result.verdict.label;
    this.verdictScore.textContent = `Risk score ${result.score} / 100`;
    this.verdictSummary.textContent = result.verdict.summary;
    this.signalList.replaceChildren(...result.signals.map((signal) => this.signalItem(signal)));
    if (!result.signals.length) {
      this.signalList.append(this.textItem("No warning signs matched."));
    }
    const found = [];
    for (const link of result.extracted.links) {
      found.push(this.textItem(`Link: ${link.url} (${link.official ? "official domain" : `domain ${link.domain}`})`));
    }
    for (const upi of result.extracted.upiIds) {
      found.push(this.textItem(`UPI ID: ${upi.id} (${upi.app})`));
    }
    for (const phone of result.extracted.phones) {
      found.push(this.textItem(`Phone: ${phone.number} (${phone.country})`));
    }
    for (const email of result.extracted.emails) {
      found.push(this.textItem(`Email: ${email}`));
    }
    for (const amount of result.extracted.amounts) {
      found.push(this.textItem(`Amount: ${amount}`));
    }
    if (!found.length) {
      found.push(this.textItem("No links, UPI IDs, phone numbers or amounts found."));
    }
    this.foundList.replaceChildren(...found);
    this.adviceList.replaceChildren(...result.advice.map((step) => this.textItem(step)));
    const channels = result.channels.map((id) => ScamData.CHANNELS.find((channel) => channel.id === id));
    this.channelList.replaceChildren(...channels.map((channel) => this.channelItem(channel)));
    if (!channels.length) {
      this.channelList.append(this.textItem("Nothing to report. Keep the message if you want to ask someone you trust."));
    }
  }

  /**
   * One warning sign as a list item.
   *
   * :param signal: A signal from the analysis.
   * :return: The list item.
   */
  signalItem(signal) {
    const item = this.doc.createElement("li");
    item.className = `signal signal-${signal.severity}`;
    const title = this.doc.createElement("strong");
    title.textContent = signal.title;
    const badge = this.doc.createElement("span");
    badge.className = "badge";
    badge.textContent = signal.severity;
    const evidence = this.doc.createElement("code");
    evidence.textContent = signal.evidence;
    const why = this.doc.createElement("p");
    why.textContent = signal.why;
    item.append(badge, title, evidence, why);
    return item;
  }

  /**
   * A plain list item.
   *
   * :param text: Its text.
   * :return: The list item.
   */
  textItem(text) {
    const item = this.doc.createElement("li");
    item.textContent = text;
    return item;
  }

  /**
   * A reporting channel as a list item, with its link.
   *
   * :param channel: A CHANNELS entry.
   * :return: The list item.
   */
  channelItem(channel) {
    const item = this.doc.createElement("li");
    const name = this.doc.createElement("strong");
    name.textContent = channel.name;
    const how = this.doc.createElement("span");
    how.className = "contact";
    how.textContent = channel.contact;
    const when = this.doc.createElement("p");
    when.textContent = channel.when;
    item.append(name, how, when);
    if (channel.link) {
      const link = this.doc.createElement("a");
      link.href = channel.link;
      link.rel = "noopener";
      link.target = "_blank";
      link.textContent = channel.link.replace(/^https:\/\//, "");
      item.append(link);
    }
    return item;
  }

  /** Draw the example buttons. */
  renderSamples() {
    const buttons = ScamData.SAMPLES.map((sample) => {
      const button = this.doc.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.textContent = sample.label;
      button.addEventListener("click", this.onSample.bind(this, sample.id));
      return button;
    });
    this.sampleList.replaceChildren(...buttons);
  }

  /**
   * Handle an example button.
   *
   * :param id: The example's id.
   */
  onSample(id) {
    this.loadSample(id);
  }

  /** Draw the "where to report" list. */
  renderGuide() {
    this.guideList.replaceChildren(...ScamData.CHANNELS.map((channel) => this.channelItem(channel)));
  }
}

/**
 * Holds the one page object, as the assistant's actions expect.
 */
export class App {
  /** The page object, created once when the page loads. */
  static page = new ScamCheckPage(document);
}

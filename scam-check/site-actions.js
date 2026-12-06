// Registers Scam Check's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The page script is imported by the same URL index.html uses, so there is one page state.
import { App } from "./js/page.js";
import { Analyzer } from "./js/analyzer.js";
import { ScamData } from "./js/scam-data.js";

/**
 * Wraps the page's own functions as actions the agents can call.
 */
class SiteActions {
  /** The situations the reporting guide knows. */
  static SITUATIONS = ["suspicious_message", "lost_money", "shared_details", "lost_phone", "aadhaar_misuse", "spam_calls", "bank_not_helping", "organisation_incident", "all"];

  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.checkMessageAction());
    actions.register(SiteActions.reportingGuideAction());
    actions.register(SiteActions.showOnPageAction());
  }

  /**
   * The read of what the page shows now.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_page_state",
      description: "Read what the Scam Check page shows now: the message in the box, the result shown, the example messages, and page facts with the Scam Recovery site's link. Call it when the visitor refers to 'the message on the page' or 'this result', or when you need the Scam Recovery link.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  /**
   * Return a fresh copy of the page state.
   *
   * :return: The page state.
   */
  static readState() {
    return App.page.getState();
  }

  /**
   * The checker, as a read: it changes nothing on the page.
   *
   * :return: The action definition.
   */
  static checkMessageAction() {
    return {
      name: "check_message",
      description: "Run Scam Check's checker on a message and return the verdict, risk score (0-100), each warning sign with the words that triggered it and why, the links, UPI IDs, phone numbers and amounts found (links are never opened), advice and reporting channel ids. Changes nothing on the page. Call it whenever the visitor shares a message, call script or link, before giving any view on it. Pass the text exactly as the visitor gave it.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: { type: "string", minLength: 1, maxLength: Analyzer.MAX_LENGTH, description: "The message, exactly as the visitor gave it." },
        },
      },
      execute: SiteActions.checkMessage,
    };
  }

  /**
   * Analyse without touching the page.
   *
   * :param args: {text}.
   * :return: The analysis or a refusal.
   */
  static checkMessage(args) {
    return Analyzer.analyzeMessage(args.text);
  }

  /**
   * The reporting guide.
   *
   * :return: The action definition.
   */
  static reportingGuideAction() {
    return {
      name: "get_reporting_guide",
      description: "Read the official Indian reporting channels for a situation (name, number or site, when to use it) and the evidence to keep. Changes nothing. Call it before saying where or how to report anything.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["situation"],
        properties: {
          situation: { type: "string", enum: SiteActions.SITUATIONS, description: "suspicious_message (nothing lost), lost_money, shared_details (OTP, PIN, card), lost_phone, aadhaar_misuse, spam_calls, bank_not_helping, organisation_incident, or all." },
        },
      },
      execute: SiteActions.reportingGuide,
    };
  }

  /**
   * Return the channels and the evidence list.
   *
   * :param args: {situation}.
   * :return: {situation, channels, evidence}.
   */
  static reportingGuide(args) {
    return { situation: args.situation, channels: Analyzer.reportingGuide(args.situation), evidence: ScamData.EVIDENCE };
  }

  /**
   * Put a message in the page's box and show its result there.
   *
   * :return: The action definition.
   */
  static showOnPageAction() {
    return {
      name: "show_on_page",
      description: "Call it only when the visitor asks you to check a message on the page or to show the result there. Puts the text in the page's message box, replacing what was there, and shows the full result on the page. Returns the same result as website_check_message, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: { type: "string", minLength: 1, maxLength: Analyzer.MAX_LENGTH, description: "The message, exactly as the visitor gave it." },
        },
      },
      execute: SiteActions.showOnPage,
    };
  }

  /**
   * Check through the page's own function, which also draws the result.
   *
   * :param args: {text}.
   * :return: The analysis or a refusal.
   */
  static showOnPage(args) {
    return App.page.checkMessage(args.text);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
export { SiteActions };

// The reads Scam Check shares with other agent sites, through its action bridge.
// When another site's assistant calls the scam_check network, the bridge loads this module
// in a hidden frame on this site's origin. The checker and the reporting guide are pure
// functions of their input and of public data, so every site may use them ("*").
import { Analyzer } from "../js/analyzer.js";
import { ScamData } from "../js/scam-data.js";

/**
 * Shares the checker and the reporting guide with any agent site.
 */
class BridgeActions {
  /**
   * Every site on the web. Both reads return only what the public page shows for the
   * text the caller sends; nothing about this site's visitors.
   */
  static EVERY_SITE = ["*"];

  /** The situations the reporting guide knows. */
  static SITUATIONS = ["suspicious_message", "lost_money", "shared_details", "lost_phone", "aadhaar_misuse", "spam_calls", "bank_not_helping", "organisation_incident", "all"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.checkMessageAction());
    actions.register(BridgeActions.reportingGuideAction());
  }

  /**
   * The checker, under the page action's name and input.
   *
   * :return: The action definition.
   */
  static checkMessageAction() {
    return {
      name: "check_message",
      description: "Run Scam Check's checker on a message and return the verdict, risk score (0-100), each warning sign with the words that triggered it and why, the links, UPI IDs, phone numbers and amounts found (links are never opened), advice and reporting channel ids. Call it whenever you are asked about a message, before giving any view on it.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: { type: "string", minLength: 1, maxLength: Analyzer.MAX_LENGTH, description: "The message, exactly as given." },
        },
      },
      execute: BridgeActions.checkMessage,
    };
  }

  /**
   * Analyse the text.
   *
   * :param args: {text}.
   * :return: The analysis or a refusal.
   */
  static checkMessage(args) {
    return Analyzer.analyzeMessage(args.text);
  }

  /**
   * The reporting guide, under the page action's name and input.
   *
   * :return: The action definition.
   */
  static reportingGuideAction() {
    return {
      name: "get_reporting_guide",
      description: "Read the official Indian reporting channels for a situation (name, number or site, when to use it) and the evidence to keep. Call it before saying where or how to report anything.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["situation"],
        properties: {
          situation: { type: "string", enum: BridgeActions.SITUATIONS, description: "suspicious_message (nothing lost), lost_money, shared_details (OTP, PIN, card), lost_phone, aadhaar_misuse, spam_calls, bank_not_helping, organisation_incident, or all." },
        },
      },
      execute: BridgeActions.reportingGuide,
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
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;

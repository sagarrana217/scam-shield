// The read Scam Recovery shares with other agent sites, through its action bridge.
// When another site's assistant calls the scam_recovery network, the bridge loads this
// module in a hidden frame on this site's origin. The playbook is a pure function of the
// situation and of public data, so every site may use it ("*"). A visitor's own case on
// this page is never shared.
import { Playbook } from "../js/playbook.js";

/**
 * Shares the recovery playbook with any agent site.
 */
class BridgeActions {
  /** Every site on the web: the plan holds only what the public page shows. */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.recoveryPlanAction());
  }

  /**
   * The playbook, under the page action's name and input.
   *
   * :return: The action definition.
   */
  static recoveryPlanAction() {
    return {
      name: "get_recovery_plan",
      description: "Return the ordered recovery steps (Do now, Today, This week) for a situation, with each step's detail and official link, and an urgent note that depends on whether money moved and how long ago. Call it before giving any advice on what to do.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["incidents", "when"],
        properties: {
          incidents: { type: "array", minItems: 1, maxItems: Playbook.INCIDENTS.length, items: { type: "string", enum: Playbook.INCIDENTS.map((incident) => incident.id) }, description: "Everything that happened." },
          when: { type: "string", enum: Playbook.WHEN.map((item) => item.id), description: "How long ago it happened. If the request does not say, use within_1_hour when money moved, else within_24_hours, and say so." },
        },
      },
      execute: BridgeActions.recoveryPlan,
    };
  }

  /**
   * Build the plan.
   *
   * :param args: {incidents, when}.
   * :return: The plan or a refusal.
   */
  static recoveryPlan(args) {
    return Playbook.buildPlan(args.incidents, args.when);
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;

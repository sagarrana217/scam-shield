// Registers Scam Recovery's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// The page script is imported by the same URL index.html uses, so there is one page state.
import { App } from "./js/page.js";
import { Playbook } from "./js/playbook.js";

/**
 * Wraps the page's own functions as actions the agents can call.
 */
class SiteActions {
  /** Incident ids, for enums. */
  static INCIDENT_IDS = Playbook.INCIDENTS.map((incident) => incident.id);

  /** "When" ids, for enums. */
  static WHEN_IDS = Playbook.WHEN.map((item) => item.id);

  /** Step ids, for enums. */
  static STEP_IDS = Playbook.STEPS.map((step) => step.id);

  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readCaseAction());
    actions.register(SiteActions.recoveryPlanAction());
    actions.register(SiteActions.startPlanAction());
    actions.register(SiteActions.markStepAction());
    actions.register(SiteActions.fillNotesAction());
    actions.register(SiteActions.resetCaseAction());
  }

  /**
   * The read of the visitor's case on this page.
   *
   * :return: The action definition.
   */
  static readCaseAction() {
    return {
      name: "get_case",
      description: "Read the visitor's case on this page: today's date, what happened and when, the plan with each step's id, title and whether it is ticked, progress, the complaint notes, the choices the page offers, and page facts with the Scam Check site's link. Call it before answering about their plan, steps or notes, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readCase,
    };
  }

  /**
   * Return a fresh copy of the case.
   *
   * :return: The case.
   */
  static readCase() {
    return App.page.getState();
  }

  /**
   * The playbook as a read: the plan for a situation, without changing the page.
   *
   * :return: The action definition.
   */
  static recoveryPlanAction() {
    return {
      name: "get_recovery_plan",
      description: "Return the ordered recovery steps (Do now, Today, This week) for a situation, with each step's detail and official link, and an urgent note that depends on whether money moved and how long ago. Changes nothing on the page. Call it before giving any advice on what to do.",
      effect: "read",
      inputSchema: SiteActions.situationSchema(),
      execute: SiteActions.recoveryPlan,
    };
  }

  /**
   * The input both plan actions take.
   *
   * :return: The JSON schema.
   */
  static situationSchema() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["incidents", "when"],
      properties: {
        incidents: { type: "array", minItems: 1, maxItems: SiteActions.INCIDENT_IDS.length, items: { type: "string", enum: SiteActions.INCIDENT_IDS }, description: "Everything that happened, from what the visitor said." },
        when: { type: "string", enum: SiteActions.WHEN_IDS, description: "How long ago it happened. Ask if the visitor has not said." },
      },
    };
  }

  /**
   * Build a plan without touching the page.
   *
   * :param args: {incidents, when}.
   * :return: The plan or a refusal.
   */
  static recoveryPlan(args) {
    return Playbook.buildPlan(args.incidents, args.when);
  }

  /**
   * Show a plan on the page.
   *
   * :return: The action definition.
   */
  static startPlanAction() {
    return {
      name: "start_plan",
      description: "Call it only when the visitor asks for their plan on the page or agrees to one. Sets what happened and when on the page and shows the checklist; steps already ticked stay ticked. Returns the case, or ok false with a reason.",
      effect: "write",
      inputSchema: SiteActions.situationSchema(),
      execute: SiteActions.startPlan,
    };
  }

  /**
   * Start the plan through the page's own function.
   *
   * :param args: {incidents, when}.
   * :return: The case or a refusal.
   */
  static startPlan(args) {
    return App.page.startPlan(args.incidents, args.when);
  }

  /**
   * Tick or untick a step.
   *
   * :return: The action definition.
   */
  static markStepAction() {
    return {
      name: "mark_step",
      description: "Call it only when the visitor asks, or says they finished or undid a step. Ticks or unticks one step of the plan on the page. The step id must be in the current plan from website_get_case. Returns the case with progress, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["stepId", "done"],
        properties: {
          stepId: { type: "string", enum: SiteActions.STEP_IDS, description: "A step id from the plan in website_get_case." },
          done: { type: "boolean", description: "True to tick it, false to untick it." },
        },
      },
      execute: SiteActions.markStep,
    };
  }

  /**
   * Tick through the page's own function.
   *
   * :param args: {stepId, done}.
   * :return: The case or a refusal.
   */
  static markStep(args) {
    return App.page.markStep(args.stepId, args.done);
  }

  /**
   * Fill the complaint notes.
   *
   * :return: The action definition.
   */
  static fillNotesAction() {
    return {
      name: "fill_complaint_notes",
      description: "Call it only when the visitor asks you to fill in or change their complaint notes. Sets the given fields on the page; fields left out keep their value. Use only facts the visitor gave. Never put their bank account number, card number, PIN, OTP or password in any field. Returns the notes and the complaint text.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          happenedAt: { type: "string", maxLength: 80, description: "Date and time it happened, as the visitor said it." },
          amount: { type: "string", maxLength: 80, description: "Amount lost, such as 'Rs 2,000', or 'none'." },
          transactionIds: { type: "string", maxLength: 300, description: "Transaction or UTR reference numbers from the bank SMS or app." },
          scammerContact: { type: "string", maxLength: 300, description: "The fraudster's phone number, UPI ID, website or account, as shown in the message." },
          summary: { type: "string", maxLength: 2000, description: "What happened, in plain first-person sentences, from what the visitor said." },
        },
      },
      execute: SiteActions.fillNotes,
    };
  }

  /**
   * Fill through the page's own function.
   *
   * :param args: Some note fields.
   * :return: The notes and complaint text, or a refusal.
   */
  static fillNotes(args) {
    return App.page.fillNotes(args);
  }

  /**
   * Clear the case: it cannot be undone.
   *
   * :return: The action definition.
   */
  static resetCaseAction() {
    return {
      name: "reset_case",
      description: "Clear the visitor's whole case from this page and browser: what happened, the plan, ticked steps and complaint notes. It cannot be undone. Call it only when the visitor asks to start over or delete their case. The browser asks the visitor to confirm.",
      effect: "irreversible",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.resetCase,
    };
  }

  /**
   * Clear through the page's own function.
   *
   * :return: {ok: true, cleared} or a refusal.
   */
  static resetCase() {
    return App.page.resetCase();
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
export { SiteActions };

// The Scam Recovery page. One page object, App.page, does everything the page can do; its
// buttons, the assistant's site actions and the tests all call the same methods.
import { Playbook } from "./playbook.js";
import { SiteConfig } from "./site-config.js";

/**
 * The visitor's case: what happened, the plan, ticked steps and complaint notes. It is kept
 * in this browser's localStorage only.
 */
export class ScamRecoveryPage {
  /** localStorage key for the case. */
  static STORE_KEY = "scam-recovery-case-v1";

  /** Complaint note fields, their element ids and longest lengths. */
  static NOTE_FIELDS = {
    happenedAt: { id: "note-when", max: 80, label: "When it happened" },
    amount: { id: "note-amount", max: 80, label: "Amount lost" },
    transactionIds: { id: "note-ids", max: 300, label: "Transaction / reference IDs" },
    scammerContact: { id: "note-contact", max: 300, label: "Fraudster's number, UPI ID or link" },
    summary: { id: "note-summary", max: 2000, label: "What happened" },
  };

  /**
   * Find the page's elements, wire the buttons and restore a saved case.
   *
   * :param doc: The page's document.
   * :param storage: Where the case is kept, or null to keep it in memory only.
   */
  constructor(doc, storage) {
    this.doc = doc;
    this.storage = storage;
    this.incidentList = doc.getElementById("incident-list");
    this.whenSelect = doc.getElementById("when");
    this.buildError = doc.getElementById("build-error");
    this.planEmpty = doc.getElementById("plan-empty");
    this.planBox = doc.getElementById("plan");
    this.urgentNote = doc.getElementById("urgent-note");
    this.progressText = doc.getElementById("progress-text");
    this.progressBar = doc.getElementById("progress-bar");
    this.phaseList = doc.getElementById("phase-list");
    this.complaintBox = doc.getElementById("complaint-text");
    this.copyStatus = doc.getElementById("copy-status");
    this.noteInputs = {};
    for (const [key, field] of Object.entries(ScamRecoveryPage.NOTE_FIELDS)) {
      this.noteInputs[key] = doc.getElementById(field.id);
      this.noteInputs[key].addEventListener("input", this.onNoteInput.bind(this));
    }
    this.incidentBoxes = {};
    this.stepBoxes = {};
    this.renderChoices();
    doc.getElementById("build-button").addEventListener("click", this.onBuild.bind(this));
    doc.getElementById("copy-button").addEventListener("click", this.onCopy.bind(this));
    doc.getElementById("reset-button").addEventListener("click", this.onReset.bind(this));
    doc.getElementById("partner-link").href = SiteConfig.PARTNER.page;
    doc.getElementById("footer-partner").href = SiteConfig.PARTNER.page;
    this.state = this.load();
    this.render();
  }

  /**
   * An empty case.
   *
   * :return: The empty case.
   */
  static emptyCase() {
    return { incidents: [], when: "", done: [], notes: { happenedAt: "", amount: "", transactionIds: "", scammerContact: "", summary: "" } };
  }

  /**
   * Read the saved case, or start an empty one.
   *
   * :return: The case.
   */
  load() {
    const empty = ScamRecoveryPage.emptyCase();
    if (!this.storage) {
      return empty;
    }
    try {
      const saved = JSON.parse(this.storage.getItem(ScamRecoveryPage.STORE_KEY) || "null");
      if (saved && Playbook.check(saved.incidents, saved.when).ok) {
        return { ...empty, ...saved, notes: { ...empty.notes, ...(saved.notes || {}) } };
      }
    } catch (error) {
      console.warn("Saved case could not be read; starting a new one.", error);
    }
    return empty;
  }

  /** Save the case in this browser. */
  save() {
    if (this.storage) {
      this.storage.setItem(ScamRecoveryPage.STORE_KEY, JSON.stringify(this.state));
    }
  }

  /**
   * The current plan, built from the case.
   *
   * :return: The plan, or null when no situation is chosen.
   */
  plan() {
    if (!this.state.incidents.length) {
      return null;
    }
    const plan = Playbook.buildPlan(this.state.incidents, this.state.when);
    return plan.ok ? plan : null;
  }

  /**
   * Plain JSON the assistant reads.
   *
   * :return: A copy of the case and the page facts.
   */
  getState() {
    const plan = this.plan();
    const done = new Set(this.state.done);
    return {
      today: ScamRecoveryPage.today(),
      incidents: plan ? plan.incidents : [],
      when: plan ? plan.when : null,
      plan: plan ? {
        urgentNote: plan.urgentNote,
        phases: plan.phases.map((phase) => ({ id: phase.id, label: phase.label, steps: phase.steps.map((step) => ({ id: step.id, title: step.title, done: done.has(step.id) })) })),
        progress: `${plan.phases.flatMap((phase) => phase.steps).filter((step) => done.has(step.id)).length} of ${plan.stepCount} steps done`,
      } : null,
      complaintNotes: { ...this.state.notes },
      choices: {
        incidents: Playbook.INCIDENTS.map((incident) => ({ id: incident.id, label: incident.label })),
        when: Playbook.WHEN.map((item) => ({ id: item.id, label: item.label })),
      },
      pageFacts: {
        whatThisPageDoes: "Builds an ordered recovery checklist for scam victims in India, tracks ticked steps, and drafts complaint text for cybercrime.gov.in. Everything stays in this browser.",
        checkerSite: { name: SiteConfig.PARTNER.name, link: SiteConfig.PARTNER.page, what: "Checks a suspicious message for scam signs." },
        emergencyNumbers: { cyberCrimeHelpline: "1930", aadhaarHelpline: "1947" },
      },
    };
  }

  /**
   * Today's date, for the model, which has no clock.
   *
   * :return: {iso, text}.
   */
  static today() {
    const now = new Date();
    const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    return { iso: iso, text: now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) };
  }

  /**
   * Set what happened and when, and show the plan. Steps already ticked stay ticked.
   *
   * :param incidents: Incident ids.
   * :param when: A WHEN id.
   * :return: The new state, or {ok: false, reason, field}.
   */
  startPlan(incidents, when) {
    const unique = [...new Set(incidents || [])];
    const plan = Playbook.buildPlan(unique, when);
    if (!plan.ok) {
      this.showBuildError(plan.reason);
      return plan;
    }
    const ids = new Set(plan.phases.flatMap((phase) => phase.steps).map((step) => step.id));
    this.state.incidents = unique;
    this.state.when = when;
    this.state.done = this.state.done.filter((id) => ids.has(id));
    this.showBuildError("");
    this.save();
    this.render();
    return { ok: true, ...this.getState() };
  }

  /**
   * Tick or untick one step of the plan.
   *
   * :param stepId: A step id from the current plan.
   * :param done: True to tick it.
   * :return: The new state, or {ok: false, reason, field}.
   */
  markStep(stepId, done) {
    const plan = this.plan();
    if (!plan) {
      return { ok: false, reason: "There is no plan yet. Choose what happened first.", field: "stepId" };
    }
    const step = plan.phases.flatMap((phase) => phase.steps).find((item) => item.id === stepId);
    if (!step) {
      return { ok: false, reason: `"${stepId}" is not a step in this plan.`, field: "stepId" };
    }
    const set = new Set(this.state.done);
    if (done) {
      set.add(stepId);
    } else {
      set.delete(stepId);
    }
    this.state.done = [...set];
    this.save();
    this.render();
    return { ok: true, step: step.title, done: Boolean(done), ...this.getState() };
  }

  /**
   * Fill some complaint notes. Fields not given keep their value.
   *
   * :param fields: Some of happenedAt, amount, transactionIds, scammerContact, summary.
   * :return: The notes and the complaint text, or {ok: false, reason, field}.
   */
  fillNotes(fields) {
    for (const [key, value] of Object.entries(fields || {})) {
      const field = ScamRecoveryPage.NOTE_FIELDS[key];
      if (!field) {
        return { ok: false, reason: `Unknown note field "${key}".`, field: key };
      }
      if (typeof value !== "string" || value.length > field.max) {
        return { ok: false, reason: `${field.label} must be text of at most ${field.max} characters.`, field: key };
      }
    }
    for (const [key, value] of Object.entries(fields || {})) {
      this.state.notes[key] = value.trim();
    }
    this.save();
    this.render();
    return { ok: true, complaintNotes: { ...this.state.notes }, complaintText: this.complaintText() };
  }

  /**
   * The complaint text from the notes and the chosen situation.
   *
   * :return: The text.
   */
  complaintText() {
    return Playbook.complaintText(this.state.notes, this.state.incidents);
  }

  /**
   * Read-only check before the case is cleared: what would be lost.
   *
   * :return: {ok: true, incidents, stepsDone, notesFilled} or {ok: false, reason}.
   */
  checkReset() {
    const notesFilled = Object.values(this.state.notes).filter((value) => value).length;
    if (!this.state.incidents.length && !notesFilled) {
      return { ok: false, reason: "There is nothing to clear: no plan and no notes." };
    }
    return { ok: true, incidents: this.state.incidents.length, stepsDone: this.state.done.length, notesFilled: notesFilled };
  }

  /**
   * Clear the whole case from the page and from this browser.
   *
   * :return: {ok: true, cleared} or the refusal from checkReset().
   */
  resetCase() {
    const check = this.checkReset();
    if (!check.ok) {
      return check;
    }
    this.state = ScamRecoveryPage.emptyCase();
    if (this.storage) {
      this.storage.removeItem(ScamRecoveryPage.STORE_KEY);
    }
    this.showBuildError("");
    this.render();
    return { ok: true, cleared: check };
  }

  /** Draw the incident checkboxes and the "when" options. */
  renderChoices() {
    const items = Playbook.INCIDENTS.map((incident) => {
      const label = this.doc.createElement("label");
      label.className = "choice";
      const box = this.doc.createElement("input");
      box.type = "checkbox";
      box.value = incident.id;
      box.name = "incident";
      this.incidentBoxes[incident.id] = box;
      const text = this.doc.createElement("span");
      text.textContent = incident.label;
      label.append(box, text);
      return label;
    });
    this.incidentList.replaceChildren(...items);
    const placeholder = this.doc.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Choose...";
    const options = Playbook.WHEN.map((item) => {
      const option = this.doc.createElement("option");
      option.value = item.id;
      option.textContent = item.label;
      return option;
    });
    this.whenSelect.replaceChildren(placeholder, ...options);
  }

  /** Draw the case: the choices, the plan and the notes. */
  render() {
    for (const [id, box] of Object.entries(this.incidentBoxes)) {
      box.checked = this.state.incidents.includes(id);
    }
    this.whenSelect.value = this.state.when;
    for (const [key, input] of Object.entries(this.noteInputs)) {
      if (input.value !== this.state.notes[key]) {
        input.value = this.state.notes[key];
      }
    }
    this.complaintBox.textContent = this.complaintText();
    const plan = this.plan();
    this.planBox.hidden = !plan;
    this.planEmpty.hidden = Boolean(plan);
    this.stepBoxes = {};
    if (!plan) {
      this.phaseList.replaceChildren();
      return;
    }
    const done = new Set(this.state.done);
    const total = plan.stepCount;
    const finished = plan.phases.flatMap((phase) => phase.steps).filter((step) => done.has(step.id)).length;
    this.urgentNote.textContent = plan.urgentNote;
    this.progressText.textContent = `${finished} of ${total} steps done`;
    this.progressBar.style.width = `${Math.round((finished / total) * 100)}%`;
    this.phaseList.replaceChildren(...plan.phases.map((phase) => this.phaseBlock(phase, done)));
  }

  /**
   * One phase of the plan with its steps.
   *
   * :param phase: A plan phase.
   * :param done: The ids of ticked steps.
   * :return: The phase element.
   */
  phaseBlock(phase, done) {
    const block = this.doc.createElement("section");
    block.className = `phase phase-${phase.id}`;
    const heading = this.doc.createElement("h3");
    heading.textContent = phase.label;
    const list = this.doc.createElement("ol");
    list.className = "steps";
    list.append(...phase.steps.map((step) => this.stepItem(step, done.has(step.id))));
    block.append(heading, list);
    return block;
  }

  /**
   * One step with its checkbox, detail and link.
   *
   * :param step: A plan step.
   * :param isDone: Whether it is ticked.
   * :return: The list item.
   */
  stepItem(step, isDone) {
    const item = this.doc.createElement("li");
    item.className = isDone ? "step done" : "step";
    const label = this.doc.createElement("label");
    const box = this.doc.createElement("input");
    box.type = "checkbox";
    box.checked = isDone;
    box.addEventListener("change", this.onStepToggle.bind(this, step.id, box));
    this.stepBoxes[step.id] = box;
    const title = this.doc.createElement("strong");
    title.textContent = step.title;
    label.append(box, title);
    const detail = this.doc.createElement("p");
    detail.textContent = step.detail;
    item.append(label, detail);
    if (step.link) {
      const link = this.doc.createElement("a");
      link.href = step.link;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = step.link.replace(/^https:\/\//, "");
      item.append(link);
    }
    return item;
  }

  /**
   * Show or clear the message under the situation form.
   *
   * :param text: The message, or "".
   */
  showBuildError(text) {
    this.buildError.textContent = text;
    this.buildError.hidden = !text;
  }

  /** Handle "Build my plan". */
  onBuild() {
    const incidents = Object.entries(this.incidentBoxes).filter(([, box]) => box.checked).map(([id]) => id);
    const result = this.startPlan(incidents, this.whenSelect.value);
    if (result.ok) {
      this.doc.getElementById("plan-heading").focus?.();
    }
  }

  /**
   * Handle a step's checkbox.
   *
   * :param stepId: The step id.
   * :param box: Its checkbox.
   */
  onStepToggle(stepId, box) {
    this.markStep(stepId, box.checked);
    this.stepBoxes[stepId]?.focus?.();
  }

  /** Handle typing in the notes: save and refresh the complaint text. */
  onNoteInput() {
    const fields = {};
    for (const [key, input] of Object.entries(this.noteInputs)) {
      fields[key] = input.value.slice(0, ScamRecoveryPage.NOTE_FIELDS[key].max);
    }
    for (const [key, value] of Object.entries(fields)) {
      this.state.notes[key] = value;
    }
    this.save();
    this.complaintBox.textContent = this.complaintText();
  }

  /** Copy the complaint text. */
  async onCopy() {
    try {
      await navigator.clipboard.writeText(this.complaintText());
      this.copyStatus.textContent = "Copied. Paste it into the complaint form, then fill in the [brackets].";
    } catch {
      this.copyStatus.textContent = "Could not copy. Select the text and copy it yourself.";
    }
  }

  /** Handle "Start over", after the page's own confirmation. */
  onReset() {
    const check = this.checkReset();
    if (!check.ok) {
      this.showBuildError(check.reason);
      return;
    }
    if (window.confirm("Clear your plan, ticked steps and complaint notes from this browser? This cannot be undone.")) {
      this.resetCase();
    }
  }
}

/**
 * Holds the one page object, as the assistant's actions expect.
 */
export class App {
  /** The page object, created once when the page loads. */
  static page = new ScamRecoveryPage(document, typeof localStorage === "undefined" ? null : localStorage);
}

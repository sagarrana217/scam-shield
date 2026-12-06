// Unit tests for the Scam Recovery playbook. Run: node --test "scam-recovery/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { Playbook } from "../js/playbook.js";

test("every incident gets a plan with the evidence and complaint steps", () => {
  for (const incident of Playbook.INCIDENTS) {
    const plan = Playbook.buildPlan([incident.id], "within_24_hours");
    assert.equal(plan.ok, true, incident.id);
    const ids = plan.phases.flatMap((phase) => phase.steps).map((step) => step.id);
    assert.ok(ids.length >= 3, `${incident.id} has only ${ids.length} steps`);
    assert.ok(ids.includes("save_evidence") && ids.includes("file_online_complaint"), incident.id);
  }
});

test("money first: 1930 and the bank lead every plan where money moved", () => {
  for (const id of ["money_sent", "card_or_netbanking", "shared_otp_pin", "task_or_investment"]) {
    const plan = Playbook.buildPlan([id], "within_1_hour");
    const now = plan.phases[0].steps.map((step) => step.id);
    assert.equal(plan.phases[0].id, "now");
    assert.deepEqual(now.slice(0, 2), ["call_1930", "call_bank"], id);
  }
});

test("phases come in order and no step repeats when incidents overlap", () => {
  const plan = Playbook.buildPlan(Playbook.INCIDENTS.map((incident) => incident.id), "older");
  assert.deepEqual(plan.phases.map((phase) => phase.id), ["now", "today", "week"]);
  const ids = plan.phases.flatMap((phase) => phase.steps).map((step) => step.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, Playbook.STEPS.length);
  assert.equal(plan.stepCount, Playbook.STEPS.length);
});

test("the urgent note depends on money and time", () => {
  assert.match(Playbook.urgentNote(["money_sent"], "within_1_hour"), /Time matters most/);
  assert.match(Playbook.urgentNote(["money_sent"], "within_3_days"), /3 working days/);
  assert.match(Playbook.urgentNote(["money_sent"], "older"), /still worth reporting/);
  assert.match(Playbook.urgentNote(["fake_police_call"], "within_1_hour"), /not in trouble/);
  assert.match(Playbook.urgentNote(["email_taken_over"], "older"), /in order/);
});

test("refuses empty, unknown and missing input", () => {
  assert.equal(Playbook.buildPlan([], "older").field, "incidents");
  assert.equal(Playbook.buildPlan(["nope"], "older").field, "incidents");
  assert.equal(Playbook.buildPlan(["money_sent"], "").field, "when");
  assert.equal(Playbook.buildPlan("money_sent", "older").ok, false);
});

test("every step names a real incident, and every link is an official https site", () => {
  const ids = new Set(Playbook.INCIDENTS.map((incident) => incident.id).concat("*"));
  for (const step of Playbook.STEPS) {
    assert.ok(step.for.every((id) => ids.has(id)), step.id);
    if (step.link) {
      assert.match(step.link, /^https:\/\/(cybercrime\.gov\.in|sancharsaathi\.gov\.in|myaadhaar\.uidai\.gov\.in|www\.rbi\.org\.in|cms\.rbi\.org\.in|stopncii\.org|faq\.whatsapp\.com)$/, step.id);
    }
  }
});

test("the complaint text keeps [brackets] for missing facts and invents nothing", () => {
  const empty = Playbook.complaintText({}, []);
  assert.match(empty, /\[date and time\]/);
  assert.match(empty, /\[what happened\]/);
  const filled = Playbook.complaintText({ amount: "Rs 500", scammerContact: "fake.help@ybl" }, ["money_sent"]);
  assert.match(filled, /Amount lost: Rs 500/);
  assert.match(filled, /fake\.help@ybl/);
  assert.match(filled, /I sent money/);
  assert.match(filled, /Transaction \/ reference IDs \(UTR\): \[IDs/);
});

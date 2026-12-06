# Fills the skill's test template for one of the two sites. Run from the project root.
import sys, re
site = sys.argv[1]
t = open('tools/agentify-website/templates/tests/agentified.test.mjs', encoding='utf-8').read()

def rep(old, new, count=1):
    global t
    assert old in t, old[:80]
    t = t.replace(old, new, count)

def cut_method(name):
    """Remove one static method (with its doc comment) from the class."""
    global t
    start = t.index(f'  static async {name}(') if f'  static async {name}(' in t else t.index(f'  static {name}(')
    doc = t.rfind('  /**', 0, start)
    end = t.index('\n  }\n', start) + len('\n  }\n')
    t = t[:doc] + t[end:].lstrip('\n')
    t = t.replace(t[doc:doc], '')

def cut_test_line(name):
    global t
    t = re.sub(r'^test\(.*AgentifiedSiteTest\.' + name + r'\);\n', '', t, flags=re.M)

if site == 'scam-check':
    rep('''// TODO: set these for the site.
const NETWORK_NAME = "<network_name>";
const READ_ACTION = "get_site_state";
const WRITE_ACTION = "add_item";
const IRREVERSIBLE_ACTION = "submit_order";''', '''const NETWORK_NAME = "scam_check";
const READ_ACTION = "get_page_state";
const WRITE_ACTION = "show_on_page";
// Scam Check has no irreversible action. A partner may have one; this name stands for it.
const IRREVERSIBLE_ACTION = "partner_irreversible_action";''')
    rep('''// TODO: if the site uses today's date, pin it here, before the page loads.
// Use the site's own hook, or add one, so tests with fixed dates pass on any day.
// Delete this comment if the site does not use today's date.
''', '')
    for m in ['arrangeIrreversibleState', 'irreversibleArguments', 'refusedCalls', 'answerDialog',
              'testIrreversibleActionNeedsConfirmation', 'testDialogShowsTheRealCall', 'testDialogAnswers',
              'testRefusedCallsOpenNoDialog', 'testBundledFormRunsNothing', 'testApprovedIrreversibleCall']:
        cut_method(m)
        cut_test_line(m)
    rep('''    // TODO: also check the line that lists what the site cannot do.''',
        '''    assert.ok(instructions.includes("This site cannot: open, visit or test links"));''')
    rep('''    // TODO: check that the irreversible action's description says to call the read again
    // in the same turn, when the call needs a version or fee from it.
''', '''    // No action here is irreversible: checking a message changes nothing that cannot be redone.
    for (const entry of registry.catalog(AgentifiedSiteTest.scope())) {
      assert.notEqual(entry.effect, "irreversible");
    }
''')
    rep('''    // TODO: use arguments that change something on this page.
    const receipt = await dispatchToolCall(ctx, entry, {
      id: "TODO-real-id",
      quantity: 2,
    }, null, []);''', '''    const text = "Your KYC is pending. Update now at http://hdfc-kyc-update.top or your account will be blocked.";
    const receipt = await dispatchToolCall(ctx, entry, { text: text }, null, []);''')
    rep('''    // TODO: check the exact change in the state, and in the element the page shows it in,
    // such as document.getElementById("cart-count").textContent.
    await assert.rejects(dispatchToolCall(ctx, entry, {
      id: "no-such-id",
      quantity: 1,
    }, null, []), /Invalid arguments/);''', '''    assert.equal(after.messageInBox, text);
    assert.equal(after.reportShown.verdict, receipt.result.verdict.label);
    assert.equal(document.getElementById("message").value, text);
    assert.equal(document.getElementById("verdict-label").textContent, receipt.result.verdict.label);
    assert.equal(document.getElementById("report").hidden, false);
    assert.ok(receipt.result.signals.some((signal) => signal.title === "Fake HDFC Bank address"));
    await assert.rejects(dispatchToolCall(ctx, entry, {
      text: "x".repeat(4001),
    }, null, []), /Invalid arguments/);''')
    rep('''  // TODO: add the other tests in "Test every action" in the skill's''', '''  /**
   * The checker read gives the same result as the page's own check, and changes nothing.
   */
  static async testCheckReadChangesNothing() {
    const loaded = await AgentifiedSiteTest.load();
    const registry = await AgentifiedSiteTest.registry();
    const ctx = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]), AgentifiedSiteTest.approve);
    const entry = await AgentifiedSiteTest.tool(loaded, ctx, "check_message");
    const before = document.snapshot();
    const state = await AgentifiedSiteTest.readState(registry);
    const text = "You won a KBC lottery of Rs 25,00,000. Pay processing fee to kbc.prize@ybl today.";
    const receipt = await dispatchToolCall(ctx, entry, { text: text }, null, []);
    assert.equal(receipt.status, "succeeded");
    assert.equal(receipt.result.verdict.level, "high");
    assert.deepEqual(receipt.result.extracted.upiIds.map((upi) => upi.id), ["kbc.prize@ybl"]);
    assert.deepEqual(document.snapshot(), before);
    assert.deepEqual(await AgentifiedSiteTest.readState(registry), state);
    const { App } = await import("../js/page.js");
    const shown = App.page.checkMessage(text);
    assert.deepEqual(shown, receipt.result);
  }

  /**
   * An empty message is refused by the page's own function with a reason, and the page
   * keeps showing the last result.
   */
  static async testEmptyMessageIsRefused() {
    const { App } = await import("../js/page.js");
    const before = App.page.getState();
    const result = App.page.checkMessage("   ");
    assert.equal(result.ok, false);
    assert.match(result.reason, /Paste the message/);
    assert.equal(document.getElementById("message-error").textContent, result.reason);
    assert.deepEqual(App.page.getState().reportShown, before.reportShown);
  }

  /**
   * The reporting guide returns official channels for each situation and the evidence list.
   */
  static async testReportingGuide() {
    const registry = await AgentifiedSiteTest.registry();
    const plan = registry.prepare({ kind: "action", action: AgentifiedSiteTest.ref(registry, "get_reporting_guide"), arguments: { situation: "lost_money" } });
    const result = (await registry.execute(plan, AgentifiedSiteTest.approve, "test-guide"))[0].result;
    assert.deepEqual(result.channels.map((channel) => channel.id), ["helpline_1930", "bank", "cybercrime_portal", "rbi_cms"]);
    assert.ok(result.evidence.length >= 4);
    for (const channel of result.channels) {
      assert.ok(!channel.link || channel.link.startsWith("https://"), channel.link);
    }
  }

  /**
   * The bridge shares exactly the two reads, with every site, and they give the same
   * answers as the page's actions.
   */
  static async testBridgeSharesTheReads() {
    const shared = await AgentifiedSiteTest.bridgeActions();
    assert.deepEqual([...shared.keys()].sort(), ["check_message", "get_reporting_guide"]);
    for (const definition of shared.values()) {
      assert.equal(definition.effect, "read");
      assert.deepEqual(definition.callerOrigins, ["*"]);
    }
    const text = "Dear customer your electricity will be disconnected tonight. Call 9876501234 immediately.";
    const { Analyzer } = await import("../js/analyzer.js");
    assert.deepEqual(await shared.get("check_message").execute({ text: text }), Analyzer.analyzeMessage(text));
  }

  /**
   * The example buttons put a message in the box and show its result.
   */
  static async testExampleButtons() {
    const { App } = await import("../js/page.js");
    const buttons = document.getElementById("sample-list").children;
    assert.equal(buttons.length, 5);
    buttons[1].dispatch("click");
    assert.match(App.page.getState().messageInBox, /electricity/);
    assert.equal(document.getElementById("verdict-label").textContent, "Very likely a scam");
  }

  // TODO: add the other tests in "Test every action" in the skill's''')
    rep('''    const registry = await AgentifiedSiteTest.registry();
    await AgentifiedSiteTest.arrangeIrreversibleState(registry);
    const before = await AgentifiedSiteTest.readState(registry);
    const item = {
      action: IRREVERSIBLE_ACTION,
      origin: "https://partner.example",
      effect: "irreversible",
      arguments: AgentifiedSiteTest.irreversibleArguments(before),
    };''', '''    const registry = await AgentifiedSiteTest.registry();
    const before = await AgentifiedSiteTest.readState(registry);
    const item = {
      action: IRREVERSIBLE_ACTION,
      origin: "https://partner.example",
      effect: "irreversible",
      arguments: {},
    };''')
    # drop the remaining TODO comment block at the end of the class
    t = re.sub(r'  // TODO: add the other tests in "Test every action".*?document\.snapshot\(\)\.\n', '', t, flags=re.S)
    t = t.rstrip('\n') + '''
test("the checker read changes nothing and matches the page", AgentifiedSiteTest.testCheckReadChangesNothing);
test("an empty message is refused with a reason", AgentifiedSiteTest.testEmptyMessageIsRefused);
test("the reporting guide lists official channels", AgentifiedSiteTest.testReportingGuide);
test("the bridge shares the two reads with every site", AgentifiedSiteTest.testBridgeSharesTheReads);
test("the example buttons check a message", AgentifiedSiteTest.testExampleButtons);
'''
    open('scam-check/tests/agentified.test.mjs', 'w', encoding='utf-8', newline='\n').write(t)

if site == 'scam-recovery':
    rep('''// TODO: set these for the site.
const NETWORK_NAME = "<network_name>";
const READ_ACTION = "get_site_state";
const WRITE_ACTION = "add_item";
const IRREVERSIBLE_ACTION = "submit_order";''', '''const NETWORK_NAME = "scam_recovery";
const READ_ACTION = "get_case";
const WRITE_ACTION = "start_plan";
const IRREVERSIBLE_ACTION = "reset_case";''')
    rep('''// TODO: if the site uses today's date, pin it here, before the page loads.
// Use the site's own hook, or add one, so tests with fixed dates pass on any day.
// Delete this comment if the site does not use today's date.
''', '''// The case reads today's date only to tell the model; no rule depends on it.
''')
    rep('''    // TODO: run the write actions needed first, for example add one item to the cart.
    // If the action takes all its input as arguments, there is nothing to arrange. Check
    // instead that a read action accepts those arguments, such as a price quote.
    const plan = registry.prepare({
      kind: "action",
      action: AgentifiedSiteTest.ref(registry, WRITE_ACTION),
      arguments: {
        id: "TODO-real-id",
        quantity: 1,
      },
    });''', '''    // A case with a plan, so clearing it would succeed.
    const plan = registry.prepare({
      kind: "action",
      action: AgentifiedSiteTest.ref(registry, WRITE_ACTION),
      arguments: {
        incidents: ["money_sent"],
        when: "within_24_hours",
      },
    });''')
    rep('''    // TODO: build valid arguments for IRREVERSIBLE_ACTION from the state.
    return {
      customerName: "Test Visitor",
      expectedVersion: state.version,
    };''', '''    // reset_case takes no arguments: it acts on the whole case the dialog describes.
    return {};''')
    rep('''    // TODO: one set of arguments for each rule of the check, that is each condition with
    // its own message, such as each name field and a bad email. For a rule about page
    // state, such as an empty cart, copy testRefusedCallsOpenNoDialog and change that
    // state through the page first.
    return [
      {
        ...AgentifiedSiteTest.irreversibleArguments(state),
        expectedVersion: state.version + 1,
      },
      {
        // A stale read gives an older version. The arranged state has changed at least
        // once, so this is 0 or more.
        ...AgentifiedSiteTest.irreversibleArguments(state),
        expectedVersion: state.version - 1,
      },
    ];''', '''    // reset_case has no arguments to refuse. Its one refusal, an empty case, depends on
    // page state: testEmptyCaseOpensNoDialog covers it.
    return [];''')
    rep('''    // TODO: also check the line that lists what the site cannot do.''',
        '''    assert.ok(instructions.includes("This site cannot: recover, trace, freeze or refund money"));''')
    rep('''    // TODO: check that the irreversible action's description says to call the read again
    // in the same turn, when the call needs a version or fee from it.
''', '''    // reset_case needs no version: the dialog shows what will be cleared when it opens.
''')
    rep('''    // TODO: use arguments that change something on this page.
    const receipt = await dispatchToolCall(ctx, entry, {
      id: "TODO-real-id",
      quantity: 2,
    }, null, []);''', '''    const receipt = await dispatchToolCall(ctx, entry, {
      incidents: ["shared_otp_pin", "installed_app"],
      when: "within_1_hour",
    }, null, []);''')
    rep('''    // TODO: check the exact change in the state, and in the element the page shows it in,
    // such as document.getElementById("cart-count").textContent.
    await assert.rejects(dispatchToolCall(ctx, entry, {
      id: "no-such-id",
      quantity: 1,
    }, null, []), /Invalid arguments/);''', '''    assert.deepEqual(after.incidents.map((incident) => incident.id), ["shared_otp_pin", "installed_app"]);
    assert.equal(after.when.id, "within_1_hour");
    const steps = after.plan.phases.flatMap((phase) => phase.steps).map((step) => step.id);
    // The order that matters: 1930 and the bank before anything else.
    assert.deepEqual(steps.slice(0, 3), ["call_1930", "call_bank", "airplane_mode_uninstall"]);
    assert.equal(document.getElementById("plan").hidden, false);
    assert.match(document.getElementById("urgent-note").textContent, /Call 1930 and your bank/);
    assert.equal(document.getElementById("progress-text").textContent, `0 of ${steps.length} steps done`);
    await assert.rejects(dispatchToolCall(ctx, entry, {
      incidents: ["no_such_incident"],
      when: "within_1_hour",
    }, null, []), /Invalid arguments/);''')
    rep('''    // TODO: if the state reader leaves out the record this action changes, such as
    // another person's booking, also read that record back, for example with a look-up
    // action, and compare everything the action writes.
''', '')
    rep('''    // TODO: first fill the page's own form with other values, so the test shows that the
    // dialog uses the call's arguments. Then check each detail against those arguments
    // and an amount worked out by hand, such as the total. Give the call every field,
    // optional ones too, with spaces around the values and choices in another order than
    // the form shows them.
''', '''    // The details count what will be lost: the arranged case has one situation.
    assert.equal(content.details["Situations chosen"], before.incidents.length);
    assert.equal(content.details["Steps ticked"], before.plan.phases.flatMap((phase) => phase.steps).filter((step) => step.done).length);
''')
    rep('''    // TODO: give the write action arguments it would accept in this state.
    const plan = [
      ...registry.prepare({
        kind: "action",
        action: AgentifiedSiteTest.ref(registry, WRITE_ACTION),
        arguments: {
          id: "TODO-real-id",
          quantity: 1,
        },
      }),''', '''    const plan = [
      ...registry.prepare({
        kind: "action",
        action: AgentifiedSiteTest.ref(registry, WRITE_ACTION),
        arguments: {
          incidents: ["blackmail"],
          when: "older",
        },
      }),''')
    rep('''    // TODO: give the page's own form the same input, submit it with
    // form.dispatch("submit"), and compare every field the two stored, not just the
    // receipt. If the first call uses up what the second needs, such as a room, undo it
    // through the page in between. Then check that the page's form is back on its
    // defaults, if the page resets it.''', '''    const after = await AgentifiedSiteTest.readState(registry);
    assert.deepEqual(after.incidents, []);
    assert.equal(after.plan, null);
    assert.deepEqual(Object.values(after.complaintNotes).filter(Boolean), []);
    assert.equal(document.getElementById("plan").hidden, true);
    // The page's own "Start over" button, after its confirm(), leaves the same empty case.
    await AgentifiedSiteTest.arrangeIrreversibleState(registry);
    globalThis.window = { confirm: () => true };
    document.getElementById("reset-button").dispatch("click");
    delete globalThis.window;
    assert.deepEqual(await AgentifiedSiteTest.readState(registry), after);''')
    rep('''  // TODO: add the other tests in "Test every action" in the skill's''', '''  /**
   * With nothing in the case, reset_case opens no dialog, gives the site's reason and
   * changes nothing.
   */
  static async testEmptyCaseOpensNoDialog() {
    const loaded = await AgentifiedSiteTest.load();
    const registry = await AgentifiedSiteTest.registry();
    const { App } = await import("../js/page.js");
    if (App.page.checkReset().ok) {
      App.page.resetCase();
    }
    const before = await AgentifiedSiteTest.readState(registry);
    const ctx = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]), AssistantMount.review);
    const entry = await AgentifiedSiteTest.tool(loaded, ctx, IRREVERSIBLE_ACTION);
    const content = AssistantMount.dialogContent({ action: IRREVERSIBLE_ACTION, origin: BASE, effect: "irreversible", arguments: {} });
    assert.equal(content.refusal, "There is nothing to clear: no plan and no notes.");
    const dialogs = document.body.children.length;
    const call = dispatchToolCall(ctx, entry, {}, null, []);
    assert.equal(document.body.children.length, dialogs, "A dialog opened for an empty case.");
    await assert.rejects(call, { message: content.refusal });
    const approved = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]), AgentifiedSiteTest.approve);
    const direct = await dispatchToolCall(approved, await AgentifiedSiteTest.tool(loaded, approved, IRREVERSIBLE_ACTION), {}, null, []);
    assert.equal(direct.result.reason, content.refusal);
    assert.deepEqual(await AgentifiedSiteTest.readState(registry), before);
  }

  /**
   * mark_step ticks and unticks a step in the plan, keeps ticks when the plan grows, and
   * refuses a step that is not in the plan without changing anything.
   */
  static async testMarkStep() {
    const loaded = await AgentifiedSiteTest.load();
    const registry = await AgentifiedSiteTest.registry();
    const ctx = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]), AgentifiedSiteTest.approve);
    const start = await AgentifiedSiteTest.tool(loaded, ctx, "start_plan");
    const mark = await AgentifiedSiteTest.tool(loaded, ctx, "mark_step");
    await dispatchToolCall(ctx, start, { incidents: ["money_sent"], when: "within_3_days" }, null, []);
    AgentifiedSiteTest.clearFocus();
    const ticked = await dispatchToolCall(ctx, mark, { stepId: "call_1930", done: true }, null, []);
    assert.equal(ticked.result.ok, true);
    assert.deepEqual(AgentifiedSiteTest.focusedIds(), [], "website_mark_step moved focus.");
    assert.match(document.getElementById("progress-text").textContent, /^1 of \\d+ steps done$/);
    const before = await AgentifiedSiteTest.readState(registry);
    const refused = await dispatchToolCall(ctx, mark, { stepId: "block_imei_ceir", done: true }, null, []);
    assert.equal(refused.result.ok, false);
    assert.match(refused.result.reason, /not a step in this plan/);
    assert.deepEqual(await AgentifiedSiteTest.readState(registry), before);
    // Adding a situation keeps the tick; the step is still in the plan.
    const grown = await dispatchToolCall(ctx, start, { incidents: ["money_sent", "phone_or_sim_lost"], when: "within_3_days" }, null, []);
    const done = grown.result.plan.phases.flatMap((phase) => phase.steps).filter((step) => step.done).map((step) => step.id);
    assert.deepEqual(done, ["call_1930"]);
    const unticked = await dispatchToolCall(ctx, mark, { stepId: "call_1930", done: false }, null, []);
    assert.match(unticked.result.plan.progress, /^0 of/);
  }

  /**
   * fill_complaint_notes sets only the given fields, builds the complaint text, refuses
   * over-long input through the schema and keeps [brackets] for what is missing.
   */
  static async testFillNotes() {
    const loaded = await AgentifiedSiteTest.load();
    const registry = await AgentifiedSiteTest.registry();
    const ctx = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]), AgentifiedSiteTest.approve);
    const fill = await AgentifiedSiteTest.tool(loaded, ctx, "fill_complaint_notes");
    const first = await dispatchToolCall(ctx, fill, { amount: "  Rs 2,000 ", summary: "I paid a redelivery fee on a fake courier link." }, null, []);
    assert.equal(first.result.ok, true);
    assert.equal(first.result.complaintNotes.amount, "Rs 2,000");
    const second = await dispatchToolCall(ctx, fill, { transactionIds: "UTR 634512345678" }, null, []);
    assert.equal(second.result.complaintNotes.amount, "Rs 2,000", "A field left out was changed.");
    const text = second.result.complaintText;
    assert.match(text, /Amount lost: Rs 2,000/);
    assert.match(text, /UTR 634512345678/);
    assert.match(text, /Date and time of incident: \\[date and time\\]/);
    assert.match(text, /Name: \\[your name\\]/);
    assert.equal(document.getElementById("note-amount").value, "Rs 2,000");
    assert.equal(document.getElementById("complaint-text").textContent, text);
    await assert.rejects(dispatchToolCall(ctx, fill, { summary: "x".repeat(2001) }, null, []), /Invalid arguments/);
    await assert.rejects(dispatchToolCall(ctx, fill, { name: "Someone" }, null, []), /Unexpected arguments/);
  }

  /**
   * The playbook read gives the same plan as the page and changes nothing; the bridge
   * shares only that read, with every site.
   */
  static async testPlaybookReadAndBridge() {
    const loaded = await AgentifiedSiteTest.load();
    const registry = await AgentifiedSiteTest.registry();
    const ctx = AgentifiedSiteTest.context(loaded, registry, new ScriptedModel([]), AgentifiedSiteTest.approve);
    const entry = await AgentifiedSiteTest.tool(loaded, ctx, "get_recovery_plan");
    const before = await AgentifiedSiteTest.readState(registry);
    const snapshot = document.snapshot();
    const args = { incidents: ["fake_police_call"], when: "within_1_hour" };
    const receipt = await dispatchToolCall(ctx, entry, args, null, []);
    assert.equal(receipt.result.phases[0].steps[0].id, "end_the_call");
    assert.match(receipt.result.urgentNote, /not in trouble/);
    assert.deepEqual(document.snapshot(), snapshot);
    assert.deepEqual(await AgentifiedSiteTest.readState(registry), before);
    const shared = await AgentifiedSiteTest.bridgeActions();
    assert.deepEqual([...shared.keys()], ["get_recovery_plan"]);
    assert.deepEqual(shared.get("get_recovery_plan").callerOrigins, ["*"]);
    assert.deepEqual(await shared.get("get_recovery_plan").execute(args), receipt.result);
  }

  /**
   * The page's own form builds the same plan as start_plan, and refuses an empty choice
   * with its message.
   */
  static async testPageFormBuildsThePlan() {
    const { App } = await import("../js/page.js");
    App.page.incidentBoxes.email_taken_over.checked = false;
    for (const box of Object.values(App.page.incidentBoxes)) {
      box.checked = false;
    }
    document.getElementById("when").value = "older";
    document.getElementById("build-button").dispatch("click");
    assert.equal(document.getElementById("build-error").textContent, "Choose at least one thing that happened.");
    App.page.incidentBoxes.email_taken_over.checked = true;
    document.getElementById("build-button").dispatch("click");
    assert.equal(document.getElementById("build-error").hidden, true);
    const state = App.page.getState();
    assert.deepEqual(state.incidents.map((incident) => incident.id), ["email_taken_over"]);
    assert.ok(state.plan.phases.flatMap((phase) => phase.steps).some((step) => step.id === "recover_email"));
  }

  // TODO: add the other tests in "Test every action" in the skill's''')
    t = re.sub(r'  // TODO: add the other tests in "Test every action".*?document\.snapshot\(\)\.\n', '', t, flags=re.S)
    t = t.replace('''// This one changes the page for good, so it runs last.''', '''test("an empty case opens no dialog and gives the site's reason", AgentifiedSiteTest.testEmptyCaseOpensNoDialog);
test("mark_step ticks steps in the plan only", AgentifiedSiteTest.testMarkStep);
test("fill_complaint_notes fills only the given fields", AgentifiedSiteTest.testFillNotes);
test("the playbook read matches the page and the bridge", AgentifiedSiteTest.testPlaybookReadAndBridge);
test("the page's own form builds the plan", AgentifiedSiteTest.testPageFormBuildsThePlan);
// This one clears the case, so it runs last.''')
    open('scam-recovery/tests/agentified.test.mjs', 'w', encoding='utf-8', newline='\n').write(t)

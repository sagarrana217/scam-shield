// The Scam Recovery playbook: what to do, in what order, after a scam in India. Plain data
// and pure functions: the page, the site actions and the action bridge all build plans
// with buildPlan(), so the visitor, this site's assistant and other agent sites get the
// same steps for the same situation.

/**
 * Incidents, steps and the plan builder.
 */
export class Playbook {
  /** What can have happened. */
  static INCIDENTS = [
    { id: "money_sent", label: "I sent money (UPI, bank transfer or wallet)" },
    { id: "card_or_netbanking", label: "Money left my account by card or net banking" },
    { id: "shared_otp_pin", label: "I shared an OTP, PIN, CVV or password" },
    { id: "installed_app", label: "I installed an app or shared my screen" },
    { id: "task_or_investment", label: "I paid into a job, task or investment scheme" },
    { id: "fake_police_call", label: "Fake police / CBI / 'digital arrest' call" },
    { id: "shared_id_documents", label: "I shared Aadhaar, PAN or ID photos" },
    { id: "account_taken_over", label: "My WhatsApp or social media account was taken over" },
    { id: "email_taken_over", label: "My email account was taken over" },
    { id: "phone_or_sim_lost", label: "My phone was lost or stolen, or my SIM suddenly stopped working" },
    { id: "blackmail", label: "Someone is blackmailing me with photos or videos" },
  ];

  /** How long ago it happened. */
  static WHEN = [
    { id: "within_1_hour", label: "Less than an hour ago" },
    { id: "within_24_hours", label: "Today (within 24 hours)" },
    { id: "within_3_days", label: "In the last 3 days" },
    { id: "older", label: "More than 3 days ago" },
  ];

  /** The phases of a plan, in order. */
  static PHASES = [
    { id: "now", label: "Do now" },
    { id: "today", label: "Today" },
    { id: "week", label: "This week" },
  ];

  /** Incidents in which money has moved or may move from the visitor's account. */
  static MONEY = ["money_sent", "card_or_netbanking", "shared_otp_pin", "installed_app", "task_or_investment"];

  /**
   * Every step. "for" lists the incidents it applies to; "rank" orders steps inside a
   * phase (lower first). Links are official services only.
   */
  static STEPS = [
    { id: "end_the_call", phase: "now", rank: 1, for: ["fake_police_call"], title: "End the call and do not pay", detail: "No police, CBI, ED, customs or court in India arrests anyone over a video call or asks you to move money to a 'safe' or 'verification' account. Hang up, even if they say you must stay on the call.", link: "" },
    { id: "call_1930", phase: "now", rank: 2, for: ["money_sent", "card_or_netbanking", "shared_otp_pin", "installed_app", "task_or_investment", "fake_police_call"], title: "Call 1930, the National Cyber Crime Helpline", detail: "Report the fraud by phone and give the transaction details. The sooner it is reported, the better the chance the money can be held before it moves on. Note the acknowledgement number they give you.", link: "https://cybercrime.gov.in" },
    { id: "call_bank", phase: "now", rank: 3, for: ["money_sent", "card_or_netbanking", "shared_otp_pin", "installed_app", "task_or_investment"], title: "Call your bank and block cards, UPI and net banking", detail: "Use the number printed on your card or in the bank's official app, never one from a message or a search ad. Ask them to block the card, UPI and net banking and to raise a fraud complaint. Note the complaint number.", link: "" },
    { id: "airplane_mode_uninstall", phase: "now", rank: 4, for: ["installed_app"], title: "Turn on airplane mode, then uninstall the app", detail: "Cut the internet first so the other person loses control, then remove the screen-sharing or unknown app (Settings, then Apps). Do not open it again.", link: "" },
    { id: "stop_paying", phase: "now", rank: 5, for: ["task_or_investment", "fake_police_call", "blackmail"], title: "Stop all further payments", detail: "'Fees', 'taxes' or 'deposits' to release your money, close a case or stop a leak are part of the scam. Paying more does not get money back and usually leads to more demands.", link: "" },
    { id: "block_sim", phase: "now", rank: 6, for: ["phone_or_sim_lost"], title: "Call your mobile operator to block the SIM", detail: "From another phone, ask your operator to block the SIM at once and to issue a replacement. A SIM that suddenly stops working can mean someone has taken your number to receive your OTPs.", link: "" },
    { id: "recover_whatsapp", phase: "now", rank: 7, for: ["account_taken_over"], title: "Take your WhatsApp back by verifying your number", detail: "Reinstall WhatsApp and verify your number with the SMS code; this logs the other person out. Then turn on two-step verification (Settings, Account). For other social apps, use the app's own 'hacked account' help.", link: "https://faq.whatsapp.com" },
    { id: "warn_contacts", phase: "now", rank: 8, for: ["account_taken_over", "email_taken_over"], title: "Warn your contacts another way", detail: "Call or message your family and friends from another account: they should not send money or codes to anyone writing as you.", link: "" },
    { id: "do_not_reply_blackmail", phase: "now", rank: 9, for: ["blackmail"], title: "Do not reply or pay; keep the messages", detail: "Stop talking to the blackmailer and do not delete the chat: you need it as evidence. You are not the one at fault, and help is available.", link: "" },
    { id: "save_evidence", phase: "today", rank: 1, for: ["*"], title: "Save the evidence", detail: "Take screenshots showing the sender and the time; copy their number, UPI ID or link as text; keep transaction IDs (UTR), bank SMS and emails. Do not delete chats.", link: "" },
    { id: "change_passwords", phase: "today", rank: 2, for: ["shared_otp_pin", "installed_app", "email_taken_over", "card_or_netbanking"], title: "Change passwords and PINs from a safe device", detail: "Use a different phone or computer. Change your net banking password, UPI PIN, email password and any password you typed while the other person could see your screen. Turn on two-step verification.", link: "" },
    { id: "recover_email", phase: "today", rank: 3, for: ["email_taken_over"], title: "Recover the email account and check its settings", detail: "Use the provider's official account recovery page. Then check the recovery phone and email, forwarding rules, and signed-in devices, and remove anything you do not recognise.", link: "" },
    { id: "file_online_complaint", phase: "today", rank: 4, for: ["*"], title: "File a complaint at cybercrime.gov.in", detail: "Complete the complaint online, or the one started on 1930, with your evidence. Keep the acknowledgement number. Use the complaint notes on this page to prepare the text.", link: "https://cybercrime.gov.in" },
    { id: "written_bank_complaint", phase: "today", rank: 5, for: ["money_sent", "card_or_netbanking", "shared_otp_pin"], title: "Send your bank a written fraud complaint", detail: "Email or write to the bank with the transaction IDs and your 1930 and portal numbers. For transactions you did not authorise, RBI rules limit your liability when you report quickly: within 3 working days is best.", link: "https://www.rbi.org.in" },
    { id: "police_complaint_phone", phase: "today", rank: 6, for: ["phone_or_sim_lost"], title: "Report the lost or stolen phone to the police", detail: "File a police complaint (online where your state allows it). You need its copy to block the phone.", link: "" },
    { id: "block_imei_ceir", phase: "today", rank: 7, for: ["phone_or_sim_lost"], title: "Block the phone on Sanchar Saathi (CEIR)", detail: "Block the phone's IMEI with the police complaint copy, so it cannot be used on Indian networks. You can unblock it if it is found.", link: "https://sancharsaathi.gov.in" },
    { id: "lock_aadhaar_biometrics", phase: "today", rank: 8, for: ["shared_id_documents"], title: "Lock your Aadhaar biometrics", detail: "Lock biometrics in myAadhaar or the mAadhaar app, and check your Aadhaar authentication history for uses you do not recognise. UIDAI helpline: 1947.", link: "https://myaadhaar.uidai.gov.in" },
    { id: "report_on_chakshu", phase: "today", rank: 9, for: ["fake_police_call", "task_or_investment", "installed_app", "shared_otp_pin"], title: "Report the number or message on Sanchar Saathi (Chakshu)", detail: "Report the call, SMS or WhatsApp that started it, so the number can be checked and blocked.", link: "https://sancharsaathi.gov.in" },
    { id: "report_in_app", phase: "today", rank: 10, for: ["account_taken_over", "blackmail"], title: "Report the account in the app", detail: "Use the app's 'Report' option on the account that contacted you or took over yours.", link: "" },
    { id: "stopncii", phase: "today", rank: 11, for: ["blackmail"], title: "Ask platforms to block intimate images (adults)", detail: "If the images are of you as an adult, StopNCII.org can create a fingerprint of them, without uploading them, that partner platforms use to block them. For images of anyone under 18, report on cybercrime.gov.in.", link: "https://stopncii.org" },
    { id: "tell_family", phase: "today", rank: 12, for: ["fake_police_call", "task_or_investment", "blackmail"], title: "Tell someone you trust", detail: "Scammers depend on secrecy and shame. Telling family or a friend makes it much harder for them to keep pressuring you.", link: "" },
    { id: "check_connections_in_name", phase: "week", rank: 1, for: ["shared_id_documents", "phone_or_sim_lost"], title: "Check mobile connections in your name", detail: "On Sanchar Saathi, see every mobile number registered with your ID and report any that are not yours.", link: "https://sancharsaathi.gov.in" },
    { id: "check_credit_report", phase: "week", rank: 2, for: ["shared_id_documents", "shared_otp_pin", "card_or_netbanking"], title: "Check your credit report for loans you did not take", detail: "Each credit bureau gives you one free full report a year. Look for loans or cards you did not apply for, and dispute them.", link: "" },
    { id: "check_phone_apps", phase: "week", rank: 3, for: ["installed_app"], title: "Check the phone for hidden control", detail: "Look in Settings for apps with accessibility or device-admin permission that you do not recognise. If unsure, back up your photos and reset the phone to factory settings.", link: "" },
    { id: "follow_up", phase: "week", rank: 4, for: ["money_sent", "card_or_netbanking", "shared_otp_pin", "installed_app", "task_or_investment"], title: "Follow up with your complaint numbers", detail: "Ask the bank and the cyber cell for updates, quoting your numbers. If the bank does not reply within 30 days, or you disagree with its reply, complain to the RBI.", link: "https://cms.rbi.org.in" },
  ];

  /**
   * Check a situation.
   *
   * :param incidents: Incident ids.
   * :param when: A WHEN id.
   * :return: {ok: true} or {ok: false, reason, field}.
   */
  static check(incidents, when) {
    if (!Array.isArray(incidents) || incidents.length === 0) {
      return { ok: false, reason: "Choose at least one thing that happened.", field: "incidents" };
    }
    const unknown = incidents.filter((id) => !Playbook.INCIDENTS.some((incident) => incident.id === id));
    if (unknown.length) {
      return { ok: false, reason: `Unknown situation: ${unknown.join(", ")}.`, field: "incidents" };
    }
    if (!Playbook.WHEN.some((item) => item.id === when)) {
      return { ok: false, reason: "Choose when it happened.", field: "when" };
    }
    return { ok: true };
  }

  /**
   * Build the ordered plan for a situation.
   *
   * :param incidents: Incident ids.
   * :param when: A WHEN id.
   * :return: {ok: true, incidents, when, urgentNote, phases: [{id, label, steps}]} or a refusal.
   */
  static buildPlan(incidents, when) {
    const checked = Playbook.check(incidents, when);
    if (!checked.ok) {
      return checked;
    }
    const chosen = Playbook.INCIDENTS.filter((incident) => incidents.includes(incident.id));
    const steps = Playbook.STEPS.filter((step) => step.for.includes("*") || step.for.some((id) => incidents.includes(id)));
    const phases = Playbook.PHASES.map((phase) => ({
      id: phase.id,
      label: phase.label,
      steps: steps.filter((step) => step.phase === phase.id).sort((a, b) => a.rank - b.rank).map((step) => ({ id: step.id, title: step.title, detail: step.detail, link: step.link })),
    })).filter((phase) => phase.steps.length);
    return {
      ok: true,
      incidents: chosen.map((incident) => ({ id: incident.id, label: incident.label })),
      when: Playbook.WHEN.find((item) => item.id === when),
      urgentNote: Playbook.urgentNote(incidents, when),
      phases: phases,
      stepCount: steps.length,
      note: "General guidance for India, not legal advice. Check each service's official site for its current process.",
    };
  }

  /**
   * The one line at the top of a plan, depending on money and time.
   *
   * :param incidents: Incident ids.
   * :param when: A WHEN id.
   * :return: The note.
   */
  static urgentNote(incidents, when) {
    const money = incidents.some((id) => Playbook.MONEY.includes(id));
    if (money && (when === "within_1_hour" || when === "within_24_hours")) {
      return "Time matters most right now. Call 1930 and your bank before anything else: money reported quickly can sometimes be held before it moves on.";
    }
    if (money && when === "within_3_days") {
      return "Report to 1930 and your bank today. Reporting unauthorised transactions to the bank within 3 working days gives you the most protection.";
    }
    if (money) {
      return "It is still worth reporting: complaints help police link cases and can lead to money being frozen later.";
    }
    if (incidents.includes("fake_police_call")) {
      return "You are not in trouble with the law. Real agencies do not arrest or settle cases over video calls.";
    }
    return "Work through the steps in order. Tick each one as you finish it.";
  }

  /**
   * Write the text for an online complaint from the visitor's notes. Missing facts stay
   * as [brackets] for the visitor to fill in; nothing is invented.
   *
   * :param notes: {happenedAt, amount, transactionIds, scammerContact, summary}.
   * :param incidents: Incident ids, or [].
   * :return: The complaint text.
   */
  static complaintText(notes, incidents) {
    const labels = Playbook.INCIDENTS.filter((incident) => incidents.includes(incident.id)).map((incident) => incident.label);
    const value = (text, fallback) => (text && String(text).trim() ? String(text).trim() : fallback);
    return [
      "Subject: Complaint of cyber fraud",
      "",
      `Date and time of incident: ${value(notes.happenedAt, "[date and time]")}`,
      `Type of incident: ${labels.length ? labels.join("; ") : "[what happened]"}`,
      `Amount lost: ${value(notes.amount, "[amount, or 'none']")}`,
      `Transaction / reference IDs (UTR): ${value(notes.transactionIds, "[IDs from the bank SMS or app]")}`,
      `Fraudster's phone number / UPI ID / website / account: ${value(notes.scammerContact, "[as shown in the message]")}`,
      "",
      "What happened:",
      value(notes.summary, "[In your own words: how they contacted you, what they said, what you did, and when you realised it was fraud.]"),
      "",
      "Evidence available: screenshots of the messages, transaction SMS, and the complaint numbers below.",
      "1930 acknowledgement number: [number]",
      "Bank complaint number: [number]",
      "",
      "I request that the transactions be investigated and the amount be held and returned.",
      "Name: [your name]   Phone: [your phone]   Email: [your email]",
    ].join("\n");
  }
}

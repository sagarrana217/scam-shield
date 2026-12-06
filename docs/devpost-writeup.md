# Scam Shield: Devpost write-up

**Tagline:** Two linked agentic websites. One tells you if a message is a scam; the other
tells you what to do, in order, if you have already been scammed. Each one's agents can
call the other's, and any other site can call them too.

## How it follows the Open Agentic Web specification (MVP Profile 0.3)

- **Published network:** each site serves `agent-manifest.json` (name, front_man, hocon, closed peer_policy, allowed_peers) and a resolved, data-only Neuro SAN network as JSON (`scam_check.network.json`, `scam_recovery.network.json`), plus `links.json`, `agent-mcp.json` and `.well-known/` discovery files, all with CORS.
- **Two-agent networks:** `scam_check_desk` with `report_guide`, and `recovery_desk` with `complaint_writer`.
- **Browser runtime:** the challenge's browser runtime (nsdeploy, via the agentify-website skill), unchanged, runs every agent in the visitor's browser. There is no server.
- **Pluggable inference / BYOK:** visitors use their own provider (OpenRouter, Otari or any OpenAI-compatible router). The key stays in their browser and goes only to that router, never to the partner site.
- **Grounded site actions:** 4 on Scam Check and 6 on Scam Recovery. Each is a read, a write or an irreversible action; clearing a case opens a browser confirmation.
- **Peer linking with consent:** each network lists the other site's network URL. The runtime shows a consent card naming the origin and the request before any contact. The partner's network runs locally on the caller's model and gets only the reads its own bridge shares; nothing from the visitor's private context goes with it.
- **Callable by any site:** both bridges share their reads with "*", so other agentic sites can use the checker, the reporting guide and the recovery playbook.

## Inspiration

Most cyber fraud in India starts with a message: a "KYC pending, account blocked" SMS, a
power cut-off threat with a phone number to call, a part-time "like videos" job, a parcel
"seized by customs" followed by a fake police video call, or a UPI request to "receive" a
refund. The advice that helps is well known but scattered. Do not enter a UPI PIN to
receive money. Call 1930 at once if money moved. Lock Aadhaar biometrics. Block the IMEI
on Sanchar Saathi. People need it at two moments: before they act on a message, and in
the first hours after they have.

An open agentic website fits this problem. The checks and the recovery playbook are
public facts, so any site's agent should be able to use them: a bank's help page, a mail
client, a community helpdesk. The site owner should not have to pay for every
visitor's model calls.

## What it does

**Scam Check** (first site)

- The visitor pastes a message.
- The page finds and explains each warning sign, quoting the words that triggered it:
  - look-alike bank and government domains (including typos such as `hdfcbnak` and digits such as `sb1`), punycode, bare IP links, shorteners, APK downloads and cheap domains;
  - UPI IDs named like a bank or a refund desk;
  - foreign phone numbers;
  - 15 Indian scam scripts, among them digital arrest, KYC block, electricity cut-off, task jobs, investment groups, UPI collect, OTP requests and screen-sharing apps;
  - urgency, threats and requests for secrecy.
- It gives a verdict, a score, what to do now and the official place to report.
- The assistant does the same in chat, explains in plain words, and can put the result on the page.

**Scam Recovery** (second site)

- The visitor ticks what happened and how long ago.
- The page builds an ordered checklist from official Indian services. "Do now" comes first: 1930 and the bank when money moved, ending a fake police call, airplane mode before uninstalling a remote-access app, and blocking the SIM. Then "Today" and "This week": cybercrime.gov.in, Chakshu, CEIR, the myAadhaar biometric lock, a written bank complaint, the credit report, and RBI CMS after 30 days.
- The visitor ticks steps off and fills in complaint notes, which build a complaint draft.
- The assistant does all of this from a plain description of what happened. Its `complaint_writer` specialist turns the visitor's facts into the "What happened" text and marks missing facts as [brackets] instead of inventing them.

**The link between them**

- On Scam Check, when the visitor says they already paid, the assistant asks Scam Recovery for the first steps.
- On Scam Recovery, when the visitor wants a message checked, the assistant asks Scam Check.
- Each call first shows a consent card with the other site's host and the request. Nothing is sent before the visitor agrees.
- The partner's agents run in the visitor's browser, on the visitor's key, and read only what the partner's bridge shares: the checker and reporting guide, or the recovery playbook.
- Both bridges share these reads with every origin. Any agentic site can call `scam_check` or `scam_recovery` and get grounded answers.

## How it works

- Built with the challenge's `agentify-website` skill and its browser runtime, unchanged.
- **Networks:** each site publishes a two-agent Neuro SAN network (`.hocon` built to `.network.json`) and an `agent-manifest.json` with a closed peer policy that names only the other site.
- **Site actions:** the page's own functions are registered as site actions: 4 on Scam Check and 6 on Scam Recovery. The buttons and the assistant call the same code, so they cannot disagree.
- **Effects:** reads change nothing. Writes only change what the visitor sees. Clearing a case is `irreversible`, and the browser shows a dialog saying exactly what will be lost.
- **Partner reads:** each site's `bridge/bridge-actions.js` shares its reads with other sites. They run in a hidden frame on that site's own origin.
- **No server, no model in the checks:** the checker and the playbook are plain JavaScript and data. The LLM explains and orchestrates; it does not decide the verdict. Results are reproducible, and a model cannot be talked into calling a scam safe.
- **Inference:** BYOK through the runtime's settings panel (Otari, OpenRouter, or any provider that allows browser calls).

## Tests

- 55 Node tests across the two sites, using the real runtime with a scripted model:
  - every detector, plus genuine messages that must not be flagged;
  - plan ordering, every write action and its refusals;
  - the irreversible dialog;
  - that the bridges share exactly the intended reads;
  - the per-call prompt budget.
- The skill's `build_network.mjs --check` passes with no warnings.
- `check_partner.mjs` confirms each site can be called from the other.
- A keyless end-to-end run in a real browser, using a scripted model router, confirmed both directions: consent card, then the partner network loaded from the other origin, then the partner's shared read run through its bridge frame, then the answer back in the caller's chat.

## Challenges

- **Keeping the checker honest.** Word lists flag real messages easily, so tests include genuine bank debit SMS, OTP messages, order updates and government links that must score zero. Phrases match whole words only: "trai" must not match "train".
- **Look-alike domains vs. real ones.** Registrable domains are compared with second-level suffixes such as `co.in`. The reserved `.gov.in`, `.nic.in` and `.bank.in` namespaces count as official. Brand words are matched with one-letter typos and digit swaps.
- **Partner tool names depend on the hosting path.** A small script rewrites each site's partner URL, its consent label, `allowed_peers` and the agent's "How to work" line together, then rebuilds.

## What's next

- More languages for the messages and the explanations (Hindi first).
- A small library so a bank or mail site can add a "check this message" button that calls `scam_check` directly.
- State-specific police and helpline details in the recovery plan.
- Listing both sites in the challenge's directory and the NANDA Index.

## Built with

HTML, CSS, JavaScript (ES modules), JSON / HOCON (Neuro SAN), the Open Agentic Web
browser runtime (nsdeploy, via the agentify-website skill), Node.js test runner, GitHub
Pages.

## Note on guidance

Scam Shield gives general information for India, not legal advice. Every step links to
the official service, and the pages tell visitors to verify through official channels.
The example messages are invented.

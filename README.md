# Scam Shield: two linked open agentic websites against scams in India

Scam Shield is two small websites whose AI assistants run in the visitor's browser,
use the visitor's own AI key, and call each other across origins under the
[Open Agentic Web MVP specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
(Profile 0.3).

**Live:** [Scam Check](https://sagarrana217.github.io/scam-shield/scam-check/) (GitHub Pages) ·
[Scam Recovery](https://scam-recovery-india.netlify.app/) (Netlify), two different origins.

| Site | What a visitor does there | Network | Agents |
| --- | --- | --- | --- |
| **Scam Check** (`scam-check/`) | Pastes a suspicious SMS, WhatsApp or email message and sees each red flag: look-alike bank and government links, UPI "receive money" tricks, foreign numbers, "digital arrest" scripts and pressure tactics. Gets advice on what to do and where to report it. | `scam_check` | `scam_check_desk` (front), `report_guide` |
| **Scam Recovery** (`scam-recovery/`) | Ticks what happened (money sent, OTP shared, app installed, account taken over and so on) and when. Gets an ordered checklist (do now / today / this week) of official Indian steps, can tick steps off, and gets a complaint draft for cybercrime.gov.in. | `scam_recovery` | `recovery_desk` (front), `complaint_writer` |

Each assistant can ask the other site's assistant, after the visitor agrees on a consent
card:

- Scam Check, when a visitor says they already paid, asks **Scam Recovery** for the first steps.
- Scam Recovery, when a visitor wants a message checked, asks **Scam Check** to check it.

Both sites share their main read with **every** agentic site (`"*"`). Any other site's
agent, such as a bank, a mail client or a messaging help page, can call
`<site>/scam_check` to check a message, or `<site>/scam_recovery` for a recovery plan.
The visitor's own case on Scam Recovery is never shared.

## Why

Cyber fraud in India mostly reaches people as a message: a fake KYC block, a power cut-off
threat, a part-time "task" job, a parcel "seized by customs", or a UPI request to
"receive" a refund. Victims who do not know what to do first lose the hours in which
reported money can still be held. Scam Check helps before someone acts. Scam Recovery
helps right after. Because both are open agentic websites, the same checks can be called
by any other site's agent, not only by visitors to these two pages.

## How it fits the specification

| Spec requirement | Where |
| --- | --- |
| Public `agent-manifest.json` with `name`, `front_man`, `hocon` | `scam-check/agent-manifest.json`, `scam-recovery/agent-manifest.json` |
| Resolved, data-only network definition (Neuro SAN HOCON as JSON) | `scam_check.network.json`, `scam_recovery.network.json`, built from the `.hocon` files |
| Two-agent networks | Front agent plus one specialist on each site |
| Browser runtime | `runtime/` in each site: the agentify-website skill's copy of nsdeploy's runtime, unchanged |
| Interface to talk to the network | The chat under "Ask the ... assistant" on each page |
| BYOK interface | "AI model settings" under each chat. The key stays in the visitor's browser and goes only to the chosen provider. |
| Grounded capability through registered site actions | `site-actions.js` on each site. The page's own buttons and the assistant call the same functions. |
| Called by other agentic sites | `bridge/bridge-actions.js` shares the checker, the reporting guide and the recovery playbook. `bridge/action-bridge.html` and `links.json` are published. |
| Calls another agentic site after consent | Each `.hocon` names the other site's network URL in `tools`, with a `link_labels` entry. Its origin is in `allowed_peers` (`peer_policy` closed). |
| Irreversible actions confirmed by the browser | `reset_case` on Scam Recovery opens a dialog that says what will be cleared |
| CORS on public files | GitHub Pages and `serve_site.mjs` send `Access-Control-Allow-Origin: *` |

## Site actions

Scam Check (`scam-check/site-actions.js`):

| Action | Effect | What it does |
| --- | --- | --- |
| `check_message` | read | Runs the checker on a text: verdict, score 0–100, each warning sign with its evidence, links, UPI IDs, phones, amounts, advice. Also shared with every site through the bridge. |
| `get_reporting_guide` | read | Official reporting channels for a situation (1930, cybercrime.gov.in, Sanchar Saathi Chakshu, the bank, RBI CMS, UIDAI, CERT-In) and the evidence to keep. Also shared. |
| `get_page_state` | read | What the page shows now, the examples, and the Scam Recovery link. |
| `show_on_page` | write | Puts a message in the box and shows its full result on the page. |

Scam Recovery (`scam-recovery/site-actions.js`):

| Action | Effect | What it does |
| --- | --- | --- |
| `get_recovery_plan` | read | The ordered steps for a situation. Also shared with every site through the bridge. |
| `get_case` | read | The visitor's case: situation, plan with ticked steps, progress, complaint notes, today's date. |
| `start_plan` | write | Sets what happened and when, and shows the checklist. |
| `mark_step` | write | Ticks or unticks a step. |
| `fill_complaint_notes` | write | Fills the complaint note fields; the draft updates. |
| `reset_case` | irreversible | Clears the whole case from the page and the browser, after the visitor confirms in a dialog. |

Nothing runs on a server. The checker (`scam-check/js/analyzer.js`) and the playbook
(`scam-recovery/js/playbook.js`) are plain JavaScript with no network access. Links in
a message are never opened.

## Run it on your computer (Windows)

You need Node.js 22 or newer. The repository points the sites at their hosted
addresses, so first switch them to the local ones (switch back before pushing):

```powershell
node tools\set-origins.mjs --local
```

Open PowerShell in this folder, then start each site in its
own window. The two sites use two different host names, `127.0.0.1` and `localhost`, so
the browser treats them as two origins, as two real websites would be.

```powershell
node tools\agentify-website\scripts\serve_site.mjs scam-check --port 8080 --open-as 127.0.0.1
```

```powershell
node tools\agentify-website\scripts\serve_site.mjs scam-recovery --port 8081 --open-as localhost
```

Open http://127.0.0.1:8080/ (Scam Check) and http://localhost:8081/ (Scam Recovery). The
pages work without a key. To use the assistant, open **⚙ AI model settings** under the
chat and connect a provider: **Connect with Otari** or **Connect with OpenRouter**, or
paste a key from a provider in the list (Google AI Studio and Groq have free tiers).
Pick a model that can call tools. Free OpenRouter models are sometimes rate-limited
(HTTP 429). If that happens, enter another free model that supports tools under
**Advanced settings → Model**, such as `nvidia/nemotron-3.5-super-vl:free` (tested
2026-12-07), then **Save setup** and **Save and start**. On `127.0.0.1` and `localhost` the runtime also keeps
the key in a cookie that other local pages can read, so use a key with a low spending
limit. When you are done, select **Delete setup** under **Advanced settings** and close
the tab.

### Try the link between the sites without a key

`tools/e2e/start_mock.mjs` is a scripted model router that makes no model call. Start
both sites as above, then:

```powershell
node tools\e2e\start_mock.mjs recovery-to-check
```

On Scam Recovery, in **⚙ AI model settings → Advanced settings**, set the provider URL to
`http://127.0.0.1:8099/v1` and the model to `gpt-4.1-mini`. Then put `sk-test-not-a-real-key`
as the key and select **Save and start**. Send any chat message. A consent card names Scam
Check and shows the request. Nothing reaches Scam Check before you answer. After
**Allow**, Scam Check's network runs in this browser and calls Scam Check's shared
checker through its bridge frame. The chat then shows that `website_check_message`
succeeded. `check-to-recovery` tests the other direction from Scam Check.

## Tests

```powershell
node --test "scam-check/tests/*.test.mjs"
```

```powershell
node --test "scam-recovery/tests/*.test.mjs"
```

```powershell
node tools\agentify-website\scripts\build_network.mjs scam-check\scam_check.hocon --manifest scam-check\agent-manifest.json --check
```

```powershell
node tools\agentify-website\scripts\build_network.mjs scam-recovery\scam_recovery.hocon --manifest scam-recovery\agent-manifest.json --check
```

The suites run the real runtime and page code with a scripted model. Scam Check has 26
tests and Scam Recovery has 29. They check:

- every detector, plus genuine bank, shopping and government messages that must not be flagged;
- the plan order (1930 and the bank first when money moved);
- each write action's change on the page, and refusals that change nothing;
- the `reset_case` dialog and its refusal on an empty case;
- that the bridge shares exactly the intended reads, with the same results as the page;
- the consent card's focus handling;
- the per-call prompt budget.

With both sites served, check them as a partner would:

```powershell
node tools\agentify-website\scripts\check_partner.mjs http://localhost:8081/scam_recovery --origin http://127.0.0.1:8080
```

## Hosting

Any static HTTPS host works. GitHub Pages sends `Access-Control-Allow-Origin: *` on every
file. Each site folder has a `.nojekyll` file, so `.well-known/` is published. Host the
two folders on two different origins, so each call between them shows the visitor a
consent card. Then point the sites at each other and rebuild:

```powershell
node tools\set-origins.mjs --check https://<scam-check-host>/<path>/ --recovery https://<scam-recovery-host>/<path>/
```

`node tools\set-origins.mjs --local` switches back to the local addresses.

The hosted sites use:

```powershell
node tools\set-origins.mjs --check https://sagarrana217.github.io/scam-shield/scam-check/ --recovery https://scam-recovery-india.netlify.app/
```

Network URLs: `https://sagarrana217.github.io/scam-shield/scam-check/scam_check` and
`https://scam-recovery-india.netlify.app/scam_recovery`. Scam Recovery is deployed to
Netlify from the `scam-recovery` folder (`netlify.toml`, and `_headers` for CORS).

## Privacy and limits

- The assistant sends the visitor's messages, and the page data it reads, to the AI
  provider the visitor picks, on the visitor's key. The sites have no server and store
  nothing. Scam Recovery keeps the visitor's case in their own browser's localStorage.
- A partner call shows a consent card with the partner's host and the first 140
  characters of the request. The partner's network runs in this browser on the visitor's
  key and gets only the reads its own bridge shares. It never gets the visitor's case or
  this page's actions. The assistant is told to leave the visitor's own name, account
  numbers and codes out of a request, but the runtime does not filter it, so the visitor
  checks it on the card.
- `write` actions (show a result, build a plan, tick a step, fill notes) run without a
  dialog, as the skill's runtime does. They only change what the visitor sees on the page
  and can be undone there. Only `reset_case` is irreversible.
- The checker uses rules, word lists and domain lists. It can miss new scams and can
  flag genuine messages, so the page always says to verify through official channels.
  The guidance is general information for India, not legal advice. The example messages
  are invented.
- Published network files, including agent instructions, are public by design.

## Files

```text
scam-check/            Scam Check site (index.html, styles.css, js/, site.js, site-actions.js,
                       scam_check.hocon -> scam_check.network.json, agent-manifest.json,
                       links.json, agent-mcp.json, .well-known/, bridge/, runtime/, tests/)
scam-recovery/         Scam Recovery site (same layout, scam_recovery.*)
tools/agentify-website the organisers' skill: build, serve and partner-check scripts, templates
tools/e2e/             keyless mock router for the cross-site check
tools/set-origins.mjs  points the sites at each other's hosted URLs and rebuilds
tools/*.py             fill the skill's manifest and test templates for these sites
docs/                  Devpost write-up and video script
```

## Licence

MIT, Copyright (c) 2026 Sagar Rana. The runtime and skill files from
cognizant-ai-labs/agentic-web keep their Apache 2.0 licence; see `LICENSE`.

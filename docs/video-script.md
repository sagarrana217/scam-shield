# Scam Shield: demo video script (under 2 minutes)

The rendered footage and the narration timed to it are in `video/` (`render.py`, `NARRATION.md`).
The table below is the original plan for recording it live.

The rules say the video must show the project running in a browser and must have **you
explaining it in your own voice** (no AI or text-to-speech narration). It must be under
2 minutes, public on YouTube, and contain no copyrighted music or third-party
trademarks you do not have permission for.

About 250 words of narration, which takes roughly 1 minute 45 seconds at a calm pace.
Record the screen first, then record your voice over it. Or read it live while you
click. Use the hosted sites, with your own AI key already set up, so no key appears on screen.

| Time | On screen | You say |
| --- | --- | --- |
| 0:00–0:12 | Scam Check home page | "Most cyber fraud in India starts with a message. Scam Shield is two linked agentic websites: Scam Check tells you if a message is a scam, and Scam Recovery tells you what to do, in order, if you've already been caught." |
| 0:12–0:32 | Click the **Electricity cut-off** example. Scroll the result: verdict, warning signs, what to do, where to report. | "I paste a message. The page finds each warning sign and quotes the words that triggered it: a power cut-off threat, urgency, a personal number to call. Then what to do, and where to report it officially. Links are never opened." |
| 0:32–0:55 | In the Scam Check chat, paste the KYC example and ask "Is this real?" Show the answer, and the agents panel. | "The same checks are tools for the site's own AI agents. They run in my browser, on my own AI key, and the site pays nothing. The assistant reads the checker's result, so it can't be talked into calling a scam safe." |
| 0:55–1:20 | Type "I already paid 2000 rupees on that link an hour ago." The consent card appears. Pause on it, then click **Allow**. Show the answer. | "Now I say I've already paid. Scam Check asks the Scam Recovery site, a different website, for my first steps. Before anything is sent, I get a consent card showing the site and the request. The other site's agents run here, on my key, and use only what that site shares." |
| 1:20–1:42 | Open Scam Recovery. In its chat: "Make me a plan on the page: I sent money by UPI an hour ago." The checklist appears. Tick "Call 1930". Show the complaint draft. | "On Scam Recovery, the plan is ordered by urgency: 1930 and your bank first, then the cyber crime portal, Chakshu, and what to check this week. I can tick steps, and it drafts my complaint without inventing any facts." |
| 1:42–1:55 | Show `agent-manifest.json`, then the GitHub repo. | "Both sites publish their agents as open JSON, so any website's agent can call them. It's all open source. Thanks for watching." |

## Before recording

- Use the hosted URLs, not `localhost`.
- Set up your AI key before you start recording, and keep **⚙ AI model settings** closed
  so the key field never shows. Use a key with a low spending limit.
- Run each chat step once beforehand. Model answers vary, so you may need a second take.
- Clear Scam Recovery's case first (**Start over**), so the plan builds on camera.
- Do not show browser bookmarks, other tabs or notifications. Use a clean browser
  profile or full-screen mode (F11).
- No music is needed. If you add some, use only music you have the rights to.

// Takes 2x screenshots of the two running sites with headless Chrome, for the README and
// the promo images. Serve both sites first (see README), and the mock router for the
// consent-card shot (node tools/e2e/start_mock.mjs check-to-recovery).
//   node tools/capture/shoot.mjs
import { spawn } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const OUT = path.join(ROOT, "docs", "screenshots");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9333;
const CHECK = "http://127.0.0.1:8080/";
const RECOVERY = "http://localhost:8081/";

/**
 * A minimal DevTools protocol client over Node's WebSocket.
 */
class Cdp {
  /**
   * Connect to the browser.
   *
   * :param url: The browser's WebSocket debugger URL.
   * :return: The client.
   */
  static async connect(url) {
    const cdp = new Cdp();
    cdp.ws = new WebSocket(url);
    cdp.next = 1;
    cdp.pending = new Map();
    cdp.ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (message.id && cdp.pending.has(message.id)) {
        const { resolve, reject } = cdp.pending.get(message.id);
        cdp.pending.delete(message.id);
        message.error ? reject(new Error(message.error.message)) : resolve(message.result);
      }
    });
    await new Promise((resolve) => cdp.ws.addEventListener("open", resolve, { once: true }));
    return cdp;
  }

  /**
   * Send one command.
   *
   * :param method: The protocol method.
   * :param params: Its parameters.
   * :param sessionId: The page session, if any.
   * :return: A promise of the result.
   */
  send(method, params = {}, sessionId = undefined) {
    const id = this.next++;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

/** Wait. */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Open a page at 1440 wide, 2x, and return helpers for it.
 *
 * :param cdp: The client.
 * :param url: The page URL.
 * :param height: The viewport height.
 * :return: {run, shot}.
 */
async function openPage(cdp, url, height = 900) {
  const { targetId } = await cdp.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1440, height, deviceScaleFactor: 2, mobile: false }, sessionId);
  await cdp.send("Page.enable", {}, sessionId);
  await cdp.send("Page.navigate", { url }, sessionId);
  await sleep(2500);
  const run = async (expression) => (await cdp.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
  const shot = async (name, selector, pad = 16) => {
    const box = await run(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; })()`);
    const clip = { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.w + 2 * pad, height: box.h + 2 * pad, scale: 1 };
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png", clip, captureBeyondViewport: true }, sessionId);
    await writeFile(path.join(OUT, name), Buffer.from(data, "base64"));
    console.log("saved", name, Math.round(clip.width * 2), "x", Math.round(clip.height * 2));
  };
  return { run, shot, close: () => cdp.send("Target.closeTarget", { targetId }) };
}

await mkdir(OUT, { recursive: true });
const profile = await mkdtemp(path.join(os.tmpdir(), "shoot-"));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
try {
  let version = null;
  for (let i = 0; i < 40 && !version; i += 1) {
    await sleep(250);
    version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()).catch(() => null);
  }
  const cdp = await Cdp.connect(version.webSocketDebuggerUrl);

  // Scam Check: the electricity example, checked by the page's own button.
  let page = await openPage(cdp, CHECK);
  await page.shot("check-01-home.png", "main > .hero", 24);
  await page.run(`document.querySelectorAll('#sample-list button')[1].click(); true`);
  await sleep(300);
  await page.shot("check-02-checker.png", "#checker");
  await page.run(`document.querySelectorAll('#sample-list button')[3].click(); true`);
  await sleep(300);
  await page.shot("check-03-digital-arrest.png", ".report-card");
  await page.run(`document.querySelector('#message').value = ${JSON.stringify("Dear Customer, your HDFC netbanking will be blocked today. Update PAN at https://hdfcbnak-kyc.top/login or send Rs 10 to hdfc.kyc.help@ybl. Do not share this with anyone.")}; document.querySelector('#check-button').click(); true`);
  await sleep(300);
  await page.shot("check-04-lookalike.png", ".report-card");
  await page.shot("check-05-report-guide.png", "#report-guide");
  await page.shot("check-06-assistant.png", "#assistant");
  await page.close();

  // Scam Recovery: a case built and ticked through the page's own functions.
  page = await openPage(cdp, RECOVERY, 1000);
  await page.run(`(async () => { const { App } = await import('./js/page.js'); App.page.startPlan(['money_sent', 'shared_otp_pin'], 'within_1_hour'); App.page.markStep('call_1930', true); App.page.fillNotes({ happenedAt: '6 Dec 2026, about 3:40 pm', amount: 'Rs 2,000', scammerContact: 'redelivery.help@ybl (from an SMS link)', summary: 'I got an SMS saying my parcel was held for an incomplete address. I opened the link and paid a Rs 2,000 redelivery fee by UPI, then entered an OTP. I realised it was fraud when no parcel came.' }); return true; })()`);
  await sleep(300);
  await page.shot("recovery-01-situation-plan.png", "#situation");
  await page.shot("recovery-02-plan.png", "#plan-section");
  await page.shot("recovery-03-complaint.png", "#notes");
  await page.close();
} finally {
  chrome.kill();
  await sleep(500);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}

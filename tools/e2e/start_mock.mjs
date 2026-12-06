// A scripted, keyless model router for checking the Scam Check <-> Scam Recovery link in a
// real browser. It makes no model call. Start it, then in the calling site's AI model
// settings use provider URL http://127.0.0.1:8099/v1, model gpt-4.1-mini and key
// sk-test-not-a-real-key, and send any chat message.
//   node tools/e2e/start_mock.mjs recovery-to-check   (Scam Recovery asks Scam Check)
//   node tools/e2e/start_mock.mjs check-to-recovery   (Scam Check asks Scam Recovery)
import { MockRouter } from "./mock_router.mjs";

const direction = process.argv[2] || "recovery-to-check";
const SAMPLE = "Dear consumer your electricity power will be disconnected tonight at 9.30pm. Please immediately contact our electricity officer 9876501234.";
const router = direction === "check-to-recovery"
  ? new MockRouter("sk-test-not-a-real-key", "I paid a fake courier link an hour ago by UPI. What should I do first?", 1, 50)
  : new MockRouter("sk-test-not-a-real-key", `Is this message a scam? "${SAMPLE}"`, 1, 50);
if (direction === "check-to-recovery") {
  router.read("website_get_recovery_plan", { incidents: ["money_sent"], when: "within_1_hour" });
  router.aim("scam_recovery", null);
} else {
  router.read("website_check_message", { text: SAMPLE });
  router.aim("scam_check", null);
}
await router.listen(8099);
console.log(`Mock router (${direction}) on http://127.0.0.1:8099/v1`);

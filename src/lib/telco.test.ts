import { test } from "node:test";
import assert from "node:assert/strict";
import { detectTelco, normalizeRwandaPhone, simulatedStatus, canActivateTelcoPayment, telcoCheckoutSchema } from "./telco-rules";

test("MTN numbers accept local and international Rwanda formats", () => {
  assert.equal(normalizeRwandaPhone("0781234567"), "250781234567");
  assert.equal(detectTelco("+250 791 234 567"), "mtn");
});
test("Airtel numbers are recognized", () => {
  assert.equal(detectTelco("0721234567"), "airtel");
  assert.equal(detectTelco("250731234567"), "airtel");
});
test("invalid phone numbers are refused by the server schema", () => {
  assert.equal(telcoCheckoutSchema.safeParse({ planId: "00000000-0000-4000-8000-000000000001", phone: "bad", connection: "simulator" }).success, false);
  assert.equal(normalizeRwandaPhone("078123456789"), null);
});
test("sandbox success never qualifies for real subscription activation", () => {
  assert.equal(canActivateTelcoPayment("sandbox", "completed"), false);
  assert.equal(canActivateTelcoPayment("live", "pending"), false);
  assert.equal(canActivateTelcoPayment("live", "completed"), true);
});
test("simulator supports success, failure, and pending without provider calls", () => {
  assert.deepEqual([simulatedStatus("success"), simulatedStatus("failed"), simulatedStatus("pending")], ["completed", "failed", "pending"]);
});

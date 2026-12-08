import { test } from "node:test";
import assert from "node:assert/strict";
import { extendValidUntil } from "./billing.server";
import { mapStatus } from "./pesapal.server";
import { canPurchasePlan } from "./billing-rules";

const now = new Date("2027-01-01T00:00:00Z");
test("first payment gives the plan's days from today", () => {
  assert.equal(extendValidUntil(null, 30, now).toISOString(), "2027-01-31T00:00:00.000Z");
});
test("renewing early adds days on top of the remaining time", () => {
  assert.equal(extendValidUntil(new Date("2027-01-10T00:00:00Z"), 30, now).toISOString(), "2027-02-09T00:00:00.000Z");
});
test("renewing after expiry starts from today", () => {
  assert.equal(extendValidUntil(new Date("2026-12-01T00:00:00Z"), 30, now).toISOString(), "2027-01-31T00:00:00.000Z");
});
test("only Pesapal code 1 counts as paid", () => {
  assert.deepEqual([0, 1, 2, 3].map(mapStatus), ["pending", "completed", "failed", "reversed"]);
});
test("example prices cannot be purchased", () => {
  assert.equal(canPurchasePlan({ is_active: true, is_demo: true }), false);
  assert.equal(canPurchasePlan({ is_active: true, is_demo: false }), true);
  assert.equal(canPurchasePlan({ is_active: false, is_demo: false }), false);
});

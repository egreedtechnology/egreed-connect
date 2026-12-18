import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { activeTokenAllowed, exactRedirectAllowed, requiresSecondFactor, webhookDestinationAllowed } from "./security-rules";

describe("security boundaries", () => {
  test("verified authenticator requires the completed extra check", () => {
    assert.equal(requiresSecondFactor([{ status: "verified" }], "aal1"), true);
    assert.equal(requiresSecondFactor([{ status: "verified" }], "aal2"), false);
    assert.equal(requiresSecondFactor([{ status: "unverified" }], "aal1"), false);
  });
  test("only exact registered safe callbacks are trusted", () => {
    const registered = ["https://product.egreedtech.org/callback", "http://localhost:3000/callback"];
    assert.equal(exactRedirectAllowed(registered, registered[0]!), true);
    assert.equal(exactRedirectAllowed(registered, registered[1]!), true);
    assert.equal(exactRedirectAllowed(registered, "https://attacker.com/callback"), false);
    assert.equal(exactRedirectAllowed(registered, "https://product.egreedtech.org/other"), false);
    assert.equal(exactRedirectAllowed(["https://user:pass@product.egreedtech.org"], "https://user:pass@product.egreedtech.org"), false);
  });
  test("disabled applications lose token access immediately", () => {
    const token = { revoked_at: null, expires_at: "2030-01-01T00:00:00Z" };
    assert.equal(activeTokenAllowed(token, { is_active: false }, 0), false);
    assert.equal(activeTokenAllowed(token, null, 0), false);
    assert.equal(activeTokenAllowed(token, { is_active: true }, 0), true);
    assert.equal(activeTokenAllowed({ ...token, revoked_at: "2026-01-01" }, { is_active: true }, 0), false);
    assert.equal(activeTokenAllowed(token, { is_active: true }, Date.parse("2031-01-01")), false);
  });
  test("webhooks require exact operator-approved destinations", () => {
    const hosts = ["product.egreedtech.org"];
    assert.equal(webhookDestinationAllowed("https://product.egreedtech.org/events", hosts), true);
    for (const url of ["https://attacker.com", "https://product.egreedtech.org.attacker.com", "https://127.0.0.1", "https://169.254.169.254", "https://[::1]", "http://product.egreedtech.org", "https://product.egreedtech.org:8443", "https://user:pass@product.egreedtech.org"]) {
      assert.equal(webhookDestinationAllowed(url, hosts), false);
    }
    assert.equal(webhookDestinationAllowed("https://product.egreedtech.org", []), false);
  });
});
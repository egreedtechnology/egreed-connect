import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { accountClaims, accountPatchSchema, headlessAccountScopes, headlessKeyAllows } from "./account-claims";

const profile = { full_name: "Alex Example", display_name: "Lex", username: "alex.example",
  avatar_url: "https://images.egreedtech.org/alex.png", phone: "+250781234567", job_title: "Designer",
  locale: "en", timezone: "Africa/Kigali", updated_at: "2026-12-27T16:00:00Z", created_at: "2026-12-01T10:00:00Z" };
const user = { email: "alex@example.org", phone: "+250781234567", email_confirmed_at: "2026-12-01", phone_confirmed_at: "2026-12-01",
  user_metadata: { given_name: "Alex", family_name: "Example", private_secret: "must not leave" } };

describe("shared account data", () => {
  test("profile exposes actual stored names, nickname and picture without contact information", () => {
    const claims = accountClaims("person-1", ["profile"], profile, user);
    assert.equal(claims["name"], "Alex Example");
    assert.equal(claims["nickname"], "Lex");
    assert.equal(claims["picture"], profile.avatar_url);
    assert.equal(claims["given_name"], "Alex");
    assert.equal(claims["created_at"], profile.created_at);
    for (const field of ["email", "phone_number", "private_secret", "subscriptions"]) assert.equal(field in claims, false);
  });
  test("contact data requires explicit email and phone permissions", () => {
    assert.deepEqual(accountClaims("person-1", ["openid"], profile, user), { sub: "person-1" });
    const claims = accountClaims("person-1", ["email", "phone"], profile, user);
    assert.equal(claims["email"], user.email);
    assert.equal(claims["email_verified"], true);
    assert.equal(claims["phone_number"], profile.phone);
    assert.equal(claims["phone_number_verified"], true);
    assert.equal("name" in claims, false);
  });
  test("a changed profile phone cannot inherit another phone's verification", () => {
    const claims = accountClaims("person-1", ["phone"], { ...profile, phone: "+250721234567" }, user);
    assert.equal(claims["phone_number_verified"], false);
  });
  test("missing names and images remain null rather than being invented", () => {
    const claims = accountClaims("person-1", ["profile"], null, { user_metadata: { full_name: "Unsplit Full Name" } });
    assert.equal(claims["name"], "Unsplit Full Name");
    for (const field of ["given_name", "family_name", "picture", "nickname", "preferred_username"]) assert.equal(claims[field], null);
  });
  test("custom form subscription access requires both request and business permission", () => {
    assert.equal(headlessAccountScopes([], ["billing:read"]).includes("billing:read"), false);
    assert.equal(headlessAccountScopes(["billing:read"], []).includes("billing:read"), false);
    assert.equal(headlessAccountScopes(["billing:read"], ["billing:read"]).includes("billing:read"), true);
    assert.equal(headlessAccountScopes([], []).includes("phone"), false);
    assert.equal(headlessAccountScopes(["phone"], []).includes("phone"), true);
  });
  test("subscriptions require billing permission and no active subscription returns an empty list", () => {
    const plans = [{ product: "ai", tier: "pro", plan: "AI Pro", expires_at: "2027-01-01T00:00:00Z" }];
    assert.equal("subscriptions" in accountClaims("person-1", ["profile"], profile, user, plans), false);
    assert.deepEqual(accountClaims("person-1", ["billing:read"], profile, user, plans)["subscriptions"], plans);
    assert.deepEqual(accountClaims("person-1", ["billing:read"], profile, user)["subscriptions"], []);
  });
  test("profile updates validate contact formats and cannot write verification or billing", () => {
    assert.equal(accountPatchSchema.safeParse({ username: "alex.example", phone: profile.phone, avatar_url: profile.avatar_url }).success, true);
    for (const patch of [{ phone: "0781234567" }, { avatar_url: "javascript:alert(1)" }, { avatar_url: "http://example.org/x.png" }, { phone_number_verified: true }, { subscriptions: [] }, {}])
      assert.equal(accountPatchSchema.safeParse(patch).success, false);
  });
  test("custom-form tokens lose access when their business key is revoked, expired or loses permissions", () => {
    const key = { revoked_at: null, expires_at: null, scopes: ["users:write", "billing:read"] };
    assert.equal(headlessKeyAllows(key, ["billing:read"]), true);
    assert.equal(headlessKeyAllows(null, []), false);
    assert.equal(headlessKeyAllows({ ...key, revoked_at: "2026-01-01" }, []), false);
    assert.equal(headlessKeyAllows({ ...key, expires_at: "2026-01-01" }, [], Date.parse("2026-12-27")), false);
    assert.equal(headlessKeyAllows({ ...key, scopes: ["users:write"] }, ["billing:read"]), false);
    assert.equal(headlessKeyAllows({ ...key, scopes: [] }, []), false);
  });
});
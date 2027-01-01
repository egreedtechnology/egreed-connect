import { createFileRoute } from "@tanstack/react-router";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { API_SCOPES, EGREED, OAUTH_SCOPES, SUBDOMAINS } from "@/lib/egreed";

const TITLE = "Documentation — EGREED Identity";
const DESCRIPTION =
  "Integrate with EGREED Identity: OAuth 2.1 / OIDC endpoints, scopes, API keys and platform architecture.";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DocsPage,
});

const ENDPOINTS = [
  ["GET", "/.well-known/openid-configuration", "Discovery document"],
  ["GET", "/api/public/oauth/jwks", "Public signing keys (RS256) for ID token verification"],
  ["GET", "/oauth/authorize", "Authorization request (PKCE S256 required for public clients)"],
  ["POST", "/api/public/oauth/token", "Token exchange, refresh rotation and client credentials"],
  ["GET", "/api/public/oauth/userinfo", "OIDC claims for the current access token"],
  ["POST", "/api/public/oauth/introspect", "Validate a token (confidential clients)"],
  ["POST", "/api/public/oauth/revoke", "Revoke an access or refresh token"],
] as const;

const REST_ENDPOINTS = [
  ["GET", "/api/public/v1/me", "identity:read or profile", "Permission-filtered account profile and available subscriptions"],
  ["PATCH", "/api/public/v1/me", "identity:write", "Update names, username, HTTPS picture URL, international phone, job title, locale and timezone"],
  ["GET", "/api/public/v1/users/:id/entitlements", "billing:read", "Active product plans for the token's user; administrator-owned keys only for other users"],
  ["GET", "/api/public/v1/organizations", "organizations:read", "Memberships and roles for RBAC"],
  ["GET", "/api/public/v1/sessions", "sessions:read", "Known devices and trust state"],
  ["DELETE", "/api/public/v1/sessions?device_id=", "sessions:revoke", "Remove trust from a device"],
  ["GET", "/api/public/v1/audit", "audit:read", "Security and account events for SIEM forwarding"],
] as const;

function DocsPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-4xl px-5 py-20">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Documentation</h1>
        <p className="mt-4 text-muted-foreground">{DESCRIPTION}</p>

        <section className="surface-panel mt-10 p-6">
          <h2 className="font-display text-2xl font-semibold">Popup sign-in for your app</h2>
          <p className="mt-3 text-sm text-muted-foreground">Keep users in your app while they sign in in a focused EGREED ID window. If popups are blocked, sign-in uses a full-page redirect instead.</p>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-muted-foreground">
            <li>Register your exact callback URL in Developer → Applications. Use an HTTPS callback on your app’s own origin (localhost HTTP is supported for testing), with no code, state or error query parameters.</li>
            <li>Your server creates a fresh random state, nonce and PKCE S256 challenge for each attempt. Keep the verifier and state in your server-side session. Return the complete authorization URL to your page.</li>
            <li>Load the script from your actual EGREED ID issuer and call signIn directly from a user click. Never put an API key or client secret in the page.</li>
            <li>Your callback must validate and consume state, handle cancellation, then exchange the code on your server using the original redirect URI and verifier. Verify the ID token’s signature, issuer, audience, expiry and nonce before creating your app session.</li>
          </ol>
          <pre className="mt-5 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-xs">{`<!-- Replace ISSUER with the actual deployed EGREED ID origin. -->
<script src="ISSUER/api/public/sdk/egreed.js"></script>
<button id="egreed-signin">Continue with EGREED</button>
<script>
// Fetch a fresh server-generated URL before enabling the button.
// authorizationUrl contains client_id, redirect_uri, response_type=code,
// scope, state, nonce, code_challenge and code_challenge_method=S256.
document.getElementById('egreed-signin').onclick = () => {
  EgreedID.signIn({ authorizationUrl }).catch(error => {
    // Show a retry message in your app; no sign-in session was created.
    console.error(error.message);
  });
};
</script>`}</pre>
          <p className="mt-4 text-xs text-muted-foreground">The script verifies the issuer origin, popup window, state and exact callback before returning. Account detection on a third-party page is not included; no account data is exposed before approval. Email verification, passkeys and authenticator checks remain on EGREED ID.</p>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Platform surfaces</h2>
          <ul className="mt-5 divide-y divide-border">
            {SUBDOMAINS.map((entry) => (
              <li key={entry.host} className="flex flex-wrap justify-between gap-2 py-3">
                <code className="font-mono text-sm text-primary">{entry.host}</code>
                <span className="text-sm text-muted-foreground">{entry.purpose}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">OAuth 2.1 / OIDC endpoints</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Base URL: <code className="font-mono text-primary">https://{EGREED.domain}</code>
          </p>
          <ul className="mt-5 space-y-3">
            {ENDPOINTS.map(([method, path, note]) => (
              <li key={path} className="surface-panel p-4">
                <p className="font-mono text-xs">
                  <span className="text-primary">{method}</span> {path}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{note}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14 grid gap-8 sm:grid-cols-2">
          <div>
            <h2 className="font-display text-2xl font-semibold">OAuth scopes</h2>
            <ul className="mt-4 space-y-1 font-mono text-sm text-muted-foreground">
              {OAUTH_SCOPES.map((scope) => (
                <li key={scope}>{scope}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold">API key scopes</h2>
            <ul className="mt-4 space-y-1 font-mono text-sm text-muted-foreground">
              {API_SCOPES.map((scope) => (
                <li key={scope}>{scope}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Identity REST API</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Every call accepts either an OAuth access token or an API key in the
            <code className="mx-1 font-mono text-primary">Authorization</code> header. Requests
            outside the granted scopes are refused with <code className="font-mono">403</code> and an
            entry in your integration access log.
          </p>
          <ul className="mt-5 space-y-3">
            {REST_ENDPOINTS.map(([method, path, scope, note]) => (
              <li key={`${method}${path}`} className="surface-panel p-4">
                <p className="font-mono text-xs">
                  <span className="text-primary">{method}</span> {path}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{note}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">scope: {scope}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Shared EGREED account information</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            EGREED AI and other products should use the signed-in person's OAuth access token.
            Request openid profile email phone billing:read for the complete account view, with user approval.
            Existing applications must enable the new permission and obtain fresh consent.
            API keys read the key owner's account, not the customer currently using your app.
          </p>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>profile: name, nickname, preferred_username, picture, given_name, family_name, job_title, locale, zoneinfo, created_at and updated_at.</li>
            <li>email: email and email_verified. phone: phone_number and phone_number_verified.</li>
            <li>billing:read: subscriptions containing product, tier, plan and expires_at. An empty list means no active, unexpired subscription.</li>
            <li>Missing stored values are null; first and last names are never guessed from a full name. Account details are user-provided, not proof of legal identity.</li>
            <li>Custom-form sign-in returns the shared fields in user. Include scopes: ["phone", "billing:read"] in the JSON request to request optional fields; subscription access also requires billing:read on the business key. Sign-up accepts full_name, nickname, username, picture (HTTPS URL), phone (international format), given_name and family_name, and returns submitted details until the account is confirmed and signed in.</li>
            <li>Read userinfo or /v1/me again for current details and subscription checks; an ID token is a sign-in snapshot, not a permanent subscription authorization.</li>
          </ul>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Authenticating a request</h2>
          <pre className="surface-panel mt-4 overflow-x-auto p-4 font-mono text-xs">
            {`curl https://${EGREED.domain}/api/public/v1/me \\
  -H "Authorization: Bearer egr_live_..." \\
  -H "Accept: application/json"`}
          </pre>
        </section>

        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Staying signed in</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Request <code className="font-mono text-primary">offline_access</code> to receive a
            refresh token. Refresh tokens rotate on every use — the previous one is invalidated, and
            reusing it revokes the whole chain.
          </p>
          <pre className="surface-panel mt-4 overflow-x-auto p-4 font-mono text-xs">
            {`curl -X POST https://${EGREED.domain}/api/public/oauth/token \\
  -H "Content-Type: application/x-www-form-urlencoded" \\
  -d "grant_type=refresh_token" \\
  -d "refresh_token=..." \\
  -d "client_id=egr_client_..."`}
          </pre>
        </section>
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold">Webhooks</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Add endpoints under Developer → Webhooks. Events: <code className="font-mono text-primary">session.revoked</code>,{" "}
            <code className="font-mono text-primary">user.updated</code>, <code className="font-mono text-primary">consent.revoked</code>,{" "}
            <code className="font-mono text-primary">auth.backup_code_recovered</code>. Payloads carry only the user id (
            <code className="font-mono">sub</code>). Verify <code className="font-mono">X-Egreed-Signature: t=..,v1=..</code> as
            HMAC-SHA256 of <code className="font-mono">{"`${t}.${rawBody}`"}</code> with your secret, and reject old timestamps.
          </p>
          <pre className="surface-panel mt-4 overflow-x-auto p-4 font-mono text-xs">
            {`import crypto from "node:crypto";
function verify(raw, header, secret) {
  const { t, v1 } = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const expected = crypto.createHmac("sha256", secret).update(\`\${t}.\${raw}\`).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(v1));
}`}
          </pre>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

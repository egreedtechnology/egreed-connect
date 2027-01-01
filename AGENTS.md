<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Account recovery uses hashed, server-only backup codes with atomic consumption and persistent attempt limits; a redeemed code resets lost authenticators and passkeys before issuing a fresh sign-in token.
- Headless custom-form sign-up/sign-in and per-business user data live in src/lib/headless-auth.server.ts behind /api/public/v1/auth/* and /users/:id/data; API-key only (users:read/users:write), throttled per IP+email, accounts with MFA/passkeys are refused and sent to hosted OAuth — why: businesses keep their own forms without weakening account protection.
- Apply provider-verified payments through the server-only transactional database function with payment and per-product locks; activation and its idempotency marker must commit together to prevent lost payments or duplicate renewals.
- Webhook retries use expiring claims and a managed timer paused on queue drain and reactivated by delivery changes; this avoids concurrent resend and idle polling. The retry schedule function targets the managed job ID returned at creation and must be updated if that job is replaced.
- Direct telco adapters live in server-only helpers; sandbox and simulated transactions never fulfill production subscriptions, enforced in the transactional activation function. Airtel status-only responses are not proof of live payment; live integration waits for verified amounts and provider-approved static-egress infrastructure.

- Private platform credentials never leave server handlers; configuration inspection requires a protected owner/admin role.
- OAuth redirects require exact registered safe URLs, token consumption uses conditional atomic claims, and every bearer check rejects disabled clients.
- Enrolled authenticators require verified assurance in server guards and restrictive account policies; organization creation and invitation acceptance use atomic database functions.
- Webhook destinations require exact operator-approved HTTPS hosts in WEBHOOK_ALLOWED_HOSTS at creation and every delivery; no redirects or private network destinations.

- External-app popup sign-in uses an origin-, source-, state- and exact-callback-checked public script; only verified consent results are posted to the registered origin, with server-owned PKCE/state and redirect fallback — why: no password or private credential crosses into the calling app.

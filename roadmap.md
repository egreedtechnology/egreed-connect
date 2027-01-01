# EGREED Identity roadmap

## Security hardening
- [x] Reconcile the six selected scan findings against current server guards, live invitation/profile/API-key policies, 11 regression tests, and a signed-in developer-access browser check.
- [x] Close secret disclosure, MFA bypass, unsafe redirects, invitation escalation, and disabled-app token access.
- [x] Restrict webhook destinations and add bounded API requests with security headers.
- [x] Verify 21 regression tests, signed-in browser protections, applied database rules, and build checks.
- [ ] Finish live database authorization regression tests and Pesapal notification caller verification (outside the selected security-finding request).
- [ ] Approve webhook destinations (waiting for exact website addresses from the owner).

## Current request
- [x] Add direct MTN / Airtel sandbox checkout and isolated test payments.
- [x] Verify simulator success/failure/pending, phone detection, desktop/mobile checkout, and build checks.
- [ ] Connect telco sandbox credentials (waiting for correct MTN Collections subscription, regenerated credentials through secure form, and Airtel credentials).
- [ ] Enable live collection (waiting for provider approval, Airtel static-IP infrastructure, and approved product pricing).

## Other open work
- [ ] Organization-level integration logs.

## Shared account information
- [x] Extend permission-filtered account claims and active subscription sharing.
- [x] Complete custom-form account responses and validated profile updates.
- [x] Update consent labels and integration documentation; verify 31 regression tests, discovery, documentation, and unauthenticated account API protection.
- [ ] Verify a connected EGREED product end-to-end (waiting for its integration configuration and fresh user consent for the new scope).

## External app sign-in polish
- [ ] Add secure popup handoff and public integration script with redirect fallback.
- [ ] Refine hosted sign-in, consent and email-confirmation screens and integration documentation.
- [ ] Verify popup security rules and desktop/mobile browser behavior.
- [ ] Right-side account prompt (waiting for whether it is limited to EGREED apps or all registered apps; not part of this initial popup release).

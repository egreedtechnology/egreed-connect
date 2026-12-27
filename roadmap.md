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

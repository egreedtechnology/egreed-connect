import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Loader2, ShieldCheck } from "lucide-react";

import { popupResult } from "@/lib/popup-auth";
import { EgreedLogo } from "@/components/brand/EgreedLogo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  approveAuthorizationRequest,
  denyAuthorizationRequest,
  describeAuthorizationRequest,
  type AuthorizationRequest,
} from "@/lib/oauth.functions";

const TITLE = "Authorize application — EGREED Identity";
const DESCRIPTION =
  "Review what an application is asking for before granting it access to your EGREED ID.";

/** Plain-language labels for the scopes a client can request. */
const SCOPE_LABELS: Record<string, string> = {
  openid: "Confirm your EGREED ID",
  profile: "Your name, username, picture and locale",
  email: "Your email address and its verified status",
  phone: "Your phone number",
  offline_access: "Stay connected while you are away",
  "organizations:read": "The organizations you belong to and your role",
  "billing:read": "Your active EGREED subscriptions, plans and expiry dates",
  "identity:read": "Read your identity data",
  "identity:write": "Update your identity data",
};

type Search = {
  client_id?: string | undefined;
  redirect_uri?: string | undefined;
  response_type?: string | undefined;
  scope?: string | undefined;
  state?: string | undefined;
  nonce?: string | undefined;
  code_challenge?: string | undefined;
  code_challenge_method?: "S256" | "plain" | undefined;
  /** OIDC `prompt=create` or `screen_hint=signup` opens the sign-up form. */
  signup?: boolean | undefined;
  display?: "popup" | undefined;
};

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export const Route = createFileRoute("/oauth/authorize")({
  // The consent decision depends on the browser session, so render client-side.
  ssr: false,
  validateSearch: (search: Record<string, unknown>): Search => ({
    display: search["display"] === "popup" ? "popup" : undefined,
    client_id: str(search["client_id"]),
    redirect_uri: str(search["redirect_uri"]),
    response_type: str(search["response_type"]) ?? "code",
    scope: str(search["scope"]),
    state: str(search["state"]),
    nonce: str(search["nonce"]),
    code_challenge: str(search["code_challenge"]),
    signup:
      search["prompt"] === "create" || search["screen_hint"] === "signup" || undefined,
    code_challenge_method:
      search["code_challenge_method"] === "plain"
        ? "plain"
        : search["code_challenge_method"] === "S256"
          ? "S256"
          : undefined,
  }),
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
  component: AuthorizePage,
});

function AuthorizePage() {
  const search = Route.useSearch();
  const describe = useServerFn(describeAuthorizationRequest);
  const approve = useServerFn(approveAuthorizationRequest);
  const deny = useServerFn(denyAuthorizationRequest);

  const [request, setRequest] = useState<AuthorizationRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [returnTo, setReturnTo] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [pending, setPending] = useState<"approve" | "deny" | null>(null);

  const params = {
    client_id: search.client_id ?? "",
    redirect_uri: search.redirect_uri ?? "",
    response_type: search.response_type ?? "code",
    ...(search.scope ? { scope: search.scope } : {}),
    ...(search.state ? { state: search.state } : {}),
    ...(search.nonce ? { nonce: search.nonce } : {}),
    ...(search.code_challenge ? { code_challenge: search.code_challenge } : {}),
    ...(search.code_challenge_method
      ? { code_challenge_method: search.code_challenge_method }
      : {}),
  };

  const finish = useCallback((redirectTo: string) => {
    if (search.display === "popup" && window.opener && !window.opener.closed) {
      const result = popupResult(redirectTo);
      window.opener.postMessage(result.message, result.origin);
      setReturnTo(redirectTo);
      setCompleted(true);
      window.close();
      return;
    }
    window.location.replace(redirectTo);
  }, [search.display]);

  const load = useCallback(async () => {
    if (!search.client_id || !search.redirect_uri) {
      setError("This authorization link is missing client_id or redirect_uri.");
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      // Preserve the full consent URL so the user returns here after sign-in.
      const next = `${window.location.pathname}${window.location.search}`;
      const signup = search.signup ? "&mode=signup" : "";
      window.location.replace(`/auth?next=${encodeURIComponent(next)}${signup}`);
      return;
    }
    setEmail(data.session.user.email ?? null);
    try {
      const described = await describe({ data: params });
      // Already signed in on this device and previously approved: continue silently.
      if (described.previouslyApproved) {
        const { redirectTo } = await approve({ data: params });
        finish(redirectTo);
        return;
      }
      setRequest(described);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This request could not be validated.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search.client_id, search.redirect_uri, finish]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleApprove() {
    setPending("approve");
    try {
      const { redirectTo } = await approve({ data: params });
      finish(redirectTo);
    } catch (cause) {
      setPending(null);
      setError(cause instanceof Error ? cause.message : "Authorization failed.");
    }
  }

  async function handleDeny() {
    setPending("deny");
    try {
      const { redirectTo } = await deny({
        data: {
          client_id: params.client_id,
          redirect_uri: params.redirect_uri,
          ...(search.state ? { state: search.state } : {}),
        },
      });
      finish(redirectTo);
    } catch (cause) {
      setPending(null);
      setError(cause instanceof Error ? cause.message : "Could not cancel the request.");
    }
  }

  return (
    <div className={`relative flex min-h-screen items-center justify-center px-4 ${search.display === "popup" ? "bg-background py-6" : "bg-hero py-14"}`}>
      <div className="bg-grid absolute inset-0 opacity-30" aria-hidden />
      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-block" aria-label="EGREED Identity home">
            <EgreedLogo />
          </Link>
        </div>

        <div className="surface-panel p-6 sm:p-8">
          {completed ? (
            <div className="text-center" role="status">
              <ShieldCheck className="mx-auto size-8 text-primary" aria-hidden />
              <h1 className="mt-4 font-display text-xl font-semibold">Returning to your app</h1>
              <p className="mt-2 text-sm text-muted-foreground">Your request is complete. You can close this window.</p>
              <Button className="mt-6 w-full" onClick={() => { if (returnTo) window.location.replace(returnTo); }}>Continue to app</Button>
            </div>
          ) : error ? (
            <div className="text-center">
              <AlertTriangle className="mx-auto size-6 text-destructive" aria-hidden />
              <h1 className="mt-4 font-display text-xl font-semibold">Request not allowed</h1>
              <p className="mt-2 text-sm text-muted-foreground">{error}</p>
              <p className="mt-4 text-xs text-muted-foreground">
                For your safety this app can't continue. Close this window and contact the app's
                developer.
              </p>
            </div>
          ) : !request ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Validating request…
            </div>
          ) : (
            <>
              <ShieldCheck className="size-6 text-primary" aria-hidden />
              <h1 className="mt-4 font-display text-xl font-semibold">
                Continue to {request.client.name}
              </h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Signed in{email ? ` as ${email}` : " with your EGREED ID"}. Review the information you want to share.
              </p>
              {request.client.description && (
                <p className="mt-2 text-sm text-muted-foreground">{request.client.description}</p>
              )}

              <ul className="mt-6 space-y-2">
                {request.scopes.map((scope) => (
                  <li key={scope} className="flex gap-2 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      {SCOPE_LABELS[scope] ?? `Additional permission requested: ${scope}`}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground">
                Returning to <span className="break-all text-foreground">{new URL(request.redirectUri).hostname}</span>
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                Your password is never shared with this app. You can remove its access in your EGREED account.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Button variant="outline" onClick={handleDeny} disabled={pending !== null}>
                  {pending === "deny" && <Loader2 className="size-4 animate-spin" />}
                  Cancel
                </Button>
                <Button onClick={handleApprove} disabled={pending !== null}>
                  {pending === "approve" && <Loader2 className="size-4 animate-spin" />}
                  {request.previouslyApproved ? "Continue" : "Allow access"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

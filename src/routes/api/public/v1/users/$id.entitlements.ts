import { createFileRoute } from "@tanstack/react-router";

/**
 * Active EGREED product plans for a person. An OAuth token may read only its own user;
 * an API key needs billing:read and must belong to a platform owner/admin (EGREED products).
 */
export const Route = createFileRoute("/api/public/v1/users/$id/entitlements")({
  server: {
    handlers: {
      OPTIONS: async () => (await import("@/lib/oauth.server")).corsPreflight(),
      GET: async ({ request, params }) => {
        const oauth = await import("@/lib/oauth.server");
        const auth = await oauth.requireApiAccess(request, ["billing:read"]);
        if (auth.error) return auth.error;
        if (!/^[0-9a-f-]{36}$/i.test(params.id)) return oauth.oauthError("invalid_request", "Bad user id.");
        const p = auth.principal;
        if (p.kind === "oauth_token" && p.subjectId !== params.id)
          return oauth.oauthError("insufficient_scope", "A token can only read its own user.", 403);
        if (p.kind === "api_key") {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", p.subjectId).in("role", ["owner", "admin"]);
          if (!data?.length) return oauth.oauthError("insufficient_scope", "Only EGREED product keys can read subscriptions.", 403);
        }
        const { entitlementsFor } = await import("@/lib/billing.server");
        return oauth.jsonResponse({ user_id: params.id, entitlements: await entitlementsFor(params.id) });
      },
    },
  },
});

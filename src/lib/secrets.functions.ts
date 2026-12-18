import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/lib/auth-middleware";

const SECRETS = [
  { name: "SUPABASE_URL", purpose: "Address of the identity database and sign-in service.", sensitive: false },
  { name: "SUPABASE_PUBLISHABLE_KEY", purpose: "Public key used by browsers and servers to reach sign-in.", sensitive: false },
  { name: "SUPABASE_SERVICE_ROLE_KEY", purpose: "Privileged server key for token issuing and admin work.", sensitive: true },
  { name: "LOVABLE_API_KEY", purpose: "Powers the AI setup assistant.", sensitive: true },
  { name: "EGREED_ISSUER", purpose: "Optional override of the public OIDC issuer address.", sensitive: false },
] as const;

/** Only administrators can inspect configuration; private values never leave the server. */
export const listProjectSecrets = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: roles, error } = await context.supabase.from("user_roles").select("role")
      .eq("user_id", context.userId).in("role", ["admin", "owner"]).limit(1);
    if (error || !roles?.length) throw new Error("Only platform administrators can view project configuration.");
    return SECRETS.map((s) => {
      const value = process.env[s.name];
      return { ...s, configured: Boolean(value), value: s.sensitive ? null : value ?? null,
        maskedValue: value ? "•".repeat(16) : null };
    });
  });

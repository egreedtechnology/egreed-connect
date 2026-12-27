import { z } from "zod";

type Profile = {
  full_name: string | null; display_name: string | null; username: string | null;
  avatar_url: string | null; phone: string | null; job_title: string | null;
  locale: string; timezone: string; updated_at: string; created_at: string;
};
type Account = {
  email?: string | undefined; phone?: string | undefined;
  email_confirmed_at?: string | undefined; phone_confirmed_at?: string | undefined;
  user_metadata?: Record<string, unknown> | undefined;
};

/** Only explicit granted scopes reveal stored account information. */
export function accountClaims(userId: string, scopes: string[], profile: Profile | null, user: Account | null,
  subscriptions: { product: string; tier: string | null; plan: string | null; expires_at: string }[] = []) {
  const claims: Record<string, unknown> = { sub: userId };
  const metadata = user?.user_metadata ?? {};
  const text = (key: string) => typeof metadata[key] === "string" ? metadata[key] : null;
  if (scopes.includes("profile")) Object.assign(claims, {
    name: profile?.full_name || profile?.display_name || text("full_name"),
    given_name: text("given_name"), family_name: text("family_name"),
    preferred_username: profile?.username || null,
    nickname: profile?.display_name || null, picture: profile?.avatar_url || null,
    locale: profile?.locale ?? null, zoneinfo: profile?.timezone ?? null,
    job_title: profile?.job_title ?? null, created_at: profile?.created_at ?? null,
    updated_at: profile?.updated_at ? Math.floor(Date.parse(profile.updated_at) / 1000) : null,
  });
  if (scopes.includes("email")) Object.assign(claims, {
    email: user?.email ?? null, email_verified: Boolean(user?.email_confirmed_at),
  });
  if (scopes.includes("phone")) {
    const phone = profile?.phone || user?.phone || null;
    Object.assign(claims, {
      phone_number: phone,
      phone_number_verified: Boolean(phone && phone === user?.phone && user?.phone_confirmed_at),
    });
  }
  if (scopes.includes("billing:read")) claims["subscriptions"] = subscriptions;
  return claims;
}

export function headlessAccountScopes(requested: string[], keyScopes: string[]) {
  return [...new Set(["openid", "profile", "email", "offline_access", "identity:read",
    ...requested.filter((s) => s === "phone" || (s === "billing:read" && keyScopes.includes(s))),
  ])];
}

export function definedProfileFields<T extends Record<string, string | undefined>>(input: T) {
  const output: { [K in keyof T]?: string } = {};
  for (const key in input) if (input[key] !== undefined) output[key] = input[key];
  return output;
}

export function headlessKeyAllows(key: { revoked_at: string | null; expires_at: string | null; scopes: string[] } | null,
  tokenScopes: string[], now = Date.now()) {
  return Boolean(key && !key.revoked_at && (!key.expires_at || Date.parse(key.expires_at) > now)
    && key.scopes.includes("users:write") && (!tokenScopes.includes("billing:read") || key.scopes.includes("billing:read")));
}

export const accountPatchSchema = z.object({
  display_name: z.string().trim().max(120).optional(),
  full_name: z.string().trim().max(120).optional(),
  username: z.string().trim().regex(/^[a-zA-Z0-9_.-]{3,40}$/).optional(),
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/).optional(),
  avatar_url: z.string().url().max(2048).refine((v) => {
    const url = new URL(v);
    return url.protocol === "https:" && !url.username && !url.password;
  }, "Profile picture must use HTTPS without credentials.").optional(),
  job_title: z.string().trim().max(120).optional(),
  locale: z.string().trim().max(120).optional(),
  timezone: z.string().trim().max(120).optional(),
}).strict().refine((v) => Object.keys(v).length > 0, "Provide a profile field to update.");
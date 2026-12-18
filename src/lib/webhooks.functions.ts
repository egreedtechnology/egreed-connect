import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/lib/auth-middleware";
import { WEBHOOK_EVENT_IDS } from "@/lib/webhook-events";

const urlSchema = z.string().trim().max(500).url().refine((u) => {
  const x = new URL(u);
  return x.protocol === "https:" && !x.username && !x.password && !x.hash;
}, "Use a public HTTPS address without embedded credentials or fragments");

export type WebhookEndpointRow = {
  id: string; client_id: string | null; url: string; description: string | null;
  events: string[]; secret_last_four: string; is_active: boolean; created_at: string;
};

export const listWebhooks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [eps, dels] = await Promise.all([
      context.supabase.from("webhook_endpoints")
        .select("id, client_id, url, description, events, secret_last_four, is_active, created_at")
        .order("created_at", { ascending: false }),
      context.supabase.from("webhook_deliveries")
        .select("id, endpoint_id, event_type, status_code, success, duration_ms, error, created_at, payload, attempt, next_retry_at, retried")
        .order("created_at", { ascending: false }).limit(50),
    ]);
    return {
      endpoints: (eps.data ?? []) as WebhookEndpointRow[],
      deliveries: (dels.data ?? []).map((d) => ({ ...d, payload: JSON.stringify(d.payload, null, 2) })),
    };
  });

export const createWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({
    url: urlSchema,
    description: z.string().trim().max(200).optional(),
    clientId: z.string().max(200).nullable(),
    events: z.array(z.enum(WEBHOOK_EVENT_IDS)).min(1),
  }).parse(i))
  .handler(async ({ data, context }) => {
    const { newWebhookSecret, requireApprovedWebhookDestination } = await import("@/lib/webhooks.server");
    requireApprovedWebhookDestination(data.url);
    const { writeAuditLog } = await import("@/lib/identity.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.clientId) {
      const { data: c } = await context.supabase.from("oauth_clients").select("client_id").eq("client_id", data.clientId).maybeSingle();
      if (!c) throw new Error("That application was not found.");
    }
    const secret = newWebhookSecret();
    const { error } = await supabaseAdmin.from("webhook_endpoints").insert({
      owner_id: context.userId, url: data.url, description: data.description || null,
      client_id: data.clientId, events: data.events, secret, secret_last_four: secret.slice(-4),
    });
    if (error) throw new Error("Could not save this webhook.");
    await writeAuditLog({ userId: context.userId, eventType: "webhook.created", category: "security", description: `Webhook added for ${new URL(data.url).host}` });
    return { secret };
  });

const idOnly = z.object({ id: z.string().uuid() });

async function ownEndpoint(userId: string, id: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("webhook_endpoints").select("id, owner_id, url, secret").eq("id", id).eq("owner_id", userId).maybeSingle();
  if (!data) throw new Error("Webhook not found.");
  return { db: supabaseAdmin, ep: data };
}

export const updateWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => idOnly.extend({
    is_active: z.boolean().optional(),
    events: z.array(z.enum(WEBHOOK_EVENT_IDS)).min(1).optional(),
  }).parse(i))
  .handler(async ({ data, context }) => {
    const { db } = await ownEndpoint(context.userId, data.id);
    const patch: { is_active?: boolean; events?: string[] } = {};
    if (data.is_active !== undefined) patch.is_active = data.is_active;
    if (data.events) patch.events = data.events;
    await db.from("webhook_endpoints").update(patch).eq("id", data.id);
    return { ok: true };
  });

export const deleteWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => idOnly.parse(i))
  .handler(async ({ data, context }) => {
    const { db } = await ownEndpoint(context.userId, data.id);
    await db.from("webhook_endpoints").delete().eq("id", data.id);
    return { ok: true };
  });

export const rotateWebhookSecret = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => idOnly.parse(i))
  .handler(async ({ data, context }) => {
    const { db } = await ownEndpoint(context.userId, data.id);
    const { newWebhookSecret } = await import("@/lib/webhooks.server");
    const secret = newWebhookSecret();
    await db.from("webhook_endpoints").update({ secret, secret_last_four: secret.slice(-4) }).eq("id", data.id);
    return { secret };
  });

export const sendTestWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => idOnly.parse(i))
  .handler(async ({ data, context }) => {
    const { ep } = await ownEndpoint(context.userId, data.id);
    const { deliverWebhook } = await import("@/lib/webhooks.server");
    return deliverWebhook(ep, "ping", { message: "Test event from EGREED ID" });
  });

export const retryWebhookDelivery = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => idOnly.parse(i))
  .handler(async ({ data, context }) => {
    const { redeliver } = await import("@/lib/webhooks.server");
    const r = await redeliver(data.id, context.userId);
    if (!r) throw new Error("This delivery was already delivered or retried.");
    return r;
  });

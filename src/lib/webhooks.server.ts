import { webhookDestinationAllowed } from "./security-rules";
import type { WebhookEvent } from "@/lib/webhook-events";

type Endpoint = { id: string; owner_id: string; url: string; secret: string };

export function requireApprovedWebhookDestination(url: string): void {
  const hosts = (process.env["WEBHOOK_ALLOWED_HOSTS"] ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  if (!webhookDestinationAllowed(url, hosts)) throw new Error("Webhook destination is not approved by the platform administrator.");
}

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Signature header: t=<unix seconds>,v1=HMAC_SHA256(secret, `${t}.${body}`). */
export async function signWebhook(secret: string, body: string, t = Math.floor(Date.now() / 1000)) {
  return `t=${t},v1=${await hmacHex(secret, `${t}.${body}`)}`;
}

export function newWebhookSecret(): string {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return "whsec_" + [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** Automatic retries: attempt 2..MAX after 1, 2, 4, 8, 16 minutes. */
export const WEBHOOK_MAX_ATTEMPTS = 6;
export function retryDelayMs(attempt: number): number {
  return 60_000 * 2 ** (attempt - 1);
}

export function shouldAutoRetry(success: boolean, type: string, attempt: number): boolean {
  return !success && type !== "ping" && attempt < WEBHOOK_MAX_ATTEMPTS;
}

type DeliverOpts = { payload?: { id: string; type: string; created_at: string; data: unknown }; attempt?: number; retryOf?: string | null };

export async function deliverWebhook(ep: Endpoint, type: string, data: Record<string, unknown>, opts: DeliverOpts = {}) {
  const attempt = opts.attempt ?? 1;
  const payload = opts.payload ?? { id: crypto.randomUUID(), type, created_at: new Date().toISOString(), data };
  const id = payload.id;
  const body = JSON.stringify(payload);
  const started = Date.now();
  let status: number | null = null;
  let error: string | null = null;
  try {
    requireApprovedWebhookDestination(ep.url);
    const res = await fetch(ep.url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(3000),
      headers: {
        "content-type": "application/json",
        "user-agent": "EGREED-ID-Webhooks/1.0",
        "x-egreed-event": type,
        "x-egreed-delivery": id,
        "x-egreed-attempt": String(attempt),
        "x-egreed-signature": await signWebhook(ep.secret, body),
      },
      body,
    });
    status = res.status;
    await res.body?.cancel();
  } catch (e) {
    error = e instanceof Error ? e.message.slice(0, 300) : "Request failed";
  }
  const success = status !== null && status >= 200 && status < 300;
  const nextRetryAt = shouldAutoRetry(success, type, attempt)
    ? new Date(Date.now() + retryDelayMs(attempt)).toISOString() : null;
  const db = await admin();
  const { error: saveError } = await db.from("webhook_deliveries").insert({
    endpoint_id: ep.id, owner_id: ep.owner_id, event_type: type, payload: JSON.parse(body),
    status_code: status, success, duration_ms: Date.now() - started,
    error: error ?? (success ? null : `HTTP ${status}`),
    attempt, next_retry_at: nextRetryAt, retry_of: opts.retryOf ?? null,
  });
  if (saveError) throw new Error("Could not record webhook delivery.");
  return { success, status, error, nextRetryAt };
}

/** Re-sends a failed delivery's original payload (same event id) and closes the old row. */
export async function redeliver(deliveryId: string, ownerId?: string) {
  const db = await admin();
  let read = db.from("webhook_deliveries").select("endpoint_id").eq("id", deliveryId);
  if (ownerId) read = read.eq("owner_id", ownerId);
  const { data: original } = await read.maybeSingle();
  if (!original) return null;
  const { data: ep } = await db.from("webhook_endpoints").select("id, owner_id, url, secret, is_active").eq("id", original.endpoint_id).maybeSingle();
  if (!ep || !ep.is_active) return { success: false, status: null, error: "Endpoint is paused or deleted", nextRetryAt: null };
  const now = new Date();
  let q = db.from("webhook_deliveries").update({ retry_claimed_until: new Date(now.getTime() + 60_000).toISOString() })
    .or(`retry_claimed_until.is.null,retry_claimed_until.lt.${now.toISOString()}`)
    .eq("id", deliveryId).eq("success", false).eq("retried", false);
  if (ownerId) q = q.eq("owner_id", ownerId);
  const { data: claimed } = await q.select("id, endpoint_id, event_type, payload, attempt").maybeSingle();
  if (!claimed) return null;
  const payload = claimed.payload as NonNullable<DeliverOpts["payload"]>;
  try {
    const result = await deliverWebhook(ep, claimed.event_type, {}, { payload, attempt: claimed.attempt + 1, retryOf: claimed.id });
    const { error } = await db.from("webhook_deliveries").update({ next_retry_at: null, retried: true, retry_claimed_until: null }).eq("id", claimed.id);
    if (error) throw new Error("Could not finish recording webhook retry.");
    return result;
  } catch (error) {
    await db.from("webhook_deliveries").update({ retry_claimed_until: null }).eq("id", claimed.id);
    throw error;
  }
}

export async function processDueRetries(limit = 25) {
  const db = await admin();
  const { data: due } = await db.from("webhook_deliveries").select("id")
    .lte("next_retry_at", new Date().toISOString()).eq("retried", false)
    .lt("attempt", WEBHOOK_MAX_ATTEMPTS).neq("event_type", "ping").order("next_retry_at").limit(limit);
  const results = await Promise.allSettled((due ?? []).map((d) => redeliver(d.id)));
  await db.rpc("sync_webhook_retry_schedule");
  return { processed: results.filter((r) => r.status === "fulfilled" && r.value !== null).length };
}

/**
 * Notifies every developer endpoint whose apps this person has approved.
 * Payloads carry only the user's id (sub) and event details — never profile data.
 */
export async function dispatchUserEvent(userId: string, type: WebhookEvent, data: Record<string, unknown> = {}, onlyClientIds?: string[]) {
  try {
    const db = await admin();
    let clientIds = onlyClientIds;
    if (!clientIds) {
      const { data: consents } = await db.from("oauth_consents").select("client_id").eq("user_id", userId);
      clientIds = (consents ?? []).map((c) => c.client_id);
    }
    if (!clientIds.length) return;
    const { data: clients } = await db.from("oauth_clients").select("client_id, owner_id").in("client_id", clientIds);
    const owners = [...new Set((clients ?? []).map((c) => c.owner_id))];
    if (!owners.length) return;
    const { data: endpoints } = await db
      .from("webhook_endpoints")
      .select("id, owner_id, url, secret, client_id, events")
      .in("owner_id", owners)
      .eq("is_active", true)
      .contains("events", [type]);
    const targets = (endpoints ?? []).filter((ep) =>
      ep.client_id ? clientIds.includes(ep.client_id) : true,
    );
    await Promise.allSettled(
      targets.map((ep) => {
        const appIds = (clients ?? []).filter((c) => c.owner_id === ep.owner_id && (!ep.client_id || c.client_id === ep.client_id)).map((c) => c.client_id);
        return deliverWebhook(ep, type, { sub: userId, client_ids: appIds, ...data });
      }),
    );
  } catch (e) {
    console.error("webhook dispatch failed", e);
  }
}

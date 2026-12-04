import type { WebhookEvent } from "@/lib/webhook-events";

type Endpoint = { id: string; owner_id: string; url: string; secret: string };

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

export async function deliverWebhook(ep: Endpoint, type: string, data: Record<string, unknown>) {
  const id = crypto.randomUUID();
  const payload = { id, type, created_at: new Date().toISOString(), data };
  const body = JSON.stringify(payload);
  const started = Date.now();
  let status: number | null = null;
  let error: string | null = null;
  try {
    const res = await fetch(ep.url, {
      method: "POST",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
      headers: {
        "content-type": "application/json",
        "user-agent": "EGREED-ID-Webhooks/1.0",
        "x-egreed-event": type,
        "x-egreed-delivery": id,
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
  const db = await admin();
  await db.from("webhook_deliveries").insert({
    endpoint_id: ep.id, owner_id: ep.owner_id, event_type: type, payload: JSON.parse(body),
    status_code: status, success, duration_ms: Date.now() - started,
    error: error ?? (success ? null : `HTTP ${status}`),
  });
  return { success, status, error };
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
      ep.client_id ? clientIds!.includes(ep.client_id) : true,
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

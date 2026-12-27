import { mapStatus, transactionStatus } from "./pesapal.server";

/** New end date: extend from the later of now and the current end. */
export function extendValidUntil(current: Date | null, periodDays: number, now = new Date()): Date {
  const start = current && current > now ? current : now;
  return new Date(start.getTime() + periodDays * 86_400_000);
}

/**
 * Re-checks a payment with Pesapal and, when completed with the expected amount,
 * activates or extends the subscription exactly once.
 */
export async function verifyAndApply(orderTrackingId: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: tx } = await db.from("payment_transactions").select("*").eq("order_tracking_id", orderTrackingId).maybeSingle();
  if (!tx || tx.provider !== "pesapal") return { status: "unknown" as const };
  const st = await transactionStatus(orderTrackingId);
  const { data, error } = await db.rpc("apply_verified_payment", {
    _tracking_id: orderTrackingId, _status: mapStatus(st.status_code), _amount: Number(st.amount),
    _currency: st.currency, _reference: st.merchant_reference, _method: st.payment_method ?? "",
    _confirmation: st.confirmation_code ?? "", _raw: JSON.parse(JSON.stringify(st)),
  });
  if (error) throw new Error("Payment verification could not be completed.");
  const result = data as { status: "unknown" | "pending" | "completed" | "failed" | "reversed"; activated: boolean; product?: string; tier?: string; validUntil?: string };
  if (result.activated) {
    const { dispatchUserEvent } = await import("./webhooks.server");
    await dispatchUserEvent(tx.user_id, "subscription.activated", {
      product: result.product, tier: result.tier, valid_until: result.validUntil,
    });
  }
  return { status: result.status, txId: tx.id };
}

export async function entitlementsFor(userId: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data, error } = await db.from("subscriptions")
    .select("product, status, valid_until, product_plans(tier, name)")
    .eq("user_id", userId).eq("status", "active").gt("valid_until", new Date().toISOString());
  if (error) throw new Error("Subscriptions are temporarily unavailable.");
  return (data ?? []).map((s) => ({
    product: s.product, tier: s.product_plans?.tier ?? null, plan: s.product_plans?.name ?? null, expires_at: s.valid_until,
  }));
}

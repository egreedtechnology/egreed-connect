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
  if (!tx) return { status: "unknown" as const };
  const st = await transactionStatus(orderTrackingId);
  let status = mapStatus(st.status_code);
  const amountOk = st.merchant_reference === tx.merchant_reference
    && Number(st.amount) >= Number(tx.amount) && st.currency?.toUpperCase() === tx.currency.toUpperCase();
  if (status === "completed" && !amountOk) status = "failed";
  await db.from("payment_transactions").update({
    status, payment_method: st.payment_method ?? null, confirmation_code: st.confirmation_code ?? null,
    raw_status: st as unknown as Record<string, unknown>,
  }).eq("id", tx.id);
  if (status !== "completed") return { status, txId: tx.id };

  const { data: claimed } = await db.from("payment_transactions")
    .update({ applied_at: new Date().toISOString() }).eq("id", tx.id).is("applied_at", null).select("id").maybeSingle();
  if (!claimed) return { status, txId: tx.id };

  const { data: plan } = await db.from("product_plans").select("*").eq("id", tx.plan_id).single();
  const { data: sub } = await db.from("subscriptions").select("valid_until, product")
    .eq("user_id", tx.user_id).eq("product", plan!.product).maybeSingle();
  const validUntil = extendValidUntil(sub ? new Date(sub.valid_until) : null, plan!.period_days);
  await db.from("subscriptions").upsert({
    user_id: tx.user_id, product: plan!.product, plan_id: plan!.id, status: "active", valid_until: validUntil.toISOString(),
  }, { onConflict: "user_id,product" });
  await db.from("audit_logs").insert({
    user_id: tx.user_id, event_type: "billing.payment_completed", event_category: "billing", status: "success",
    description: `Paid for ${plan!.product_name} ${plan!.name}`,
    metadata: { amount: tx.amount, currency: tx.currency, method: st.payment_method ?? null },
  });
  const { dispatchUserEvent } = await import("./webhooks.server");
  await dispatchUserEvent(tx.user_id, "subscription.activated", {
    product: plan!.product, tier: plan!.tier, valid_until: validUntil.toISOString(),
  });
  return { status, txId: tx.id };
}

export async function entitlementsFor(userId: string) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data } = await db.from("subscriptions")
    .select("product, status, valid_until, product_plans(tier, name)")
    .eq("user_id", userId).eq("status", "active").gt("valid_until", new Date().toISOString());
  return (data ?? []).map((s) => ({
    product: s.product, tier: s.product_plans?.tier ?? null, plan: s.product_plans?.name ?? null, expires_at: s.valid_until,
  }));
}

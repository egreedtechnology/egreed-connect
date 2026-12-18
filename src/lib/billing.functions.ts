import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/lib/auth-middleware";
import { canPurchasePlan } from "./billing-rules";

export const getBillingOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [plans, subs, txs] = await Promise.all([
      context.supabase.from("product_plans").select("id, product, product_name, tier, name, description, features, price, currency, period_days, is_demo").eq("is_active", true).order("sort_order"),
      context.supabase.from("subscriptions").select("product, status, valid_until, plan_id"),
      context.supabase.from("payment_transactions").select("id, plan_id, amount, currency, status, payment_method, created_at, provider, environment").order("created_at", { ascending: false }).limit(20),
    ]);
    const { telcoConnections } = await import("./telco.server");
    if (plans.error || subs.error || txs.error) throw new Error("Could not load billing. Please try again.");
    return {
      plans: plans.data ?? [], subscriptions: subs.data ?? [], payments: txs.data ?? [],
      connections: telcoConnections(), mode: "sandbox" as const,
    };
  });

export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ planId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { pesapalConfigured, submitOrder } = await import("./pesapal.server");
    if (!pesapalConfigured()) throw new Error("Payments aren't set up yet.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { data: plan } = await db.from("product_plans").select("*").eq("id", data.planId).eq("is_active", true).maybeSingle();
    if (!plan) throw new Error("That plan isn't available.");
    if (!canPurchasePlan(plan)) throw new Error("This is a preview plan. Pricing has not been approved yet.");
    const { data: profile } = await db.from("profiles").select("full_name").eq("id", context.userId).maybeSingle();
    const email = (context.claims as { email?: string }).email;
    if (!email) throw new Error("Your account has no email address.");
    const { getRequest } = await import("@tanstack/react-start/server");
    const { issuerFromRequest } = await import("./oauth.server");
    const origin = issuerFromRequest(getRequest());
    const reference = `EGR-${crypto.randomUUID().replace(/-/g, "").slice(0, 20).toUpperCase()}`;
    const { error: insertError } = await db.from("payment_transactions").insert({
      user_id: context.userId, plan_id: plan.id, merchant_reference: reference, amount: plan.price, currency: plan.currency, environment: (await import("./pesapal.server")).pesapalEnv(),
    });
    if (insertError) throw new Error("Could not create your payment.");
    const order = await submitOrder({
      reference, amount: Number(plan.price), currency: plan.currency,
      description: `${plan.product_name} ${plan.name}`, email, name: profile?.full_name,
      callbackUrl: `${origin}/billing/callback`, ipnUrl: `${origin}/api/public/v1/billing/pesapal/ipn`,
    });
    const { error: saveError } = await db.from("payment_transactions").update({ order_tracking_id: order.order_tracking_id }).eq("merchant_reference", reference);
    if (saveError) throw new Error("Could not save payment details. Please contact us before trying again.");
    return { redirectUrl: order.redirect_url };
  });

export const confirmPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ orderTrackingId: z.string().min(8).max(100) }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: tx } = await context.supabase.from("payment_transactions").select("id").eq("order_tracking_id", data.orderTrackingId).maybeSingle();
    if (!tx) return { status: "unknown" as const };
    const { verifyAndApply } = await import("./billing.server");
    const r = await verifyAndApply(data.orderTrackingId);
    return { status: r.status };
  });

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/lib/auth-middleware";
import { detectTelco, normalizeRwandaPhone, simulatedStatus, telcoCheckoutSchema } from "./telco-rules";

export const startMobileMoney = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => telcoCheckoutSchema.parse(input))
  .handler(async ({ context, data }) => {
    const provider = detectTelco(data.phone)!;
    const phone = normalizeRwandaPhone(data.phone)!;
    const { data: plan, error: planError } = await context.supabase.from("product_plans").select("id, price, currency").eq("id", data.planId).eq("is_active", true).maybeSingle();
    if (planError || !plan || Number(plan.price) <= 0 || plan.currency !== "RWF") throw new Error("Choose an available Rwanda payment plan.");
    const { count, error: limitError } = await context.supabase.from("payment_transactions").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 15 * 60000).toISOString());
    if (limitError || (count ?? 0) >= 10) throw new Error("Please wait before starting more payment tests.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const id = crypto.randomUUID();
    const reference = `EGR-${id}`;
    const currency = data.connection === "provider" && provider === "mtn" ? "EUR" : "RWF";
    const { error } = await db.from("payment_transactions").insert({ id, user_id: context.userId, plan_id: plan.id, merchant_reference: reference, order_tracking_id: id, amount: plan.price, currency, provider: data.connection === "simulator" ? "simulator" : provider, environment: "sandbox", payment_method: `${provider.toUpperCase()} sandbox`, status: "pending" });
    if (error) throw new Error("Could not save the test payment.");
    try {
      if (data.connection === "simulator") {
        const status = simulatedStatus(data.scenario);
        const { error: saveError } = await db.from("payment_transactions").update({ status }).eq("id", id);
        if (saveError) throw new Error("Could not save the simulation result.");
        return { id, status, message: `Simulation ${status}. No money moved and no real subscription was activated.` };
      }
      const { startTelcoSandbox } = await import("./telco.server");
      await startTelcoSandbox({ provider, id, reference, amount: Number(plan.price), phone });
      return { id, status: "pending", message: "Sandbox request submitted. Check its status below; no real money or phone prompt is involved." };
    } catch (error) {
      await db.from("payment_transactions").update({ status: "failed" }).eq("id", id);
      throw error;
    }
  });

export const checkMobileMoney = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }) => {
    const { data: tx, error } = await context.supabase.from("payment_transactions").select("id, provider, environment, status, merchant_reference, amount, currency").eq("id", data.id).maybeSingle();
    if (error || !tx) throw new Error("Payment not found.");
    if (tx.environment !== "sandbox" || (tx.provider !== "mtn" && tx.provider !== "airtel")) throw new Error("Only provider sandbox payments can be checked here.");
    const { telcoSandboxStatus } = await import("./telco.server");
    const result = await telcoSandboxStatus(tx.provider, tx.id);
    if (tx.provider === "mtn" && (result.amount !== Number(tx.amount) || result.currency !== tx.currency || result.reference !== tx.merchant_reference)) throw new Error("The provider returned mismatched payment details.");
    const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
    const { error: saveError } = await db.from("payment_transactions").update({ status: result.status }).eq("id", tx.id).eq("environment", "sandbox");
    if (saveError) throw new Error("Could not save payment status.");
    return { status: result.status };
  });

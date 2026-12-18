import { z } from "zod";
import type { TelcoProvider } from "./telco-rules";

// Provider sandbox only. Production requires a separate approved deployment configuration.
const bases = { mtn: "https://sandbox.momodeveloper.mtn.com", airtel: "https://openapiuat.airtel.africa" };
export function telcoConnections() {
  return {
    mtn: !!process.env["MTN_MOMO_SUBSCRIPTION_KEY"] && !!process.env["MTN_MOMO_API_USER"] && !!process.env["MTN_MOMO_API_KEY"],
    airtel: !!process.env["AIRTEL_CLIENT_ID"] && !!process.env["AIRTEL_CLIENT_SECRET"],
  };
}
async function request(provider: TelcoProvider, path: string, init: RequestInit) {
  const response = await fetch(`${bases[provider]}${path}`, { ...init, redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("The telco sandbox could not accept this request. Check your sandbox credentials.");
  return response;
}
async function auth(provider: TelcoProvider) {
  if (!telcoConnections()[provider]) throw new Error("This telco sandbox is not connected yet.");
  if (provider === "mtn") {
    const response = await request(provider, "/collection/token/", { method: "POST", headers: {
      Authorization: `Basic ${btoa(`${process.env["MTN_MOMO_API_USER"]}:${process.env["MTN_MOMO_API_KEY"]}`)}`,
      "Ocp-Apim-Subscription-Key": process.env["MTN_MOMO_SUBSCRIPTION_KEY"]!,
    } });
    const token = z.object({ access_token: z.string().min(1) }).parse(await response.json());
    return { Authorization: `Bearer ${token.access_token}`, "Ocp-Apim-Subscription-Key": process.env["MTN_MOMO_SUBSCRIPTION_KEY"]!, "X-Target-Environment": "sandbox", "Content-Type": "application/json" };
  }
  const response = await request(provider, "/auth/oauth2/token", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ client_id: process.env["AIRTEL_CLIENT_ID"], client_secret: process.env["AIRTEL_CLIENT_SECRET"], grant_type: "client_credentials" }) });
  const token = z.object({ access_token: z.string().min(1) }).parse(await response.json());
  return { Authorization: `Bearer ${token.access_token}`, "Content-Type": "application/json", "X-Country": "RW", "X-Currency": "RWF" };
}
export async function startTelcoSandbox(input: { provider: TelcoProvider; id: string; reference: string; amount: number; phone: string }) {
  const headers = await auth(input.provider);
  if (input.provider === "mtn") {
    // MTN's sandbox uses EUR and provider-defined test MSISDNs, not a real phone prompt.
    await request("mtn", "/collection/v1_0/requesttopay", { method: "POST", headers: { ...headers, "X-Reference-Id": input.id }, body: JSON.stringify({ amount: String(input.amount), currency: "EUR", externalId: input.reference, payer: { partyIdType: "MSISDN", partyId: "46733123453" }, payerMessage: "EGREED sandbox", payeeNote: "Test payment only" }) });
  } else {
    const response = await request("airtel", "/merchant/v1/payments/", { method: "POST", headers, body: JSON.stringify({ reference: input.reference, subscriber: { country: "RW", currency: "RWF", msisdn: input.phone.slice(3) }, transaction: { amount: input.amount, country: "RW", currency: "RWF", id: input.id } }) });
    const accepted = z.object({ status: z.object({ success: z.boolean() }) }).parse(await response.json());
    if (!accepted.status.success) throw new Error("Airtel did not accept the sandbox payment.");
  }
}
export async function telcoSandboxStatus(provider: TelcoProvider, id: string) {
  const headers = await auth(provider);
  const response = await request(provider, provider === "mtn" ? `/collection/v1_0/requesttopay/${encodeURIComponent(id)}` : `/standard/v1/payments/${encodeURIComponent(id)}`, { method: "GET", headers });
  if (provider === "mtn") {
    const result = z.object({ status: z.enum(["SUCCESSFUL", "FAILED", "PENDING"]), amount: z.string(), currency: z.string(), externalId: z.string() }).parse(await response.json());
    return { status: result.status === "SUCCESSFUL" ? "completed" : result.status === "FAILED" ? "failed" : "pending", amount: Number(result.amount), currency: result.currency, reference: result.externalId };
  }
  const result = z.object({ status: z.object({ success: z.boolean() }), data: z.object({ transaction: z.object({ id: z.string(), status: z.string() }) }) }).parse(await response.json());
  if (!result.status.success || result.data.transaction.id !== id) throw new Error("Airtel could not verify this sandbox payment.");
  const status = result.data.transaction.status;
  // Airtel status alone is never sufficient to fulfill a live subscription.
  return { status: status === "TS" ? "completed" : status === "TF" ? "failed" : "pending", amount: null, currency: "RWF", reference: null };
}

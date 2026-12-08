/** Pesapal API v3 client. Never trust an IPN body: always re-check status with Pesapal. */
const BASES = { sandbox: "https://cybqa.pesapal.com/pesapalv3/api", live: "https://pay.pesapal.com/v3/api" } as const;

export function pesapalEnv(): keyof typeof BASES {
  return process.env["PESAPAL_ENV"] === "live" ? "live" : "sandbox";
}
function base() { return BASES[pesapalEnv()]; }

export function pesapalConfigured(): boolean {
  return !!process.env["PESAPAL_CONSUMER_KEY"] && !!process.env["PESAPAL_CONSUMER_SECRET"];
}

async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    ...init,
    signal: AbortSignal.timeout(15_000),
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
    },
  });
  const body = (await res.json().catch(() => ({}))) as T & { error?: { message?: string } | null };
  if (!res.ok || (body as { error?: unknown }).error) {
    console.error("pesapal error", path, res.status);
    throw new Error("Payment provider error");
  }
  return body;
}

let cached: { token: string; exp: number } | null = null;
export async function pesapalToken(): Promise<string> {
  if (!pesapalConfigured()) throw new Error("Payments aren't set up yet.");
  if (cached && cached.exp > Date.now() + 30_000) return cached.token;
  const r = await call<{ token: string; expiryDate: string }>("/Auth/RequestToken", {
    method: "POST",
    body: JSON.stringify({
      consumer_key: process.env["PESAPAL_CONSUMER_KEY"],
      consumer_secret: process.env["PESAPAL_CONSUMER_SECRET"],
    }),
  });
  if (!r.token) throw new Error("Payment provider authentication failed.");
  cached = { token: r.token, exp: Date.parse(r.expiryDate) || Date.now() + 4 * 60_000 };
  return r.token;
}

/** Registers (once per URL+environment) the IPN address and caches its id. */
export async function ensureIpnId(ipnUrl: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const key = `pesapal_ipn:${pesapalEnv()}:${ipnUrl}`;
  const { data } = await supabaseAdmin.from("billing_settings").select("value").eq("key", key).maybeSingle();
  if (data?.value) return data.value;
  const token = await pesapalToken();
  const r = await call<{ ipn_id: string }>("/URLSetup/RegisterIPN", {
    method: "POST", token, body: JSON.stringify({ url: ipnUrl, ipn_notification_type: "GET" }),
  });
  await supabaseAdmin.from("billing_settings").upsert({ key, value: r.ipn_id });
  return r.ipn_id;
}

export async function submitOrder(input: {
  reference: string; amount: number; currency: string; description: string;
  callbackUrl: string; ipnUrl: string; email: string; name?: string | null | undefined;
}) {
  const token = await pesapalToken();
  const notification_id = await ensureIpnId(input.ipnUrl);
  const [first, ...rest] = (input.name ?? "").trim().split(/\s+/);
  return call<{ order_tracking_id: string; redirect_url: string }>("/Transactions/SubmitOrderRequest", {
    method: "POST", token,
    body: JSON.stringify({
      id: input.reference, currency: input.currency, amount: input.amount,
      description: input.description.slice(0, 100), callback_url: input.callbackUrl, notification_id,
      billing_address: { email_address: input.email, first_name: first || undefined, last_name: rest.join(" ") || undefined },
    }),
  });
}

export type PesapalStatus = {
  payment_method?: string; amount: number; currency: string; status_code: number;
  payment_status_description?: string; confirmation_code?: string; merchant_reference: string;
};
export async function transactionStatus(orderTrackingId: string): Promise<PesapalStatus> {
  const token = await pesapalToken();
  return call<PesapalStatus>(`/Transactions/GetTransactionStatus?orderTrackingId=${encodeURIComponent(orderTrackingId)}`, { method: "GET", token });
}

/** Pesapal status_code: 0 invalid, 1 completed, 2 failed, 3 reversed. */
export function mapStatus(code: number): "pending" | "completed" | "failed" | "reversed" {
  return code === 1 ? "completed" : code === 2 ? "failed" : code === 3 ? "reversed" : "pending";
}

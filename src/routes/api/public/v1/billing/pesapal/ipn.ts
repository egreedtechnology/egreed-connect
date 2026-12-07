import { createFileRoute } from "@tanstack/react-router";

/** Pesapal IPN. The notice is only a hint: status is re-checked with Pesapal before anything changes. */
async function handle(request: Request) {
  const url = new URL(request.url);
  let p: Record<string, string> = Object.fromEntries(url.searchParams);
  if (request.method === "POST") p = { ...p, ...((await request.json().catch(() => ({}))) as Record<string, string>) };
  const id = String(p["OrderTrackingId"] ?? "");
  const ref = String(p["OrderMerchantReference"] ?? "");
  const type = String(p["OrderNotificationType"] ?? "IPNCHANGE");
  let status = 200;
  if (!/^[A-Za-z0-9-]{8,100}$/.test(id)) status = 500;
  else {
    try { await (await import("@/lib/billing.server")).verifyAndApply(id); }
    catch (e) { console.error("ipn failed", e); status = 500; }
  }
  return Response.json({ orderNotificationType: type, orderTrackingId: id, orderMerchantReference: ref, status });
}

export const Route = createFileRoute("/api/public/v1/billing/pesapal/ipn")({
  server: { handlers: { GET: ({ request }) => handle(request), POST: ({ request }) => handle(request) } },
});

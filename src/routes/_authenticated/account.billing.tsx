import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, CreditCard, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getBillingOverview } from "@/lib/billing.functions";

import { startMobileMoney, checkMobileMoney } from "@/lib/telco.functions";
import { detectTelco, telcoCheckoutSchema } from "@/lib/telco-rules";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/account/billing")({
  head: () => ({ meta: [
    { title: "Billing — EGREED Identity" },
    { name: "description", content: "Plans and payments for every EGREED product." },
    { property: "og:title", content: "Billing — EGREED Identity" },
    { property: "og:description", content: "Plans and payments for every EGREED product." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: BillingPage,
});

const money = (n: number, c: string) => `${Number(n).toLocaleString()} ${c}`;

function BillingPage() {
  const fetchOverview = useServerFn(getBillingOverview);
  const checkout = useServerFn(startMobileMoney);
  const checkPayment = useServerFn(checkMobileMoney);
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState("");
  const [planId, setPlanId] = useState("");
  const [connection, setConnection] = useState<"simulator" | "provider">("simulator");
  const [scenario, setScenario] = useState<"success" | "failed" | "pending">("success");
  const [message, setMessage] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["billing"] });
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["billing"], queryFn: () => fetchOverview() });
  const pay = useMutation({
    mutationFn: () => checkout({ data: telcoCheckoutSchema.parse({ planId: planId || data?.plans[0]?.id, phone, connection, scenario }) }),
    onSuccess: (r) => { setMessage(r.message); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusCheck = useMutation({
    mutationFn: (id: string) => checkPayment({ data: { id } }),
    onSuccess: (r) => { setMessage(`Sandbox payment: ${r.status}. No real subscription was activated.`); void refresh(); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isError) return <div className="space-y-3"><p>Could not load billing.</p><Button onClick={() => void refetch()}>Try again</Button></div>;
  if (isPending || !data) return <Skeleton className="h-96" />;
  const products = [...new Set(data.plans.map((p) => p.product))];
  const planName = (id: string) => data.plans.find((p) => p.id === id);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">Billing</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Subscriptions and payment history for your EGREED products.
        </p>
        {data.mode === "sandbox" && <Badge variant="outline" className="mt-3">Test mode — no real money</Badge>}
        <p className="mt-3 text-sm text-muted-foreground">Direct MTN MoMo and Airtel Money. Live collection is not enabled.</p>
      </header>

      <section className="surface-panel space-y-4 p-5" aria-labelledby="mobile-money-title">
        <h2 id="mobile-money-title" className="text-lg font-semibold">Mobile Money sandbox</h2>
        <p className="text-sm text-muted-foreground">Simulator tests work without credentials. Provider tests require sandbox credentials. Neither moves real money nor activates real subscriptions.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="payment-plan">Test plan</Label>
            <select id="payment-plan" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={planId || data.plans[0]?.id || ""} onChange={(e) => setPlanId(e.target.value)}>
              {data.plans.map((p) => <option key={p.id} value={p.id}>{p.product_name} — {p.name}</option>)}
            </select>
          </div>
          <div className="space-y-2"><Label htmlFor="payment-phone">Mobile money number</Label><Input id="payment-phone" type="tel" maxLength={20} placeholder="078 or 072 followed by 7 digits" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <p className="text-xs text-muted-foreground">{detectTelco(phone) === "mtn" ? "MTN MoMo detected" : detectTelco(phone) === "airtel" ? "Airtel Money detected" : "Enter a Rwanda MTN or Airtel number."} Network selection is based on the number prefix.</p>
          </div>
          <div className="space-y-2"><Label htmlFor="payment-connection">Test connection</Label>
            <select id="payment-connection" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={connection} onChange={(e) => setConnection(e.target.value === "provider" ? "provider" : "simulator")}>
              <option value="simulator">Local simulator — no credentials needed</option><option value="provider">Real provider sandbox</option>
            </select>
          </div>
          {connection === "simulator" && <div className="space-y-2"><Label htmlFor="payment-scenario">Simulated result</Label>
            <select id="payment-scenario" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={scenario} onChange={(e) => setScenario(e.target.value as typeof scenario)}>
              <option value="success">Success</option><option value="failed">Failed</option><option value="pending">Pending</option>
            </select>
          </div>}
        </div>
        <p className="text-xs text-muted-foreground">MTN sandbox: {data.connections.mtn ? "Configured" : "Not connected"} · Airtel sandbox: {data.connections.airtel ? "Configured" : "Not connected"}</p>
        {connection === "provider" && <p className="text-sm text-muted-foreground">MTN sandbox uses EUR and a provider test number, not your real phone. Airtel test behavior depends on your approved sandbox application.</p>}
        <Button disabled={!data.plans.length || pay.isPending || (connection === "provider" && (!detectTelco(phone) || !data.connections[detectTelco(phone)!]))} onClick={() => pay.mutate()}>{pay.isPending ? "Submitting test…" : "Run sandbox payment"}</Button>
        {message && <p role="status" className="text-sm">{message}</p>}
      </section>

      {products.map((product) => {
        const plans = data.plans.filter((p) => p.product === product);
        const sub = data.subscriptions.find((s) => s.product === product);
        const active = sub && sub.status === "active" && new Date(sub.valid_until) > new Date();
        return (
          <section key={product} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="truncate text-lg font-semibold">{plans[0]?.product_name}</h2>
              {active && <Badge>Active until {new Date(sub.valid_until).toLocaleDateString()}</Badge>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {plans.map((p) => {
                const current = active && sub.plan_id === p.id;
                return (
                  <div key={p.id} className="surface-panel flex flex-col gap-3 p-5">
                    <div>
                      <p className="font-medium">{p.name}</p>
                      {p.is_demo && <Badge variant="outline" className="mt-1">Example plan — not for sale</Badge>}
                      <p className="text-sm text-muted-foreground">{p.description}</p>
                    </div>
                    <p className="text-2xl font-semibold">{money(p.price, p.currency)}<span className="text-sm font-normal text-muted-foreground"> / {p.period_days} days</span></p>
                    <ul className="space-y-1 text-sm">
                      {p.features.map((f) => <li key={f} className="flex gap-2"><Check className="size-4 shrink-0 text-primary" />{f}</li>)}
                    </ul>
                    <Button className="mt-auto" disabled={pay.isPending} onClick={() => { setPlanId(p.id); setMessage("Plan selected for sandbox testing only."); }}>
                      Test this plan
                    </Button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Payments</h2>
        {!data.payments.length ? (
          <p className="text-sm text-muted-foreground">No payments yet.</p>
        ) : (
          <div className="surface-panel divide-y divide-border">
            {data.payments.map((t) => (
              <div key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{planName(t.plan_id)?.product_name} {planName(t.plan_id)?.name}</p>
                  <p className="flex items-center gap-1 text-muted-foreground">
                    {/mobile|momo|airtel|mtn/i.test(t.payment_method ?? "") ? <Smartphone className="size-3" /> : <CreditCard className="size-3" />}
                    {t.payment_method ?? "—"} · {new Date(t.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p>{money(t.amount, t.currency)}</p>
                  {t.environment === "sandbox" && <p className="text-xs text-muted-foreground">{t.provider === "simulator" ? "Simulated" : "Provider sandbox"}</p>}
                  {t.environment === "sandbox" && (t.provider === "mtn" || t.provider === "airtel") && t.status === "pending" && <Button size="sm" variant="outline" disabled={statusCheck.isPending} onClick={() => statusCheck.mutate(t.id)}>Check status</Button>}
                  <Badge variant={t.status === "completed" ? "default" : t.status === "pending" ? "outline" : "destructive"}>{t.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

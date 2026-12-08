import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, CreditCard, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getBillingOverview, startCheckout } from "@/lib/billing.functions";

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
  const checkout = useServerFn(startCheckout);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["billing"], queryFn: () => fetchOverview() });
  const pay = useMutation({
    mutationFn: (planId: string) => checkout({ data: { planId } }),
    onSuccess: (r) => window.location.assign(r.redirectUrl),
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
        {!data.ready && <p className="mt-3 text-sm text-destructive">Payments aren't connected yet.</p>}
      </header>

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
                    <Button className="mt-auto" disabled={p.is_demo || !data.ready || pay.isPending} onClick={() => pay.mutate(p.id)}>
                      {current ? "Renew" : "Choose plan"}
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

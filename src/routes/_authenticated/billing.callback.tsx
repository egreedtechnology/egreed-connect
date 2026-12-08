import { useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { confirmPayment } from "@/lib/billing.functions";

export const Route = createFileRoute("/_authenticated/billing/callback")({
  validateSearch: (s) => z.object({ OrderTrackingId: z.string().optional() }).parse(s),
  head: () => ({ meta: [
    { title: "Payment confirmation — EGREED Identity" },
    { name: "description", content: "Check the verified status of your EGREED subscription payment." },
    { property: "og:title", content: "Payment confirmation — EGREED Identity" },
    { property: "og:description", content: "Check the verified status of your EGREED subscription payment." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: CallbackPage,
});

function CallbackPage() {
  const { OrderTrackingId } = Route.useSearch();
  const confirm = useServerFn(confirmPayment);
  const m = useMutation({ mutationFn: (id: string) => confirm({ data: { orderTrackingId: id } }) });
  useEffect(() => { if (OrderTrackingId) m.mutate(OrderTrackingId); }, [OrderTrackingId]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = m.data?.status;
  const text = m.isPending ? "Checking your payment…"
    : status === "completed" ? "Payment received. Your plan is active."
    : status === "pending" ? "Payment still processing. Approve the prompt on your phone, then check Billing."
    : m.isError ? "We couldn't check your payment. Please try again."
    : status === "unknown" ? "Payment not found for your account."
    : status ? "This payment didn't go through." : "No payment to check.";
  return (
    <div className="surface-panel mx-auto max-w-md space-y-4 p-8 text-center">
      <h1 className="text-xl font-semibold">{text}</h1>
      {OrderTrackingId && (m.isError || status === "pending") && <Button variant="outline" disabled={m.isPending} onClick={() => m.mutate(OrderTrackingId)}>Check again</Button>}
      <Button asChild><Link to="/account/billing">Go to Billing</Link></Button>
    </div>
  );
}

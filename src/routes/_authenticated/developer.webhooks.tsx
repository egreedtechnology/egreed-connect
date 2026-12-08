import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Copy, RefreshCw, RotateCcw, Send, Trash2, Webhook } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { WEBHOOK_EVENTS, type WebhookEvent } from "@/lib/webhook-events";
import {
  createWebhook, deleteWebhook, listWebhooks, retryWebhookDelivery, rotateWebhookSecret, sendTestWebhook, updateWebhook,
} from "@/lib/webhooks.functions";

export const Route = createFileRoute("/_authenticated/developer/webhooks")({
  head: () => ({
    meta: [
      { title: "Webhooks — EGREED Identity" },
      { name: "description", content: "Get signed notifications when sessions, profiles or app access change." },
      { property: "og:title", content: "Webhooks — EGREED Identity" },
      { property: "og:description", content: "Manage signed event notifications and retry failed deliveries." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WebhooksPage,
});

function WebhooksPage() {
  const qc = useQueryClient();
  const key = ["developer", "webhooks"];
  const list = useServerFn(listWebhooks);
  const create = useServerFn(createWebhook);
  const update = useServerFn(updateWebhook);
  const remove = useServerFn(deleteWebhook);
  const rotate = useServerFn(rotateWebhookSecret);
  const test = useServerFn(sendTestWebhook);
  const retryFn = useServerFn(retryWebhookDelivery);
  const { data, isPending } = useQuery({ queryKey: key, queryFn: () => list() });
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [events, setEvents] = useState<WebhookEvent[]>(WEBHOOK_EVENTS.map((e) => e.id));
  const [secret, setSecret] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: key });
  const fail = (e: Error) => toast.error(e.message);

  const add = useMutation({
    mutationFn: () => create({ data: { url, description, clientId: null, events } }),
    onSuccess: (r) => { setSecret(r.secret); setUrl(""); setDescription(""); refresh(); },
    onError: fail,
  });
  const toggle = useMutation({
    mutationFn: (v: { id: string; is_active: boolean }) => update({ data: v }), onSuccess: refresh, onError: fail,
  });
  const del = useMutation({ mutationFn: (id: string) => remove({ data: { id } }), onSuccess: refresh, onError: fail });
  const rot = useMutation({
    mutationFn: (id: string) => rotate({ data: { id } }),
    onSuccess: (r) => { setSecret(r.secret); refresh(); }, onError: fail,
  });
  const ping = useMutation({
    mutationFn: (id: string) => test({ data: { id } }),
    onSuccess: (r) => {
      if (r.success) toast.success(`Delivered (HTTP ${r.status})`);
      else toast.error(`Delivery failed: ${r.error ?? `HTTP ${r.status}`}`);
      refresh();
    },
    onError: fail,
  });

  const retry = useMutation({
    mutationFn: (id: string) => retryFn({ data: { id } }),
    onSuccess: (r) => {
      if (r.success) toast.success(`Delivered (HTTP ${r.status})`);
      else toast.error(`Retry failed: ${r.error ?? `HTTP ${r.status}`}`);
      refresh();
    },
    onError: fail,
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold">Webhooks</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          EGREED ID calls your server when something changes for people who use your apps. Each request is signed
          with your endpoint's secret in the <code className="font-mono text-primary">X-Egreed-Signature</code> header.
        </p>
      </header>

      {secret && (
        <section className="surface-panel border-primary/40 p-5">
          <p className="text-sm font-medium">Signing secret — shown once</p>
          <div className="mt-3 flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded bg-muted px-3 py-2 font-mono text-xs">{secret}</code>
            <Button size="sm" variant="outline" onClick={() => { void navigator.clipboard.writeText(secret); toast.success("Copied"); }}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <Button size="sm" className="mt-3" onClick={() => setSecret(null)}>I've stored it safely</Button>
        </section>
      )}

      <section className="surface-panel space-y-4 p-5">
        <h2 className="font-semibold">Add an endpoint</h2>
        <Input placeholder="https://your-app.com/webhooks/egreed" value={url} onChange={(e) => setUrl(e.target.value)} />
        <Input placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          {WEBHOOK_EVENTS.map((ev) => (
            <label key={ev.id} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
              <Checkbox
                checked={events.includes(ev.id)}
                onCheckedChange={(c) => setEvents((cur) => (c ? [...cur, ev.id] : cur.filter((x) => x !== ev.id)))}
              />
              <span className="min-w-0">
                <span className="font-medium">{ev.label}</span> <code className="font-mono text-xs text-muted-foreground">{ev.id}</code>
                <span className="block text-xs text-muted-foreground">{ev.description}</span>
              </span>
            </label>
          ))}
        </div>
        <Button disabled={!url || !events.length || add.isPending} onClick={() => add.mutate()}>
          <Webhook className="mr-2 h-4 w-4" /> Add endpoint
        </Button>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Your endpoints</h2>
        {isPending ? <Skeleton className="h-24" /> : !data?.endpoints.length ? (
          <p className="text-sm text-muted-foreground">No endpoints yet.</p>
        ) : data.endpoints.map((ep) => (
          <div key={ep.id} className="surface-panel space-y-3 p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-sm">{ep.url}</p>
                <p className="text-xs text-muted-foreground">{ep.description || "No description"} · secret ends in {ep.secret_last_four}</p>
              </div>
              <Switch checked={ep.is_active} onCheckedChange={(v) => toggle.mutate({ id: ep.id, is_active: v })} />
            </div>
            <div className="flex flex-wrap gap-1">{ep.events.map((e) => <Badge key={e} variant="secondary">{e}</Badge>)}</div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={ping.isPending} onClick={() => ping.mutate(ep.id)}><Send className="mr-1 h-4 w-4" />Send test</Button>
              <Button size="sm" variant="outline" onClick={() => { if (confirm("The old secret stops working immediately. Continue?")) rot.mutate(ep.id); }}><RefreshCw className="mr-1 h-4 w-4" />New secret</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => { if (confirm("Delete this endpoint?")) del.mutate(ep.id); }}><Trash2 className="mr-1 h-4 w-4" />Delete</Button>
            </div>
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Recent deliveries</h2>
        {!data?.deliveries.length ? <p className="text-sm text-muted-foreground">No deliveries yet.</p> : data.deliveries.map((d) => (
          <details key={d.id} className="surface-panel p-3 text-sm">
            <summary className="flex cursor-pointer flex-wrap items-center gap-2">
              <Badge variant={d.success ? "default" : "destructive"}>{d.success ? "Delivered" : "Failed"}</Badge>
              <code className="font-mono text-xs">{d.event_type}</code>
              <span className="text-xs text-muted-foreground">Attempt {d.attempt} · {d.status_code ?? "—"} · {d.duration_ms ?? 0} ms · {new Date(d.created_at).toLocaleString()}</span>
              {!d.success && d.next_retry_at && !d.retried && (
                <span className="text-xs text-muted-foreground">· Auto-retry {new Date(d.next_retry_at).toLocaleTimeString()}</span>
              )}
              {!d.success && d.retried && <span className="text-xs text-muted-foreground">· Retried</span>}
              {!d.success && !d.retried && d.event_type !== "ping" && (
                <Button size="sm" variant="outline" className="ml-auto h-7" disabled={retry.isPending}
                  onClick={(e) => { e.preventDefault(); retry.mutate(d.id); }}>
                  <RotateCcw className="mr-1 h-3.5 w-3.5" />Retry now
                </Button>
              )}
            </summary>
            {d.error && <p className="mt-2 text-xs text-destructive">{d.error}</p>}
            <pre className="mt-2 overflow-x-auto rounded bg-muted p-3 font-mono text-xs">{d.payload}</pre>
          </details>
        ))}
      </section>
    </div>
  );
}

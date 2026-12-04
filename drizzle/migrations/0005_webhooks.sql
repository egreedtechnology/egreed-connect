CREATE TABLE public.webhook_endpoints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  client_id text,
  url text NOT NULL,
  description text,
  events text[] NOT NULL DEFAULT ARRAY['session.revoked','user.updated']::text[],
  secret text NOT NULL,
  secret_last_four text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT (id, owner_id, client_id, url, description, events, secret_last_four, is_active, created_at, updated_at) ON public.webhook_endpoints TO authenticated;
GRANT ALL ON public.webhook_endpoints TO service_role;
ALTER TABLE public.webhook_endpoints ENABLE ROW LEVEL SECURITY;
CREATE POLICY webhook_endpoints_read_own ON public.webhook_endpoints FOR SELECT TO authenticated USING ((select auth.uid()) = owner_id);
CREATE INDEX webhook_endpoints_owner_idx ON public.webhook_endpoints (owner_id, created_at DESC);
CREATE TRIGGER webhook_endpoints_updated BEFORE UPDATE ON public.webhook_endpoints FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.webhook_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint_id uuid NOT NULL REFERENCES public.webhook_endpoints(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  event_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status_code integer,
  success boolean NOT NULL DEFAULT false,
  duration_ms integer,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.webhook_deliveries TO authenticated;
GRANT ALL ON public.webhook_deliveries TO service_role;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY webhook_deliveries_read_own ON public.webhook_deliveries FOR SELECT TO authenticated USING ((select auth.uid()) = owner_id);
CREATE INDEX webhook_deliveries_owner_idx ON public.webhook_deliveries (owner_id, created_at DESC);
CREATE INDEX webhook_deliveries_endpoint_idx ON public.webhook_deliveries (endpoint_id, created_at DESC);
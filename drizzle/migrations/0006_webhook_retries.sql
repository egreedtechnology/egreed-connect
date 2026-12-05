ALTER TABLE public.webhook_deliveries
  ADD COLUMN attempt integer NOT NULL DEFAULT 1,
  ADD COLUMN next_retry_at timestamptz,
  ADD COLUMN retry_of uuid,
  ADD COLUMN retried boolean NOT NULL DEFAULT false;
CREATE INDEX webhook_deliveries_retry_idx ON public.webhook_deliveries (next_retry_at) WHERE next_retry_at IS NOT NULL;
CREATE OR REPLACE FUNCTION public.sync_webhook_retry_schedule()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE needs_work boolean;
BEGIN
  PERFORM pg_advisory_xact_lock(9183462);
  SELECT EXISTS(SELECT 1 FROM public.webhook_deliveries d JOIN public.webhook_endpoints e ON e.id = d.endpoint_id WHERE d.next_retry_at IS NOT NULL AND NOT d.retried AND e.is_active) INTO needs_work;
  PERFORM cron.alter_job(1, active := needs_work);
END $$;
REVOKE ALL ON FUNCTION public.sync_webhook_retry_schedule() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_webhook_retry_schedule() TO service_role;
CREATE OR REPLACE FUNCTION public.webhook_retry_schedule_changed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN PERFORM public.sync_webhook_retry_schedule(); RETURN NULL; END $$;
REVOKE ALL ON FUNCTION public.webhook_retry_schedule_changed() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER webhook_deliveries_retry_schedule AFTER INSERT OR UPDATE OR DELETE ON public.webhook_deliveries FOR EACH STATEMENT EXECUTE FUNCTION public.webhook_retry_schedule_changed();
CREATE TRIGGER webhook_endpoints_retry_schedule AFTER UPDATE OR DELETE ON public.webhook_endpoints FOR EACH STATEMENT EXECUTE FUNCTION public.webhook_retry_schedule_changed();
SELECT public.sync_webhook_retry_schedule();
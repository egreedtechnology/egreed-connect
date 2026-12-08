CREATE OR REPLACE FUNCTION public.apply_verified_payment(_tracking_id text, _status text, _amount numeric, _currency text, _reference text, _method text, _confirmation text, _raw jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE tx public.payment_transactions%ROWTYPE; plan public.product_plans%ROWTYPE; until_at timestamptz; changed boolean := false;
BEGIN
  SELECT * INTO tx FROM public.payment_transactions WHERE order_tracking_id = _tracking_id FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'unknown', 'activated', false); END IF;
  IF _status NOT IN ('pending','completed','failed','reversed') THEN RAISE EXCEPTION 'Invalid payment status'; END IF;
  IF _status = 'completed' AND (_amount IS DISTINCT FROM tx.amount OR upper(_currency) IS DISTINCT FROM upper(tx.currency) OR _reference IS DISTINCT FROM tx.merchant_reference) THEN
    RAISE EXCEPTION 'Payment details mismatch';
  END IF;
  IF tx.applied_at IS NOT NULL THEN RETURN jsonb_build_object('status', tx.status, 'activated', false, 'txId', tx.id); END IF;
  IF _status = 'completed' THEN
    SELECT * INTO STRICT plan FROM public.product_plans WHERE id = tx.plan_id;
    IF plan.period_days <= 0 THEN RAISE EXCEPTION 'Invalid billing period'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended(tx.user_id::text || ':' || plan.product, 0));
    SELECT greatest(valid_until, now()) INTO until_at FROM public.subscriptions WHERE user_id = tx.user_id AND product = plan.product FOR UPDATE;
    until_at := coalesce(until_at, now()) + make_interval(days => plan.period_days);
    INSERT INTO public.subscriptions(user_id, product, plan_id, status, valid_until)
      VALUES(tx.user_id, plan.product, plan.id, 'active', until_at)
      ON CONFLICT(user_id, product) DO UPDATE SET plan_id = EXCLUDED.plan_id, status = 'active', valid_until = EXCLUDED.valid_until;
    INSERT INTO public.audit_logs(user_id, event_type, event_category, status, description, metadata)
      VALUES(tx.user_id, 'billing.payment_completed', 'billing', 'success', 'Verified product payment', jsonb_build_object('amount',tx.amount,'currency',tx.currency,'transaction_id',tx.id));
    changed := true;
  END IF;
  UPDATE public.payment_transactions SET status = _status, payment_method = _method, confirmation_code = _confirmation, raw_status = _raw,
    applied_at = CASE WHEN changed THEN now() ELSE applied_at END WHERE id = tx.id;
  RETURN jsonb_build_object('status', _status, 'activated', changed, 'txId', tx.id, 'userId', tx.user_id, 'product', plan.product, 'tier', plan.tier, 'validUntil', until_at);
END $$;
REVOKE ALL ON FUNCTION public.apply_verified_payment(text,text,numeric,text,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_verified_payment(text,text,numeric,text,text,text,text,jsonb) TO service_role;
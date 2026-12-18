ALTER TABLE public.payment_transactions ADD COLUMN provider text NOT NULL DEFAULT 'pesapal', ADD COLUMN environment text NOT NULL DEFAULT 'sandbox';
ALTER TABLE public.payment_transactions ADD CONSTRAINT payment_provider_valid CHECK (provider IN ('pesapal','mtn','airtel','simulator')), ADD CONSTRAINT payment_environment_valid CHECK (environment IN ('sandbox','live'));
DO $migration$
DECLARE definition text;
BEGIN
 SELECT pg_get_functiondef('public.apply_verified_payment(text,text,numeric,text,text,text,text,jsonb)'::regprocedure) INTO definition;
 definition := replace(definition, '  IF _status = ''completed'' AND', '  IF tx.environment <> ''live'' THEN
    UPDATE public.payment_transactions SET status = _status, payment_method = _method, confirmation_code = _confirmation, raw_status = _raw WHERE id = tx.id;
    RETURN jsonb_build_object(''status'', _status, ''activated'', false, ''txId'', tx.id, ''sandbox'', true);
  END IF;
  IF _status = ''completed'' AND');
 IF position('tx.environment' in definition) = 0 THEN RAISE EXCEPTION 'Payment safety patch did not match'; END IF;
 EXECUTE definition;
END $migration$;
CREATE TABLE public.product_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product text NOT NULL,
  product_name text NOT NULL,
  tier text NOT NULL,
  name text NOT NULL,
  description text,
  features text[] NOT NULL DEFAULT '{}',
  price numeric(12,2) NOT NULL,
  currency text NOT NULL DEFAULT 'RWF',
  period_days integer NOT NULL DEFAULT 30,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product, tier)
);
GRANT SELECT ON public.product_plans TO anon, authenticated;
GRANT ALL ON public.product_plans TO service_role;
ALTER TABLE public.product_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY product_plans_read_active ON public.product_plans FOR SELECT TO anon, authenticated USING (is_active);

CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product text NOT NULL,
  plan_id uuid NOT NULL REFERENCES public.product_plans(id),
  status text NOT NULL DEFAULT 'active',
  valid_until timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product)
);
GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY subscriptions_read_own ON public.subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_id uuid NOT NULL REFERENCES public.product_plans(id),
  merchant_reference text NOT NULL UNIQUE,
  order_tracking_id text UNIQUE,
  amount numeric(12,2) NOT NULL,
  currency text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  payment_method text,
  confirmation_code text,
  raw_status jsonb,
  applied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_transactions TO authenticated;
GRANT ALL ON public.payment_transactions TO service_role;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY payment_transactions_read_own ON public.payment_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER payment_transactions_updated_at BEFORE UPDATE ON public.payment_transactions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.billing_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.billing_settings TO service_role;
ALTER TABLE public.billing_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.product_plans (product, product_name, tier, name, description, features, price, sort_order) VALUES
 ('mail','EGREED Mail','starter','Starter','For individuals', ARRAY['5 GB storage','1 custom address'], 2000, 1),
 ('mail','EGREED Mail','pro','Pro','For professionals', ARRAY['50 GB storage','5 custom addresses','Priority support'], 5000, 2),
 ('iwawe','Iwawe','standard','Standard','Everyday use', ARRAY['Core features'], 3000, 3),
 ('iwawe','Iwawe','business','Business','For teams', ARRAY['Everything in Standard','Team accounts','Priority support'], 10000, 4);
CREATE TABLE public.reseller_mercadopago_connections (
 user_id uuid PRIMARY KEY,
 token_ciphertext text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.reseller_mercadopago_connections FROM anon, authenticated;
GRANT ALL ON public.reseller_mercadopago_connections TO service_role;
ALTER TABLE public.reseller_mercadopago_connections ENABLE ROW LEVEL SECURITY;
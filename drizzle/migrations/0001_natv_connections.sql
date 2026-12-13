CREATE TABLE public.natv_connections (user_id uuid PRIMARY KEY, key_ciphertext text NOT NULL, reseller_name text NOT NULL DEFAULT '', credits numeric NOT NULL DEFAULT 0, active_clients integer NOT NULL DEFAULT 0, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.natv_connections TO service_role;
ALTER TABLE public.natv_connections ENABLE ROW LEVEL SECURITY;
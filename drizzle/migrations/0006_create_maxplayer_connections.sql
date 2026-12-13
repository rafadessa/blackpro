CREATE TABLE public.maxplayer_connections (
  user_id uuid PRIMARY KEY,
  token_ciphertext text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.maxplayer_connections TO service_role;
ALTER TABLE public.maxplayer_connections ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.maxplayer_connections IS 'Service-only encrypted MaxPlayer credentials. Authenticated handlers expose only the requesting user connection status.';
ALTER TABLE public.natv_connections ADD COLUMN IF NOT EXISTS natv_reseller_id bigint;
CREATE UNIQUE INDEX IF NOT EXISTS natv_connections_reseller_identity ON public.natv_connections(natv_reseller_id);
COMMENT ON COLUMN public.natv_connections.natv_reseller_id IS 'Verified upstream NATV reseller identity; never accepted from the browser.';
<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Live chat uses the external José backend with the provider JWT, owner-keyed cancellable queries (leads every 5 seconds, open messages every 4 seconds), optimistic human messages with rollback, and server-confirmed AI toggles; no Cloud or demo chat fallback is allowed.
- Use shared José shell/provider components with distinct TanStack leaf routes; this keeps navigation and account state consistent.
- Operational views never fall back to demo records; external-login users must not query private Cloud records without a separately verified Cloud session, preserving existing RLS boundaries.
- Keep reseller account summaries and wallet display in the shared shell using the external backend's returned user data; this avoids replacing real balances with unauthenticated Cloud fallbacks.
- Keep NATV credentials encrypted in a service-only table; only NATV login verifies an upstream key before issuing app authentication, and subsequent operations require app authentication. Never store the NATV key in the browser.
- Browser authentication persists the external backend token and user in localStorage through the shared session module/provider; route access, restore and logout use this state without requiring a Cloud session or refresh token. Private endpoints still verify credentials server-side.
- Browser NATV login posts only to the full external José backend URL, without local/public fallbacks or direct NATV calls; preserve backend error text and original network exceptions so connection failures are visible.
- Read reseller name, credits and optional VIP flag from NATV, and wallet money from owner-scoped José records; missing VIP confirmation never grants unlimited access.
- Derive each Evolution instance name solely from the verified user UUID; never accept a caller-supplied instance name.
- Installability is manifest-only without offline caching or service workers, protecting previews from stale content.
- Financial examples are demo-only; no wallet credits or payment success may be fabricated before payment-provider integration.
- Mercado Pago callbacks are only triggers; re-fetch payment status, currency, amount and external reference, then apply atomic service-only wallet functions to prevent duplicate credits or reversals.
- Connection cards submit only to the external José backend through the shared integration POST helper using the stored JWT and JSON headers; initial NATV/Watch Hub/MaxPlayer/Mercado Pago status comes from the stored user without automatic status requests, and successful saves update that user. This avoids incompatible Cloud authentication and never confirms failed or HTML responses.
- WhatsApp QR generation uses only the external connect POST and renders its base64 image; without an explicit connection confirmation endpoint, scanning must not fabricate a connected status.
- Existing Cloud MaxPlayer and Mercado Pago APIs retain service-only encrypted credentials after bearer verification; the external connection cards never use them as a fallback, and wallet payment connectors remain unchanged.

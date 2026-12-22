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
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The bank's ledger lives in Lovable Cloud tables (`bank_accounts`, `bank_transfers`, `bank_entries`, `bank_cards`). Why: the owner decided the whole bank runs in Lovable Cloud, not in an outside banking system.
- Balances change only inside the database functions `bank_transfer` and `bank_deposit`; no route, server function or phone code writes `bank_accounts`, `bank_entries` or `bank_transfers` directly. Why: one checked, atomic path keeps balances and entries in step and append-only.
- Customer-facing bank reads and writes go through the caller's own database client (row-level security), never the admin client. Why: a customer must only ever reach their own money.
- The phone reaches data only through operations under `src/routes/api/public/` and `expo/lib/api.gen.ts`. Why: installed builds depend on that contract.
- Signed-out phone screens show the example bank from `expo/lib/sample.ts`, flagged `example: true`; a signed-in customer never sees example money. Why: example money must never read as real.

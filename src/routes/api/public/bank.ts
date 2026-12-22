import { createFileRoute } from "@tanstack/react-router";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { Bank } from "@/lib/api-schemas/bank";

export const Route = createFileRoute("/api/public/bank")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getBank",
        output: Bank,
        // Every read runs as the signed-in customer, so the database only ever hands back their own rows.
        handler: async ({ supabase }) => {
          const readAccounts = () =>
            supabase.from("bank_accounts").select("id, name, kind, account_number, balance_cents").order("kind", { ascending: true });
          let accounts = await readAccounts();
          if (accounts.error) throw accounts.error;
          if (accounts.data.length < 2) {
            // A customer's first visit opens their Everyday and Savings accounts, both at zero.
            const opened = await supabase.rpc("bank_open_accounts");
            if (opened.error) throw opened.error;
            accounts = await readAccounts();
            if (accounts.error) throw accounts.error;
          }
          const [entries, card] = await Promise.all([
            supabase
              .from("bank_entries")
              .select("id, account_id, title, symbol, amount_cents, created_at, note")
              .order("created_at", { ascending: false })
              .order("id", { ascending: true })
              .limit(300),
            supabase.from("bank_cards").select("frozen, online_payments").maybeSingle(),
          ]);
          if (entries.error) throw entries.error;
          if (card.error) throw card.error;
          return {
            accounts: accounts.data.map((a) => ({
              id: a.id,
              name: a.name,
              kind: a.kind === "savings" ? ("savings" as const) : ("everyday" as const),
              number: a.account_number,
              balance: Number(a.balance_cents),
            })),
            entries: entries.data.map((e) => ({
              id: e.id,
              accountId: e.account_id,
              title: e.title,
              symbol: e.symbol,
              amount: Number(e.amount_cents),
              at: new Date(e.created_at).toISOString(),
              note: e.note,
            })),
            card: { frozen: card.data?.frozen ?? false, onlinePayments: card.data?.online_payments ?? true },
          };
        },
      }),
    ),
  },
});

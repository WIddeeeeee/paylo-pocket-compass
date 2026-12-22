import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { NewTransfer, transferProblem } from "@/lib/api-schemas/bank";

export const Route = createFileRoute("/api/public/bank/transfers")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "transferMoney",
        input: NewTransfer,
        output: z.object({ entryId: z.uuid() }),
        // The database decides: it checks the account is the caller's, the balance covers it, and posts both sides together.
        handler: async ({ input, supabase }) => {
          if (Boolean(input.toAccountId) === Boolean(input.toPersonId)) throw apiError(422, "unknown");
          let toNumber: string | undefined;
          let label: string | undefined;
          if (input.toPersonId) {
            const person = await supabase.from("saved_people").select("name, account_number").eq("id", input.toPersonId).maybeSingle();
            if (person.error) throw person.error;
            if (!person.data) throw apiError(422, "unknown");
            if (!person.data.account_number) throw apiError(422, "no-account");
            toNumber = person.data.account_number;
            label = person.data.name;
          }
          const { data, error } = await supabase.rpc("bank_transfer", {
            p_from: input.fromId,
            p_amount_cents: input.amount,
            p_key: input.key,
            ...(input.toAccountId ? { p_to_account: input.toAccountId } : {}),
            ...(toNumber ? { p_to_number: toNumber } : {}),
            ...(label ? { p_label: label } : {}),
            ...(input.note ? { p_note: input.note } : {}),
          });
          if (error) {
            const problem = transferProblem(error.message);
            if (problem) throw apiError(422, problem);
            throw error;
          }
          return { entryId: data };
        },
      }),
    ),
  },
});

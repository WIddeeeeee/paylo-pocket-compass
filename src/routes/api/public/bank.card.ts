import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { BankCard } from "@/lib/api-schemas/bank";

export const Route = createFileRoute("/api/public/bank/card")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "setCard",
        input: z.object({ frozen: z.boolean().optional(), onlinePayments: z.boolean().optional() }),
        output: BankCard,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("bank_cards")
            .update({ ...withoutUndefined({ frozen: input.frozen, online_payments: input.onlinePayments }), updated_at: new Date().toISOString() })
            .eq("user_id", userId)
            .select("frozen, online_payments")
            .maybeSingle();
          if (error) throw error;
          if (!data) throw apiError(404, "Card not found");
          return { frozen: data.frozen, onlinePayments: data.online_payments };
        },
      }),
    ),
  },
});

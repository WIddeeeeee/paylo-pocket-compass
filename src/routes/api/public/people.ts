import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { NewPerson, Person, toPerson } from "@/lib/api-schemas/person";

export const Route = createFileRoute("/api/public/people")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPeople",
        output: z.object({ people: z.array(Person) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("saved_people")
            .select("id, name, handle, account_number")
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          return { people: data.map(toPerson) };
        },
      }),
      apiPost({
        name: "addPerson",
        input: NewPerson,
        output: Person,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase
            .from("saved_people")
            .insert({ name: input.name, handle: input.handle, account_number: input.accountNumber ?? null })
            .select("id, name, handle, account_number")
            .single();
          if (error) throw error;
          return toPerson(data);
        },
      }),
    ),
  },
});

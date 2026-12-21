import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { NewPerson, Person } from "@/lib/api-schemas/person";

export const Route = createFileRoute("/api/public/people")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listPeople",
        output: z.object({ people: z.array(Person) }),
        handler: async ({ supabase }) => {
          const { data, error } = await supabase
            .from("saved_people")
            .select("id, name, handle")
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(200);
          if (error) throw error;
          return { people: data };
        },
      }),
      apiPost({
        name: "addPerson",
        input: NewPerson,
        output: Person,
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.from("saved_people").insert(input).select("id, name, handle").single();
          if (error) throw error;
          return data;
        },
      }),
    ),
  },
});

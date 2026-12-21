import { z } from "zod/v4";

/** A person the customer has saved to pay again. Not money: it lives in Lovable Cloud. */
export const Person = z.object({ id: z.uuid(), name: z.string(), handle: z.string() });

export const NewPerson = z.object({
  name: z.string().trim().min(1).max(80),
  handle: z.string().trim().min(1).max(80),
});

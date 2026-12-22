import { z } from "zod/v4";

/** A Paylo account number as people type it: spaces and dashes are dropped, twelve digits remain. */
export const AccountNumber = z
  .string()
  .transform((s) => s.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^\d{12}$/));

/** A person the customer has saved to pay again. */
export const Person = z.object({
  id: z.uuid(),
  name: z.string(),
  handle: z.string(),
  /** Their Paylo account number; null until the customer adds it, and money cannot be sent to them without it. */
  accountNumber: z.string().nullable(),
});

export const NewPerson = z.object({
  name: z.string().trim().min(1).max(80),
  handle: z.string().trim().min(1).max(80),
  accountNumber: AccountNumber.optional(),
});

export const toPerson = (row: { id: string; name: string; handle: string; account_number: string | null }) => ({
  id: row.id,
  name: row.name,
  handle: row.handle,
  accountNumber: row.account_number,
});

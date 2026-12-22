import { z } from "zod/v4";

/** The most one transfer may move, in cents. The database enforces the same cap. */
export const TRANSFER_LIMIT_CENTS = 1_000_000;

export const BankAccount = z.object({
  id: z.uuid(),
  name: z.string(),
  kind: z.enum(["everyday", "savings"]),
  number: z.string(),
  /** Cents. */
  balance: z.number().int(),
});

export const BankEntry = z.object({
  id: z.uuid(),
  accountId: z.uuid(),
  title: z.string(),
  symbol: z.string(),
  /** Cents; negative when money left the account. */
  amount: z.number().int(),
  at: z.iso.datetime({ offset: true }),
  note: z.string().nullable(),
});

export const BankCard = z.object({ frozen: z.boolean(), onlinePayments: z.boolean() });

export const Bank = z.object({ accounts: z.array(BankAccount), entries: z.array(BankEntry), card: BankCard });

export const NewTransfer = z.object({
  fromId: z.uuid(),
  /** One of the two: another of the customer's own accounts, or a person they saved. */
  toAccountId: z.uuid().optional(),
  toPersonId: z.uuid().optional(),
  amount: z.number().int().positive().max(TRANSFER_LIMIT_CENTS),
  note: z.string().trim().max(80).optional(),
  /** Made once per payment on the phone; sending it again never moves the money twice. */
  key: z.uuid(),
});

export const TRANSFER_PROBLEMS = ["no-amount", "too-much", "same-account", "unknown", "over-limit", "no-account"] as const;

/** The reason inside a database refusal such as "PAYLO:too-much", or null when it is something else. */
export function transferProblem(message: string | undefined): (typeof TRANSFER_PROBLEMS)[number] | null {
  const code = /PAYLO:([a-z-]+)/.exec(message ?? "")?.[1];
  return (TRANSFER_PROBLEMS as readonly string[]).includes(code ?? "") ? (code as (typeof TRANSFER_PROBLEMS)[number]) : null;
}

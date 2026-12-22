// Paylo's money rules, free of React and the phone so they can be tested. Every amount is in cents.

export type Account = {
  id: string;
  name: string;
  kind: "everyday" | "savings";
  number: string;
  /** Only the example accounts carry one. */
  routing?: string;
  balance: number;
};

export type Entry = {
  id: string;
  accountId: string;
  title: string;
  /** SF Symbol name; drawn through `symbolProps`. */
  symbol: string;
  /** Negative when money leaves the account. */
  amount: number;
  at: number;
  pending?: boolean;
  note?: string;
};

export type Bill = { id: string; title: string; symbol: string; amount: number; dueAt: number };
export type Payee = { id: string; name: string; handle: string; /** Their Paylo account number; real money needs it. */ accountNumber?: string | null };

export type Bank = {
  accounts: Account[];
  entries: Entry[];
  bills: Bill[];
  payees: Payee[];
  cardFrozen: boolean;
  onlinePayments: boolean;
  lastPayeeId: string | null;
  /** True while the accounts are examples: no real money moves. */
  example: boolean;
};

export type SendTarget = { payeeId: string } | { accountId: string };
export type SendInput = { fromId: string; to: SendTarget; amount: number; note?: string; now: number; id: string };
export type SendProblem = "no-amount" | "too-much" | "same-account" | "unknown" | "over-limit" | "no-account";

/** The most one real transfer may move, in cents. Lovable Cloud enforces the same cap. */
export const TRANSFER_LIMIT = 1_000_000;

const DAY = 86_400_000;

/**
 * Reads an amount the way people type it: "$1,250.50", "20", "20,5", " 12.5 usd".
 * Returns cents, or null when it is not an amount or has more than two decimals.
 */
export function parseAmount(text: string): number | null {
  let s = text.trim().replace(/[^\d.,]/g, "");
  if (!s || !/\d/.test(s)) return null;
  // A lone comma followed by one or two digits is a decimal comma; any other comma groups thousands.
  if (!s.includes(".") && /^\d+,\d{1,2}$/.test(s)) s = s.replace(",", ".");
  s = s.replace(/,/g, "");
  if (!/^\d*\.?\d{0,2}$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole || "0") * 100 + Number(frac.padEnd(2, "0") || "0");
}

/** The parts of an amount as they are set: sign, grouped dollars, two-digit cents. */
export function splitMoney(cents: number): { negative: boolean; whole: string; frac: string } {
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return { negative: cents < 0, whole, frac: (abs % 100).toString().padStart(2, "0") };
}

export function formatMoney(cents: number): string {
  const { negative, whole, frac } = splitMoney(cents);
  return `${negative ? "-" : ""}$${whole}.${frac}`;
}

/** Why a payment cannot be sent, or null when it can. A payment never takes an account below zero. */
export function checkSend(bank: Bank, input: Pick<SendInput, "fromId" | "to" | "amount">): SendProblem | null {
  const from = bank.accounts.find((a) => a.id === input.fromId);
  if (!from) return "unknown";
  if (!(input.amount > 0)) return "no-amount";
  if ("accountId" in input.to) {
    if (input.to.accountId === input.fromId) return "same-account";
    if (!bank.accounts.some((a) => a.id === ("accountId" in input.to ? input.to.accountId : ""))) return "unknown";
  } else {
    const payeeId = input.to.payeeId;
    const payee = bank.payees.find((p) => p.id === payeeId);
    if (!payee) return "unknown";
    // Real money goes to a Paylo account number; a saved name alone is not enough.
    if (!bank.example && !payee.accountNumber) return "no-account";
  }
  if (!bank.example && input.amount > TRANSFER_LIMIT) return "over-limit";
  if (input.amount > from.balance) return "too-much";
  return null;
}

/** Posts a payment: the sender's entry, and for a move between the person's own accounts the matching one. */
export function send(bank: Bank, input: SendInput): Bank {
  if (checkSend(bank, input)) return bank;
  const from = bank.accounts.find((a) => a.id === input.fromId)!;
  const entries: Entry[] = [];
  let accounts = bank.accounts.map((a) => (a.id === from.id ? { ...a, balance: a.balance - input.amount } : a));
  let lastPayeeId = bank.lastPayeeId;
  if ("accountId" in input.to) {
    const toId = input.to.accountId;
    const to = bank.accounts.find((a) => a.id === toId)!;
    accounts = accounts.map((a) => (a.id === toId ? { ...a, balance: a.balance + input.amount } : a));
    entries.push({ id: `${input.id}-in`, accountId: toId, title: `From ${from.name}`, symbol: "arrow.up.arrow.down", amount: input.amount, at: input.now, note: input.note });
    entries.push({ id: input.id, accountId: from.id, title: `To ${to.name}`, symbol: "arrow.up.arrow.down", amount: -input.amount, at: input.now, note: input.note });
  } else {
    const payeeId = input.to.payeeId;
    const payee = bank.payees.find((p) => p.id === payeeId)!;
    lastPayeeId = payee.id;
    entries.push({ id: input.id, accountId: from.id, title: payee.name, symbol: "person", amount: -input.amount, at: input.now, note: input.note });
  }
  return { ...bank, accounts, entries: [...entries, ...bank.entries], lastPayeeId };
}

/** Bills falling due within `days` from now, soonest first. */
export function billsDue(bills: Bill[], now: number, days = 14): Bill[] {
  return bills.filter((b) => b.dueAt >= startOfDay(now) && b.dueAt <= now + days * DAY).sort((a, b) => a.dueAt - b.dueAt);
}

/** What is left of a balance once the bills due within `days` are paid. */
export function leftAfterBills(balance: number, bills: Bill[], now: number, days = 14): number {
  return balance - billsDue(bills, now, days).reduce((sum, b) => sum + b.amount, 0);
}

/** Money that left an account since the first of this month. */
export function spentThisMonth(entries: Entry[], accountId: string, now: number): number {
  const d = new Date(now);
  const first = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  return entries
    .filter((e) => e.accountId === accountId && e.amount < 0 && e.at >= first && e.symbol !== "arrow.up.arrow.down")
    .reduce((sum, e) => sum - e.amount, 0);
}

export function startOfDay(at: number): number {
  const d = new Date(at);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function shortDate(at: number): string {
  const d = new Date(at);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function dayLabel(at: number, now: number): string {
  const days = Math.round((startOfDay(now) - startOfDay(at)) / DAY);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${WEEKDAYS[new Date(at).getDay()]}, ${shortDate(at)}`;
}

export function clock(at: number): string {
  const d = new Date(at);
  const h = d.getHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${d.getMinutes().toString().padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

export function dueLabel(dueAt: number, now: number): string {
  const days = Math.round((startOfDay(dueAt) - startOfDay(now)) / DAY);
  if (days <= 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due ${shortDate(dueAt)}`;
}

export type DaySection = { title: string; data: Entry[] };

/** Entries newest first, in sections by day. */
export function byDay(entries: Entry[], now: number): DaySection[] {
  const sections: DaySection[] = [];
  for (const e of [...entries].sort((a, b) => b.at - a.at)) {
    const title = dayLabel(e.at, now);
    const last = sections[sections.length - 1];
    if (last?.title === title) last.data.push(e);
    else sections.push({ title, data: [e] });
  }
  return sections;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** Long numbers in the groups people say them in. */
export function groupDigits(digits: string, size = 4): string {
  return digits.replace(new RegExp(`(.{${size}})(?=.)`, "g"), "$1 ");
}

/** A reference a person can read out, stable for one entry. */
export function reference(id: string): string {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return `PL ${groupDigits((h % 100_000_000).toString().padStart(8, "0"))}`;
}

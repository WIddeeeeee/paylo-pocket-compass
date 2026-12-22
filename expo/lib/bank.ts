import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { useSyncExternalStore } from "react";

import { ApiError, getBank, type GetBankOutput, listPeople, setCard, transferMoney } from "./api.gen";
import { type Bank, checkSend, type Payee, type SendProblem, type SendTarget, send } from "./ledger";
import { sampleBank } from "./sample";

// Signed out, the app shows example accounts kept on this phone. Signed in, the accounts are the customer's own,
// read from Lovable Cloud and never stored on the phone.
const KEY = "paylo.bank.v1";

/** `example`: signed out. `loading` and `failed`: signed in, the customer's accounts not on screen yet. */
export type BankStatus = "example" | "loading" | "live" | "failed";

let example: Bank = sampleBank(Date.now());
let live: Bank | null = null;
let status: BankStatus = "example";
let bank: Bank = example;
// Each sign-in or sign-out starts a new generation; an answer from an older one is dropped.
let generation = 0;
const listeners = new Set<() => void>();

function publish() {
  bank = status === "live" && live ? live : example;
  for (const notify of listeners) notify();
}

function setExample(next: Bank, persist = true) {
  example = next;
  publish();
  if (persist) AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
}

function setLive(next: Bank) {
  live = next;
  publish();
}

/** Changes whichever accounts are on screen. */
function set(next: Bank) {
  if (status === "live") setLive(next);
  else setExample(next);
}

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw) return;
    const saved = JSON.parse(raw) as Bank;
    if (Array.isArray(saved.accounts) && Array.isArray(saved.entries)) setExample({ ...saved, example: true }, false);
  })
  .catch(() => {});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
const read = () => bank;
const readStatus = () => status;

export function useBank(): Bank {
  return useSyncExternalStore(subscribe, read, read);
}

export function useBankStatus(): BankStatus {
  return useSyncExternalStore(subscribe, readStatus, readStatus);
}

function toBank(data: GetBankOutput, payees: Payee[], lastPayeeId: string | null): Bank {
  return {
    accounts: data.accounts.map((a) => ({ id: a.id, name: a.name, kind: a.kind === "savings" ? "savings" : "everyday", number: a.number, balance: a.balance })),
    entries: data.entries.map((e) => ({
      id: e.id,
      accountId: e.accountId,
      title: e.title,
      symbol: e.symbol,
      amount: e.amount,
      at: Date.parse(e.at),
      note: e.note ?? undefined,
    })),
    bills: [],
    payees,
    cardFrozen: data.card.frozen,
    onlinePayments: data.card.onlinePayments,
    lastPayeeId,
    example: false,
  };
}

async function load(gen: number): Promise<boolean> {
  try {
    const [data, { people }] = await Promise.all([getBank(), listPeople()]);
    if (gen !== generation) return false;
    if (data.accounts.length === 0) throw new Error("No accounts");
    live = toBank(data, people, live?.lastPayeeId ?? null);
    status = "live";
    publish();
    return true;
  } catch {
    if (gen !== generation) return false;
    // Accounts already on screen stay; a first load that fails says so.
    if (status !== "live") {
      status = "failed";
      publish();
    }
    return false;
  }
}

/** A customer signed in: their own accounts replace the examples. Also the Retry after a failed load. */
export function startLive() {
  generation += 1;
  live = null;
  status = "loading";
  publish();
  void load(generation);
}

/** Reads the customer's accounts again, for example when the app comes back to the front. */
export function refreshLive(): Promise<boolean> {
  if (status !== "live") return Promise.resolve(false);
  return load(generation);
}

/** The customer signed out: their accounts leave the phone and the examples come back. */
export function stopLive() {
  generation += 1;
  live = null;
  status = "example";
  publish();
}

const PROBLEMS: readonly SendProblem[] = ["no-amount", "too-much", "same-account", "unknown", "over-limit", "no-account"];
// One key per payment the person is trying to make: a retry after a dropped connection reuses it, so money moves once.
let pending: { signature: string; key: string } | null = null;

/** Sends a payment. Returns the new entry's id, why it could not be sent, or `failed` when the bank could not be reached. */
export async function sendMoney(input: { fromId: string; to: SendTarget; amount: number; note?: string }): Promise<{ id: string } | { problem: SendProblem } | { failed: true }> {
  const problem = checkSend(bank, input);
  if (problem) return { problem };
  if (status !== "live") {
    const now = Date.now();
    const id = `e${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    setExample(send(example, { ...input, now, id }));
    return { id };
  }
  const signature = JSON.stringify(input);
  if (pending?.signature !== signature) pending = { signature, key: Crypto.randomUUID() };
  const gen = generation;
  try {
    const { entryId } = await transferMoney({
      fromId: input.fromId,
      ...("accountId" in input.to ? { toAccountId: input.to.accountId } : { toPersonId: input.to.payeeId }),
      amount: input.amount,
      ...(input.note ? { note: input.note } : {}),
      key: pending.key,
    });
    pending = null;
    if (live && "payeeId" in input.to) live = { ...live, lastPayeeId: input.to.payeeId };
    // The receipt reads the entry from the bank, so the new balance and entry are fetched before it opens.
    await load(gen);
    return { id: entryId };
  } catch (error) {
    if (error instanceof ApiError && error.status === 422) {
      pending = null;
      const reason = (error.body as { error?: string } | null)?.error as SendProblem | undefined;
      void load(gen);
      return { problem: reason && PROBLEMS.includes(reason) ? reason : "unknown" };
    }
    return { failed: true };
  }
}

function changeCard(change: { cardFrozen?: boolean; onlinePayments?: boolean }) {
  const before = bank;
  set({ ...bank, ...change });
  if (status !== "live") return;
  const gen = generation;
  setCard({ frozen: change.cardFrozen, onlinePayments: change.onlinePayments }).catch(() => {
    // The switch goes back to what the bank still has.
    if (gen === generation && live) setLive({ ...live, cardFrozen: before.cardFrozen, onlinePayments: before.onlinePayments });
  });
}

export function setCardFrozen(cardFrozen: boolean) {
  changeCard({ cardFrozen });
}

export function setOnlinePayments(onlinePayments: boolean) {
  changeCard({ onlinePayments });
}

/** Puts the example accounts back to how they started; returns what was there, for Undo. */
export function startOver(): Bank {
  const before = example;
  setExample(sampleBank(Date.now()));
  return before;
}

export function restore(previous: Bank) {
  setExample(previous);
}

/** A person the signed-in customer just saved. */
export function addPayee(payee: Payee) {
  set({ ...bank, payees: [...bank.payees.filter((p) => p.id !== payee.id), payee] });
}

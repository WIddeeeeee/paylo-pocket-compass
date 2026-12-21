import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { type Bank, checkSend, type Payee, type SendProblem, type SendTarget, send } from "./ledger";
import { sampleBank } from "./sample";

// The example accounts live on this phone until Paylo's banking systems are connected.
const KEY = "paylo.bank.v1";

let bank: Bank = sampleBank(Date.now());
const listeners = new Set<() => void>();

function set(next: Bank, persist = true) {
  bank = next;
  for (const notify of listeners) notify();
  if (persist) AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
}

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw) return;
    const saved = JSON.parse(raw) as Bank;
    if (Array.isArray(saved.accounts) && Array.isArray(saved.entries)) set(saved, false);
  })
  .catch(() => {});

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
const read = () => bank;

export function useBank(): Bank {
  return useSyncExternalStore(subscribe, read, read);
}

/** Sends a payment. Returns the new entry's id, or why it could not be sent. */
export function sendMoney(input: { fromId: string; to: SendTarget; amount: number; note?: string }): { id: string } | { problem: SendProblem } {
  const problem = checkSend(bank, input);
  if (problem) return { problem };
  const now = Date.now();
  const id = `e${now.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  set(send(bank, { ...input, now, id }));
  return { id };
}

export function setCardFrozen(cardFrozen: boolean) {
  set({ ...bank, cardFrozen });
}

export function setOnlinePayments(onlinePayments: boolean) {
  set({ ...bank, onlinePayments });
}

/** Puts the example accounts back to how they started; returns what was there, for Undo. */
export function startOver(): Bank {
  const before = bank;
  set(sampleBank(Date.now()));
  return before;
}

export function restore(previous: Bank) {
  set(previous);
}

/** The people to pay: the signed-in customer's saved people from Lovable Cloud, or the example people when signed out. */
export function setPayees(payees: Payee[] | null) {
  set({ ...bank, payees: payees ?? sampleBank(Date.now()).payees });
}

export function addPayee(payee: Payee) {
  set({ ...bank, payees: [...bank.payees.filter((p) => p.id !== payee.id), payee] });
}

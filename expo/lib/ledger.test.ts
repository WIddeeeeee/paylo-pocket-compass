import { describe, expect, test } from "bun:test";

import { checkSend, formatMoney, leftAfterBills, parseAmount, send } from "./ledger";
import { sampleBank } from "./sample";

const NOW = new Date(2026, 11, 21, 9, 0).getTime();

describe("amounts as people type them", () => {
  test("reads dollars, cents, symbols and grouping", () => {
    expect(parseAmount("20")).toBe(2000);
    expect(parseAmount("$1,250.50")).toBe(125050);
    expect(parseAmount(" 12.5 ")).toBe(1250);
    expect(parseAmount("20,5")).toBe(2050);
    expect(parseAmount(".99")).toBe(99);
  });
  test("refuses what is not an amount", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("1.999")).toBeNull();
  });
  test("sets money with grouping and two decimals", () => {
    expect(formatMoney(384752)).toBe("$3,847.52");
    expect(formatMoney(-575)).toBe("-$5.75");
  });
});

describe("sending money", () => {
  test("a payment never takes an account below zero", () => {
    const bank = sampleBank(NOW);
    expect(checkSend(bank, { fromId: "everyday", to: { payeeId: "p1" }, amount: 384_753 })).toBe("too-much");
    expect(checkSend(bank, { fromId: "everyday", to: { payeeId: "p1" }, amount: 384_752 })).toBeNull();
  });
  test("an empty amount is not sent", () => {
    expect(checkSend(sampleBank(NOW), { fromId: "everyday", to: { payeeId: "p1" }, amount: 0 })).toBe("no-amount");
  });
  test("sending to a person takes the amount from the account and records it", () => {
    const after = send(sampleBank(NOW), { fromId: "everyday", to: { payeeId: "p2" }, amount: 4000, now: NOW, id: "x" });
    expect(after.accounts.find((a) => a.id === "everyday")?.balance).toBe(380_752);
    expect(after.entries[0]).toMatchObject({ id: "x", title: "Daniel Reyes", amount: -4000 });
    expect(after.lastPayeeId).toBe("p2");
  });
  test("moving between own accounts keeps the total the same", () => {
    const before = sampleBank(NOW);
    const after = send(before, { fromId: "everyday", to: { accountId: "savings" }, amount: 10_000, now: NOW, id: "x" });
    const total = (b: typeof before) => b.accounts.reduce((s, a) => s + a.balance, 0);
    expect(total(after)).toBe(total(before));
    expect(after.accounts.find((a) => a.id === "savings")?.balance).toBe(1_250_000);
  });
  test("a refused payment changes nothing", () => {
    const bank = sampleBank(NOW);
    expect(send(bank, { fromId: "everyday", to: { payeeId: "p1" }, amount: 999_999_99, now: NOW, id: "x" })).toBe(bank);
  });
});

test("left after bills takes off only the bills due in the next two weeks", () => {
  const bank = sampleBank(NOW);
  expect(leftAfterBills(384_752, bank.bills, NOW)).toBe(384_752 - 6_500 - 9_200 - 145_000);
  expect(leftAfterBills(384_752, bank.bills, NOW, 5)).toBe(384_752 - 6_500);
});

describe("sending real money", () => {
  const real = (): ReturnType<typeof sampleBank> => {
    const bank = sampleBank(NOW);
    return {
      ...bank,
      example: false,
      accounts: bank.accounts.map((a) => ({ ...a, balance: 5_000_000 })),
      payees: [
        { id: "p1", name: "Maya Okafor", handle: "@maya", accountNumber: "004418207731" },
        { id: "p2", name: "Daniel Reyes", handle: "@danielr", accountNumber: null },
      ],
    };
  };
  test("a person without a Paylo account number cannot be paid", () => {
    expect(checkSend(real(), { fromId: "everyday", to: { payeeId: "p2" }, amount: 100 })).toBe("no-account");
    expect(checkSend(real(), { fromId: "everyday", to: { payeeId: "p1" }, amount: 100 })).toBeNull();
  });
  test("one transfer moves at most $10,000", () => {
    expect(checkSend(real(), { fromId: "everyday", to: { payeeId: "p1" }, amount: 1_000_000 })).toBeNull();
    expect(checkSend(real(), { fromId: "everyday", to: { payeeId: "p1" }, amount: 1_000_001 })).toBe("over-limit");
  });
  test("example accounts keep their own rules", () => {
    expect(checkSend(sampleBank(NOW), { fromId: "everyday", to: { payeeId: "p2" }, amount: 100 })).toBeNull();
  });
});

import { type Bank, type Entry, startOfDay } from "./ledger";

const DAY = 86_400_000;

/** Example accounts with a few weeks behind them, dated back from `now`. */
export function sampleBank(now: number): Bank {
  const today = startOfDay(now);
  let n = 0;
  const entry = (accountId: string, daysAgo: number, hour: number, minute: number, title: string, symbol: string, dollars: number, extra: Partial<Entry> = {}): Entry => ({
    id: `s${n++}`,
    accountId,
    title,
    symbol,
    amount: Math.round(dollars * 100),
    // Today's entries are never in the future.
    at: Math.min(today - daysAgo * DAY + hour * 3_600_000 + minute * 60_000, now - (n + 1) * 240_000),
    ...extra,
  });
  const e = (d: number, h: number, m: number, title: string, symbol: string, dollars: number, extra?: Partial<Entry>) =>
    entry("everyday", d, h, m, title, symbol, dollars, extra);

  return {
    accounts: [
      { id: "everyday", name: "Everyday", kind: "everyday", number: "004418207731", routing: "021000322", balance: 384_752 },
      { id: "savings", name: "Savings", kind: "savings", number: "004418209046", routing: "021000322", balance: 1_240_000 },
    ],
    entries: [
      e(0, 8, 40, "Lyft", "car", -14.2, { pending: true }),
      e(0, 8, 12, "Blue Bottle Coffee", "cup.and.saucer", -5.75),
      e(1, 18, 22, "Trader Joe's", "cart", -64.31),
      e(1, 12, 5, "Maya Okafor", "person", 40, { note: "Dinner on Friday" }),
      e(2, 9, 0, "Northwind Design payroll", "briefcase", 2140),
      e(2, 7, 30, "Netflix", "tv", -15.49),
      e(3, 17, 48, "Shell", "car", -41.8),
      e(5, 14, 16, "Target", "bag", -88.12),
      e(5, 12, 41, "Chipotle", "fork.knife", -13.45),
      e(6, 9, 15, "To Savings", "arrow.up.arrow.down", -200),
      e(7, 6, 0, "Con Edison", "bolt", -96.4),
      e(9, 20, 3, "Amazon", "bag", -32.99),
      e(10, 19, 27, "Daniel Reyes", "person", -25, { note: "Concert ticket" }),
      e(12, 11, 52, "Whole Foods", "cart", -71.26),
      e(13, 7, 30, "Spotify", "music.note", -11.99),
      e(14, 6, 45, "Riverside Gym", "dumbbell", -45),
      e(16, 9, 0, "Northwind Design payroll", "briefcase", 2140),
      e(17, 23, 10, "Uber", "car", -22.3),
      e(20, 6, 0, "Rent, 48 Alder St", "house", -1450),
      e(21, 6, 0, "Verizon", "phone", -65),
      e(24, 16, 34, "CVS Pharmacy", "pills", -18.77),
      e(27, 10, 8, "Delta Air Lines", "airplane", -312.4),
      e(30, 9, 0, "Northwind Design payroll", "briefcase", 2140),
      entry("savings", 6, 9, 15, "From Everyday", "arrow.up.arrow.down", 200),
      entry("savings", 20, 3, 0, "Interest", "building.columns", 4.12),
      entry("savings", 36, 9, 15, "From Everyday", "arrow.up.arrow.down", 200),
    ],
    bills: [
      { id: "b1", title: "Verizon", symbol: "phone", amount: 6_500, dueAt: today + 3 * DAY },
      { id: "b2", title: "Con Edison", symbol: "bolt", amount: 9_200, dueAt: today + 8 * DAY },
      { id: "b3", title: "Rent, 48 Alder St", symbol: "house", amount: 145_000, dueAt: today + 11 * DAY },
    ],
    payees: [
      { id: "p1", name: "Maya Okafor", handle: "@maya" },
      { id: "p2", name: "Daniel Reyes", handle: "@danielr" },
      { id: "p3", name: "Priya Raman", handle: "@priya" },
      { id: "p4", name: "Tom Becker", handle: "@tombecker" },
      { id: "p5", name: "Sofia Lindqvist", handle: "@sofial" },
    ],
    cardFrozen: false,
    onlinePayments: true,
    lastPayeeId: "p1",
    example: true,
  };
}

export const customer = { name: "Alex Jordan" };

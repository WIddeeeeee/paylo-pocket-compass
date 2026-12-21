import type { TabAction } from "@/components/tab-action-shared";

// The one list of tabs: the phones' native bar and Quick view's bar both map over it.
export const tabs = [
  { name: "index", title: "Money", sf: { default: "dollarsign.circle", selected: "dollarsign.circle.fill" }, md: "account_balance_wallet", web: "account_balance_wallet" },
  { name: "activity", title: "Activity", sf: { default: "list.bullet.rectangle", selected: "list.bullet.rectangle.fill" }, md: "receipt_long", web: "receipt_long" },
  { name: "card", title: "Card", sf: { default: "creditcard", selected: "creditcard.fill" }, md: "credit_card", web: "credit_card" },
] as const;

export const tabAction: TabAction = { title: "Send money", sf: "paperplane.fill", md: "send", web: "send", href: "/send" };

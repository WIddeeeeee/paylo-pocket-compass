# Paylo

- The phone app lives in `expo/` (Expo Router, NativeWind). Why: one codebase for iPhone and Android.
- Money (balances, payments, cards) comes only from Paylo's own banking systems, reached over HTTPS from server code, never stored in Lovable Cloud. Why: the bank is the source of truth for money.
- Everything that is not money (profile, saved people, settings, sign-in) lives in Lovable Cloud. Why: the user's stated split.
- All money rules are pure functions in `expo/lib/ledger.ts`, in cents, with tests beside them (`bun test` from `expo/`). Why: screens never do money arithmetic themselves.
- Until the banking systems are connected, `expo/lib/bank.ts` serves example accounts from `expo/lib/sample.ts` and every screen that shows them says they are examples. Why: example money is never presented as real.

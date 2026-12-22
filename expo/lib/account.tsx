import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { refreshLive, startLive, stopLive } from "./bank";
import { useLovableSession } from "./lovable-auth-phone";
import { customer } from "./sample";

/** The name shown for the customer: their own once signed in, the example customer's until then. */
export function useCustomerName(): string {
  const session = useLovableSession();
  if (session.status !== "signedIn") return customer.name;
  return session.user.name ?? session.user.email ?? "Your account";
}

/**
 * Keeps the money on screen in step with who is signed in: a signed-in customer's own accounts and saved people come
 * from Lovable Cloud and are read again whenever the app returns to the front; signing out brings the examples back.
 */
export function BankSync() {
  const session = useLovableSession();
  const userId = session.status === "signedIn" ? session.user.id : null;
  const last = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (session.status === "loading" || last.current === userId) return;
    const wasSignedIn = typeof last.current === "string";
    last.current = userId;
    if (userId) startLive();
    else if (wasSignedIn) stopLive();
  }, [session.status, userId]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refreshLive();
    });
    return () => subscription.remove();
  }, []);

  return null;
}

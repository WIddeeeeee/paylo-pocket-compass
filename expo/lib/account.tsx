import { useEffect, useRef } from "react";

import { listPeople } from "./api.gen";
import { setPayees } from "./bank";
import { useLovableSession } from "./lovable-auth-phone";
import { customer } from "./sample";

/** The name shown for the customer: their own once signed in, the example customer's until then. */
export function useCustomerName(): string {
  const session = useLovableSession();
  if (session.status !== "signedIn") return customer.name;
  return session.user.name ?? session.user.email ?? "Your account";
}

/**
 * Keeps the people to pay in step with the account: a signed-in customer's saved people come from Lovable Cloud,
 * and signing out brings the example people back. Money never comes from here.
 */
export function PeopleSync() {
  const session = useLovableSession();
  const userId = session.status === "signedIn" ? session.user.id : null;
  const last = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (session.status === "loading" || last.current === userId) return;
    const wasSignedIn = typeof last.current === "string";
    last.current = userId;
    if (!userId) {
      if (wasSignedIn) setPayees(null);
      return;
    }
    let cancelled = false;
    listPeople()
      .then(({ people }) => {
        if (!cancelled) setPayees(people);
      })
      // The people already on screen stay; the You screen offers to try again by signing in again.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session.status, userId]);

  return null;
}

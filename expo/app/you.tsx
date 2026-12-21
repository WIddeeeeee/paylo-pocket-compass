import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { SymbolView } from "expo-symbols";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paylo/Avatar";
import { Money } from "@/components/paylo/Money";
import { LedgerRow, RowLine, SectionTitle } from "@/components/paylo/Rows";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { restore, startOver, useBank } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { useCustomerName } from "@/lib/account";
import { LovableAuthError, signIn, signOut, useLovableSession } from "@/lib/lovable-auth-phone";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

const ISSUER = (process.env.EXPO_PUBLIC_LOVABLE_AUTH_ISSUER ?? "").replace(/\/+$/, "");

function messageFor(error: unknown): string {
  if (!(error instanceof LovableAuthError)) return "Something went wrong. Try again.";
  switch (error.code) {
    case "web_preview":
      return "Your browser blocked the sign-in window. Allow pop-ups, then try again.";
    case "native_module_missing":
      return "This version of Paylo is older than sign-in. Install the latest version, then try again.";
    case "not_configured":
      return "Sign-in is not set up in this version of Paylo.";
    case "network":
      return "Could not reach sign-in. Check your connection, then try again.";
    default:
      return "Sign-in did not complete. Try again.";
  }
}

export default function YouScreen() {
  const bank = useBank();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const session = useLovableSession();
  const name = useCustomerName();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [accountURL, setAccountURL] = useState<string | null>(null);
  const signedIn = session.status === "signedIn";

  useEffect(() => {
    if (!ISSUER) return;
    fetch(`${ISSUER}/.well-known/openid-configuration`)
      .then((response) => response.json())
      .then((discovery) => setAccountURL(typeof discovery.account_endpoint === "string" ? discovery.account_endpoint : null))
      .catch(() => setAccountURL(null));
  }, []);

  const run = (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    // Started inside the tap, before anything is awaited, so the sign-in window is allowed to open.
    action()
      .catch(setError)
      .finally(() => setBusy(false));
  };
  const shownError = error ?? session.error;

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}>
      <View className="flex-row items-center gap-inset px-margin pt-inset">
        <Avatar name={name} size={64} />
        <View className="flex-1">
          <Text className="text-[22px] font-semibold leading-[28px] text-foreground">{name}</Text>
          <Text className="text-[15px] leading-[20px] text-muted-foreground">
            {signedIn ? (session.user.email ?? "Signed in") : "Example customer"}
          </Text>
        </View>
      </View>

      <View className="gap-item px-margin pt-group">
        {session.status === "loading" ? (
          <View className="min-h-[44px] rounded-control bg-muted" />
        ) : signedIn ? (
          <>
            {accountURL ? (
              <Button variant="tinted" disabled={busy} onPress={() => void WebBrowser.openBrowserAsync(accountURL)}>
                Manage account
              </Button>
            ) : null}
            <Button variant="ghost" disabled={busy} onPress={() => run(signOut)}>
              Sign out
            </Button>
          </>
        ) : (
          <>
            <Text className="text-[15px] leading-[20px] text-muted-foreground">Sign in with Google to keep the people you pay with your Paylo account.</Text>
            <Button disabled={busy} onPress={() => run(signIn)}>
              {busy ? "Signing in" : "Sign in"}
            </Button>
          </>
        )}
        {shownError ? (
          <Text accessibilityLiveRegion="polite" className="text-[15px] leading-[20px] text-destructive">
            {messageFor(shownError)}
          </Text>
        ) : null}
      </View>

      <SectionTitle>Accounts</SectionTitle>
      {bank.accounts.map((a, i) => (
        <View key={a.id}>
          {i > 0 ? <RowLine /> : null}
          <LedgerRow
            symbol="building.columns"
            title={a.name}
            detail={`Ending ${a.number.slice(-4)}`}
            trailing={
              <View className="flex-row items-center gap-stack">
                <Money cents={a.balance} />
                <SymbolView {...symbolProps("chevron.right")} size={14} tintColor={c.mutedForeground} />
              </View>
            }
            onPress={() => router.push(`/account/${a.id}`)}
          />
        </View>
      ))}

      {bank.example ? (
        <View className="px-margin pt-group">
          <Text accessibilityRole="header" className="pb-stack text-[15px] font-semibold leading-[20px] text-foreground">
            Example accounts
          </Text>
          <Text className="pb-inset text-[15px] leading-[20px] text-muted-foreground">
            These accounts and payments are examples. No real money moves.
          </Text>
          <Button
            variant="tinted"
            onPress={() => {
              const before = startOver();
              toast.show({ message: "Example accounts started over", action: { label: "Undo", onPress: () => restore(before) } });
            }}
          >
            Start the examples over
          </Button>
        </View>
      ) : null}
    </ScrollView>
  );
}

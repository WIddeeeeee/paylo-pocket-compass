import { usePathname } from "expo-router";
import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { startLive, useBankStatus } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { signOut, useLovableSession } from "@/lib/lovable-auth-phone";
import { space } from "@/lib/theme";

/**
 * A signed-in customer sees only their own money: until their accounts have arrived this holds the shape of the
 * Money screen, and the example accounts never show in their place.
 */
export function BankGate({ children }: { children: ReactNode }) {
  const session = useLovableSession();
  const status = useBankStatus();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const [leaving, setLeaving] = useState(false);

  // The screens that finish a sign-in must run while the session is still being read.
  if (pathname.includes("callback")) return <>{children}</>;
  if (session.status === "signedOut" || (session.status === "signedIn" && status === "live")) return <>{children}</>;

  if (session.status === "signedIn" && status === "failed") {
    return (
      <View className="flex-1 justify-center bg-background px-margin" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View style={readable} className="gap-item">
          <Text accessibilityRole="header" className="text-[22px] font-semibold leading-[28px] text-foreground">
            Your accounts couldn't be loaded
          </Text>
          <Text className="pb-stack text-[17px] leading-[22px] text-muted-foreground">Check your connection, then try again. Your money is not affected.</Text>
          <Button onPress={startLive}>Try again</Button>
          <Button
            variant="ghost"
            disabled={leaving}
            onPress={() => {
              setLeaving(true);
              signOut()
                .catch(() => {})
                .finally(() => setLeaving(false));
            }}
          >
            Sign out
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View accessibilityLabel="Loading your accounts" className="flex-1 bg-background" style={{ paddingTop: insets.top + space.stack }}>
      <View style={readable} className="px-margin">
        <View className="h-[20px] w-[96px] rounded-control bg-muted" />
        <View className="mt-item h-[64px] w-[220px] rounded-control bg-muted" />
        <View className="mt-item h-[20px] w-[180px] rounded-control bg-muted" />
        <View className="mt-pause gap-item">
          {[0, 1, 2, 3, 4].map((i) => (
            <View key={i} className="h-[52px] rounded-control bg-muted" />
          ))}
        </View>
      </View>
    </View>
  );
}

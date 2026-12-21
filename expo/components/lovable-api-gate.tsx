// lovable-skill: expo-backend-api@11. A newer skill release replaces this file; extend behavior in app code.
import { useEffect, useState, type ReactNode } from "react";
import { AppState, Pressable, StyleSheet, Text, View, useColorScheme } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  checkApiVersion,
  isUpdateAvailable,
  isUpdateRequired,
  onUpdateAvailableChange,
  onUpdateRequiredChange,
} from "../lib/lovable-api";

export function LovableApiGate({ children }: { children: ReactNode }) {
  const [updateRequired, setUpdateRequired] = useState(isUpdateRequired);
  const [updateAvailable, setUpdateAvailable] = useState(isUpdateAvailable);
  // Dismissed for this app session only; the notice returns at the next launch.
  const [dismissed, setDismissed] = useState(false);
  const dark = useColorScheme() === "dark";
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const unsubscribeRequired = onUpdateRequiredChange(setUpdateRequired);
    const unsubscribeAvailable = onUpdateAvailableChange(setUpdateAvailable);
    setUpdateRequired(isUpdateRequired());
    setUpdateAvailable(isUpdateAvailable());
    void checkApiVersion();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void checkApiVersion();
    });
    return () => {
      unsubscribeRequired();
      unsubscribeAvailable();
      subscription.remove();
    };
  }, []);

  if (!updateRequired) {
    return (
      <View style={styles.app}>
        {updateAvailable && !dismissed ? (
          <View
            accessibilityLiveRegion="polite"
            style={[styles.notice, dark && styles.noticeDark, { paddingTop: insets.top + 12 }]}
          >
            <Text style={[styles.noticeText, dark && styles.noticeTextDark]}>
              A newer version of this app is available in the app store.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss update notice"
              hitSlop={8}
              onPress={() => setDismissed(true)}
              style={styles.noticeButton}
            >
              <Text style={[styles.noticeButtonText, dark && styles.noticeButtonTextDark]}>Dismiss</Text>
            </Pressable>
          </View>
        ) : null}
        {children}
      </View>
    );
  }

  return (
    <View style={[styles.screen, dark && styles.screenDark]}>
      <Text accessibilityRole="header" style={[styles.title, dark && styles.titleDark]}>
        Update required
      </Text>
      <Text style={[styles.body, dark && styles.bodyDark]}>
        This version of the app is no longer supported. Install the latest version from the app store to continue.
      </Text>
    </View>
  );
}

// Plain StyleSheet: the installed file must render the same in an app without NativeWind.
const styles = StyleSheet.create({
  app: { flex: 1 },
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    backgroundColor: "#f6f8f6",
  },
  screenDark: { backgroundColor: "#0a120e" },
  title: { textAlign: "center", fontSize: 24, fontWeight: "600", color: "#0e1a14" },
  titleDark: { color: "#eef3ef" },
  body: { marginTop: 12, textAlign: "center", fontSize: 16, color: "#56615b" },
  bodyDark: { color: "#9ba9a1" },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "#e6eae7",
  },
  noticeDark: { backgroundColor: "#1c2822" },
  noticeText: { flex: 1, fontSize: 14, color: "#0e1a14" },
  noticeTextDark: { color: "#eef3ef" },
  noticeButton: { minHeight: 44, minWidth: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  noticeButtonText: { fontSize: 14, fontWeight: "600", color: "#0f5c3f" },
  noticeButtonTextDark: { color: "#5fcb9a" },
});

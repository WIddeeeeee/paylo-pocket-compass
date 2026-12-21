import type { NativeStackNavigationOptions } from "expo-router/native-stack";
import { Platform } from "react-native";

import { useThemeColors } from "./theme";

/** Header for a screen with a title bar, on the screen's own ground. `large` gives a tab's root its large title. */
export function useHeaderOptions(large = false): NativeStackNavigationOptions {
  const c = useThemeColors();
  return {
    headerShown: true,
    headerLargeTitleEnabled: large,
    headerShadowVisible: false,
    headerBackButtonDisplayMode: "minimal",
    headerStyle: Platform.OS === "web" ? { backgroundColor: c.background } : undefined,
    contentStyle: { backgroundColor: c.background },
  };
}

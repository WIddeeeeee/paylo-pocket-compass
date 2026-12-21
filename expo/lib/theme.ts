import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Hex mirror of the RGB channels in global.css — change a token in both places.
// Paylo's idea: money, engraved. Every figure exact, every surface a note. Motion verb: settle.
// `note*` is the engraved band (the Money top, the card, a receipt): deep banknote green in both appearances.
export const palette = {
  light: {
    background: "#f6f8f6",
    foreground: "#0e1a14",
    card: "#ffffff",
    cardForeground: "#0e1a14",
    primary: "#0f5c3f",
    primaryForeground: "#ffffff",
    secondary: "#e6eae7",
    secondaryForeground: "#0e1a14",
    muted: "#e6eae7",
    mutedForeground: "#56615b",
    destructive: "#c4281c",
    destructiveForeground: "#ffffff",
    border: "#dde2de",
    input: "#e6eae7",
    note: "#0b3d2b",
    noteLit: "#15563f",
    noteInk: "#f1f8f3",
    noteMuted: "#a9cdb9",
    noteLine: "#3f8f6c",
  },
  dark: {
    background: "#0a120e",
    foreground: "#eef3ef",
    card: "#131d18",
    cardForeground: "#eef3ef",
    primary: "#5fcb9a",
    primaryForeground: "#06281a",
    secondary: "#1c2822",
    secondaryForeground: "#eef3ef",
    muted: "#1c2822",
    mutedForeground: "#9ba9a1",
    destructive: "#ff6a5c",
    destructiveForeground: "#2a0500",
    border: "#26332c",
    input: "#1c2822",
    note: "#103a29",
    noteLit: "#185a43",
    noteInk: "#f1f8f3",
    noteMuted: "#a9cdb9",
    noteLine: "#3f8f6c",
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = { [K in keyof (typeof palette)["light"]]: string };

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};

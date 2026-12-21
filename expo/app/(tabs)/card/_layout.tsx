import { Stack } from "expo-router";

import { platformStackOptions } from "@/components/native";
import { useHeaderOptions } from "@/lib/nav";

export default function CardLayout() {
  const header = useHeaderOptions(true);
  return (
    <Stack screenOptions={{ ...platformStackOptions, ...header }}>
      <Stack.Screen name="index" options={{ title: "Card" }} />
    </Stack>
  );
}

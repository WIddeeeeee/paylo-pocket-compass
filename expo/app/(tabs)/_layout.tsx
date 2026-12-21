import { NativeTabs } from "expo-router/native-tabs";
import { useEffect } from "react";

import { usePlatformTabsOptions } from "@/components/native";
import { tabActionTrigger } from "@/components/tab-action-trigger";
import { publishOS } from "@/lib/os";
import { tabAction, tabs } from "@/lib/tabs";
import { useThemeColors } from "@/lib/theme";

export default function TabsLayout() {
  const platform = usePlatformTabsOptions();
  const c = useThemeColors();

  useEffect(() => {
    // Sending money is what people open Paylo to do most after checking the balance.
    publishOS({ quickActions: [{ id: "send", title: "Send money", symbol: "paperplane", route: "/send" }] }).catch(() => {});
  }, []);

  return (
    <NativeTabs {...platform} tintColor={c.primary} indicatorColor={c.secondary} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets={tab.name === "index"}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{tab.title}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
      {tabActionTrigger(tabAction)}
    </NativeTabs>
  );
}

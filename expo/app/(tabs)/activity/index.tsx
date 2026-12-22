import { router } from "expo-router";
import { useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, SectionList, Text, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { EntryRow, RowLine } from "@/components/paylo/Rows";
import { Input } from "@/components/ui/Input";
import { useBank } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { byDay } from "@/lib/ledger";
import { keyboardScrollProps } from "@/lib/motion";
import { space } from "@/lib/theme";

export default function ActivityScreen() {
  const bank = useBank();
  const clearance = useTabBarClearance();
  const [query, setQuery] = useState("");
  const everydayId = bank.accounts.find((a) => a.kind === "everyday")?.id;
  const names = useMemo(() => new Map(bank.accounts.map((a) => [a.id, a.name])), [bank.accounts]);
  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return byDay(q ? bank.entries.filter((e) => e.title.toLowerCase().includes(q)) : bank.entries, Date.now());
  }, [bank.entries, query]);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <SectionList
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        {...keyboardScrollProps}
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled
        contentContainerStyle={{ ...readable, paddingBottom: clearance + space.inset }}
        ListHeaderComponent={
          <View className="px-margin pb-stack pt-stack">
            <Input
              value={query}
              onChangeText={setQuery}
              placeholder="Search by name"
              accessibilityLabel="Search activity"
              autoCorrect={false}
              returnKeyType="search"
              clearButtonMode="while-editing"
              className="text-[17px]"
            />
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View className="bg-background px-margin pb-stack pt-inset">
            <Text accessibilityRole="header" className="text-[13px] font-semibold leading-[18px] text-muted-foreground">
              {section.title}
            </Text>
          </View>
        )}
        ItemSeparatorComponent={RowLine}
        renderItem={({ item }) => (
          <EntryRow
            entry={item}
            detail={item.accountId === everydayId ? undefined : names.get(item.accountId)}
            onPress={() => router.push(`/entry/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <Text className="px-margin pt-group text-[17px] leading-[22px] text-muted-foreground">
            {query.trim() ? `Nothing found for "${query.trim()}".` : "Payments in and out will show here."}
          </Text>
        }
      />
    </KeyboardAvoidingView>
  );
}

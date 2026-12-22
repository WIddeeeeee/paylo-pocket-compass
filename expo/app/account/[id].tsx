import { router, useLocalSearchParams } from "expo-router";
import { FlatList, Platform, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Money } from "@/components/paylo/Money";
import { EntryRow, RowLine, SectionTitle } from "@/components/paylo/Rows";
import { useBank } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { clock, dayLabel, groupDigits } from "@/lib/ledger";
import { space } from "@/lib/theme";

const mono = Platform.select({ ios: "Menlo", default: "monospace" });

function Serial({ label, value }: { label: string; value: string }) {
  return (
    <View className="min-h-[52px] flex-row items-center justify-between px-inset">
      <Text className="text-[15px] leading-[20px] text-muted-foreground">{label}</Text>
      <Text selectable style={{ fontFamily: mono }} className="text-[17px] leading-[22px] text-foreground">
        {value}
      </Text>
    </View>
  );
}

export default function AccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bank = useBank();
  const insets = useSafeAreaInsets();
  const now = Date.now();
  const account = bank.accounts.find((a) => a.id === id);
  const entries = bank.entries.filter((e) => e.accountId === id).sort((a, b) => b.at - a.at);

  if (!account) {
    return (
      <View className="flex-1 bg-background px-margin pt-group">
        <Text className="text-[17px] leading-[22px] text-foreground">This account is no longer here.</Text>
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}
      data={entries}
      keyExtractor={(e) => e.id}
      ItemSeparatorComponent={RowLine}
      ListHeaderComponent={
        <View>
          <View className="px-margin pt-stack">
            <Text className="pb-inline text-[15px] font-medium leading-[20px] text-muted-foreground">{account.name}</Text>
            <Money cents={account.balance} size={48} />
          </View>
          <View className="mx-margin mt-group rounded-card bg-card">
            <Serial label="Account number" value={groupDigits(account.number)} />
            {account.routing ? (
              <>
                <View className="ml-inset h-hairline bg-border" />
                <Serial label="Routing number" value={groupDigits(account.routing, 3)} />
              </>
            ) : null}
          </View>
          <SectionTitle>Activity</SectionTitle>
        </View>
      }
      renderItem={({ item }) => (
        <EntryRow
          entry={item}
          detail={dayLabel(item.at, now) === "Today" ? clock(item.at) : dayLabel(item.at, now)}
          onPress={() => router.push(`/entry/${item.id}`)}
        />
      )}
      ListEmptyComponent={<Text className="px-margin text-[17px] leading-[22px] text-muted-foreground">Payments in and out of this account will show here.</Text>}
    />
  );
}

import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NoteGround } from "@/components/paylo/NoteGround";
import { Money } from "@/components/paylo/Money";
import { Button } from "@/components/ui/Button";
import { useBank } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { clock, dayLabel, formatMoney, reference } from "@/lib/ledger";
import { useEntrance } from "@/lib/motion";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

const mono = Platform.select({ ios: "Menlo", default: "monospace" });

function Fact({ label, value, serial = false }: { label: string; value: string; serial?: boolean }) {
  return (
    <View className="min-h-[52px] flex-row items-center justify-between gap-inset px-margin">
      <Text className="text-[15px] leading-[20px] text-muted-foreground">{label}</Text>
      <Text style={serial ? { fontFamily: mono } : undefined} className="flex-1 text-right text-[17px] leading-[22px] text-foreground">
        {value}
      </Text>
    </View>
  );
}

const Line = () => <View className="ml-margin h-hairline bg-border" />;

/** One payment, set like the stub of a note. Right after sending, it is the receipt. */
export default function EntryScreen() {
  const { id, sent } = useLocalSearchParams<{ id: string; sent?: string }>();
  const bank = useBank();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const focused = useIsFocused();
  const now = Date.now();
  const entry = bank.entries.find((e) => e.id === id);
  const justSent = sent === "1";
  // Only what the person just made arrives; a payment opened from the list is already there.
  const enter = useEntrance(justSent ? `receipt-${id}` : "entry");

  if (!entry) {
    return (
      <View className="flex-1 bg-background px-margin" style={{ paddingTop: headerHeight + space.group }}>
        <Text className="text-[17px] leading-[22px] text-foreground">This payment is no longer here.</Text>
        <View className="pt-inset">
          <Button onPress={() => router.back()}>Go back</Button>
        </View>
      </View>
    );
  }
  const account = bank.accounts.find((a) => a.id === entry.accountId);
  const out = entry.amount < 0;

  return (
    <View className="flex-1 bg-background">
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: insets.bottom + space.group }}>
        <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 600, backgroundColor: c.note }} />
        <View style={{ backgroundColor: c.note, paddingTop: Math.max(headerHeight, insets.top + 44) + space.stack, paddingBottom: space.group, overflow: "hidden" }}>
          <NoteGround size={400} right={-150} top={-60} />
          <View style={readable} className="px-margin">
            {justSent ? (
              <View className="flex-row items-center gap-stack pb-stack">
                <SymbolView {...symbolProps("checkmark.circle.fill")} size={22} tintColor={c.noteInk} />
                <Text style={{ color: c.noteInk }} className="text-[17px] font-semibold leading-[22px]">
                  Sent
                </Text>
              </View>
            ) : null}
            <Money cents={justSent ? -entry.amount : entry.amount} signed={!justSent && !out} size={56} color={c.noteInk} />
            <Text style={{ color: c.noteMuted }} className="pt-stack text-[22px] leading-[28px]">
              {justSent && out && !entry.title.startsWith("To ") ? `to ${entry.title}` : entry.title}
            </Text>
          </View>
        </View>

        <View style={readable} className="pt-stack">
          <Fact label="When" value={`${dayLabel(entry.at, now)}, ${clock(entry.at)}`} />
          <Line />
          <Fact label={out ? "From" : "Into"} value={account?.name ?? ""} />
          <Line />
          <Fact label="Status" value={entry.pending ? "Pending" : "Complete"} />
          {entry.note ? (
            <>
              <Line />
              <Fact label="Note" value={entry.note} />
            </>
          ) : null}
          <Line />
          <Fact label="Reference" value={reference(entry.id)} serial />

          {justSent && account ? (
            <View className="px-margin pt-group">
              <Text className="pb-inset text-[17px] leading-[22px] text-foreground">
                {account.name} now has <Text className="font-semibold">{formatMoney(account.balance)}</Text>.
              </Text>
              <Button onPress={() => router.back()}>Done</Button>
              <View className="flex-row items-baseline justify-between pt-group">
                <Text style={{ letterSpacing: -0.6 }} className="text-[22px] font-bold leading-[28px] text-primary">
                  Paylo
                </Text>
                {bank.example ? <Text className="text-[13px] leading-[18px] text-muted-foreground">Example payment. No real money moved.</Text> : null}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

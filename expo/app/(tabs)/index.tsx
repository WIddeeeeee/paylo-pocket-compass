import { router, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SymbolView } from "expo-symbols";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { AddPersonTile } from "@/components/paylo/AddPersonTile";
import { Avatar } from "@/components/paylo/Avatar";
import { NoteGround } from "@/components/paylo/NoteGround";
import { Money } from "@/components/paylo/Money";
import { EntryRow, LedgerRow, RowLine, SectionTitle } from "@/components/paylo/Rows";
import { TabActionFab } from "@/components/tab-action";
import { useBank } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { billsDue, clock, dayLabel, dueLabel, formatMoney, leftAfterBills, shortDate } from "@/lib/ledger";
import { useCustomerName } from "@/lib/account";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { symbolProps } from "@/lib/symbols";
import { tabAction } from "@/lib/tabs";
import { space, useThemeColors } from "@/lib/theme";

export default function MoneyScreen() {
  const bank = useBank();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const focused = useIsFocused();
  const now = Date.now();
  const name = useCustomerName();
  const signedIn = useLovableSession().status === "signedIn";

  const everyday = bank.accounts.find((a) => a.kind === "everyday") ?? bank.accounts[0];
  const others = bank.accounts.filter((a) => a.id !== everyday.id);
  const due = billsDue(bank.bills, now);
  const left = leftAfterBills(everyday.balance, bank.bills, now);
  const latest = bank.entries
    .filter((e) => e.accountId === everyday.id)
    .sort((a, b) => b.at - a.at)
    .slice(0, 5);
  // The native bars inset nothing on this full-bleed screen, so its last row clears them here.
  const bottom = Platform.OS === "web" ? clearance : Platform.OS === "ios" ? insets.bottom + 84 : 96;

  return (
    <View className="flex-1 bg-background">
      {focused ? <StatusBar style="light" /> : null}
      <ScrollView contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: bottom + space.inset }}>
        {/* Pulled down, the note keeps going instead of showing the ground above it. */}
        <View style={{ position: "absolute", top: -600, left: 0, right: 0, height: 600, backgroundColor: c.note }} />

        <View style={{ backgroundColor: c.note, paddingTop: insets.top + space.stack, paddingBottom: space.group, overflow: "hidden" }}>
          <NoteGround size={460} right={-170} top={-110} />
          <View style={readable}>
            <View className="flex-row items-center justify-between pl-margin pr-inset">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${everyday.name} account details`}
                onPress={() => router.push(`/account/${everyday.id}`)}
                className="min-h-[44px] flex-row items-center gap-inline active:opacity-70"
              >
                <Text style={{ color: c.noteMuted }} className="text-[15px] font-medium leading-[20px]">
                  {everyday.name}
                </Text>
                <SymbolView {...symbolProps("chevron.right")} size={14} tintColor={c.noteMuted} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Your details"
                onPress={() => router.push("/you")}
                className="h-[44px] w-[44px] items-center justify-center active:opacity-70"
              >
                <Avatar name={name} size={36} onNote />
              </Pressable>
            </View>
            <View className="px-margin pt-item">
              <Money cents={everyday.balance} size={64} color={c.noteInk} />
            </View>
            {due.length > 0 ? (
              <Text style={{ color: c.noteMuted }} className="px-margin pt-stack text-[15px] leading-[20px]">
                <Text style={{ color: c.noteInk }} className="font-semibold">
                  {formatMoney(left)}
                </Text>
                {` left after ${due.length} ${due.length === 1 ? "bill" : "bills"} due by ${shortDate(due[due.length - 1].dueAt)}`}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={readable}>
          <SectionTitle>Send again</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.inline }}>
            {bank.payees.map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`Send money to ${p.name}`}
                onPress={() => router.push(`/send?to=${p.id}`)}
                className="w-[72px] items-center gap-stack rounded-control py-stack active:bg-secondary"
              >
                <Avatar name={p.name} />
                <Text numberOfLines={1} className="text-[13px] leading-[18px] text-foreground">
                  {p.name.split(" ")[0]}
                </Text>
              </Pressable>
            ))}
            {signedIn ? <AddPersonTile /> : null}
          </ScrollView>

          <SectionTitle
            action={
              <Pressable accessibilityRole="button" onPress={() => router.push("/activity")} hitSlop={12} className="active:opacity-60">
                <Text className="text-[15px] leading-[20px] text-primary">See all</Text>
              </Pressable>
            }
          >
            Latest
          </SectionTitle>
          {latest.length === 0 ? (
            <Text className="px-margin text-[17px] leading-[22px] text-muted-foreground">Payments in and out of your Everyday account will show here.</Text>
          ) : null}
          {latest.map((e, i) => (
            <View key={e.id}>
              {i > 0 ? <RowLine /> : null}
              <EntryRow
                entry={e}
                detail={dayLabel(e.at, now) === "Today" ? clock(e.at) : dayLabel(e.at, now)}
                onPress={() => router.push(`/entry/${e.id}`)}
              />
            </View>
          ))}

          {due.length > 0 ? <SectionTitle>Due soon</SectionTitle> : null}
          {due.map((b, i) => (
            <View key={b.id}>
              {i > 0 ? <RowLine /> : null}
              <LedgerRow symbol={b.symbol} title={b.title} detail={dueLabel(b.dueAt, now)} trailing={<Money cents={b.amount} weight="400" />} />
            </View>
          ))}

          {others.length > 0 ? <SectionTitle>Other accounts</SectionTitle> : null}
          {others.map((a, i) => (
            <View key={a.id}>
              {i > 0 ? <RowLine /> : null}
              <LedgerRow
                symbol="building.columns"
                title={a.name}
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
            <Text className="px-margin pt-group text-[13px] leading-[18px] text-muted-foreground">Example accounts. No real money moves.</Text>
          ) : null}
        </View>
      </ScrollView>
      <TabActionFab action={tabAction} />
    </View>
  );
}

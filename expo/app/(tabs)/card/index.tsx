import { useState } from "react";
import { Platform, ScrollView, Text, View } from "react-native";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Toggle } from "@/components/native";
import { NoteGround } from "@/components/paylo/NoteGround";
import { Money } from "@/components/paylo/Money";
import { Button } from "@/components/ui/Button";
import { setCardFrozen, setOnlinePayments, useBank } from "@/lib/bank";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { spentThisMonth } from "@/lib/ledger";
import { useCustomerName } from "@/lib/account";
import { radius, space, useThemeColors } from "@/lib/theme";

const mono = Platform.select({ ios: "Menlo", default: "monospace" });
const CARD = { number: "5204 8120 0031 4417", last: "4417", expires: "09/29" };

export default function CardScreen() {
  const bank = useBank();
  const c = useThemeColors();
  const clearance = useTabBarClearance();
  const [shown, setShown] = useState(false);
  const name = useCustomerName();
  const spent = spentThisMonth(bank.entries, bank.accounts.find((a) => a.kind === "everyday")?.id ?? "", Date.now());

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.stack, paddingBottom: clearance + space.inset }}
    >
      <View
        accessible
        accessibilityLabel={bank.example ? `Paylo debit card ending ${CARD.last}${bank.cardFrozen ? ", frozen" : ""}` : `Paylo debit card, not issued yet${bank.cardFrozen ? ", frozen" : ""}`}
        style={{
          aspectRatio: 1.586,
          borderRadius: radius.hero,
          backgroundColor: c.note,
          overflow: "hidden",
          padding: space.margin,
          justifyContent: "space-between",
          opacity: bank.cardFrozen ? 0.55 : 1,
          boxShadow: "0 1px 2px rgba(14,26,20,0.10), 0 10px 24px rgba(14,26,20,0.16)",
        }}
      >
        <NoteGround size={340} right={-90} top={10} />
        <View className="flex-row items-baseline justify-between">
          <Text style={{ color: c.noteInk, letterSpacing: -0.6 }} className="text-[22px] font-bold leading-[28px]">
            Paylo
          </Text>
          <Text style={{ color: c.noteMuted }} className="text-[13px] font-medium leading-[18px]">
            {bank.cardFrozen ? "Frozen" : "Debit"}
          </Text>
        </View>
        <View className="gap-inline">
          <Text style={{ color: c.noteInk, fontFamily: mono, letterSpacing: 1 }} className="text-[17px] leading-[22px]">
            {!bank.example ? "••••  ••••  ••••  ••••" : shown ? CARD.number : `••••  ••••  ••••  ${CARD.last}`}
          </Text>
          <View className="flex-row justify-between">
            <Text style={{ color: c.noteMuted }} className="text-[13px] leading-[18px]">
              {name}
            </Text>
            <Text style={{ color: c.noteMuted }} className="text-[13px] leading-[18px]">
              {bank.example && shown ? `Expires ${CARD.expires}` : ""}
            </Text>
          </View>
        </View>
      </View>

      {bank.example ? (
        <View className="pt-inset">
          <Button variant="tinted" onPress={() => setShown((s) => !s)}>
            {shown ? "Hide card number" : "Show card number"}
          </Button>
        </View>
      ) : (
        <Text className="pt-inset text-[15px] leading-[20px] text-muted-foreground">Your Paylo card hasn't been issued yet. These settings will apply to it when it is.</Text>
      )}

      <View className="mt-group rounded-card bg-card px-inset py-stack">
        <Toggle
          label="Freeze card"
          detail="Stops new card payments until you unfreeze it"
          value={bank.cardFrozen}
          onChange={(v) => {
            tick();
            setCardFrozen(v);
          }}
        />
        <View className="my-stack h-hairline bg-border" />
        <Toggle
          label="Online payments"
          detail="Use this card on websites and in apps"
          value={bank.onlinePayments}
          onChange={(v) => {
            tick();
            setOnlinePayments(v);
          }}
        />
      </View>

      <View className="pt-group">
        <Text accessibilityRole="header" className="pb-stack text-[15px] font-semibold leading-[20px] text-foreground">
          Spent this month
        </Text>
        <Money cents={spent} size={34} />
        <Text className="pt-inline text-[13px] leading-[18px] text-muted-foreground">from your Everyday account</Text>
      </View>
    </ScrollView>
  );
}

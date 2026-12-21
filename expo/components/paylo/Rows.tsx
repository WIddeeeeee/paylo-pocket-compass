import { type SFSymbol, SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { type Entry, clock } from "@/lib/ledger";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

import { Money } from "./Money";

/** The round mark that leads a ledger row. */
export function Mark({ symbol }: { symbol: string }) {
  const c = useThemeColors();
  return (
    <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-secondary">
      <SymbolView {...symbolProps(symbol as SFSymbol)} size={20} tintColor={c.foreground} />
    </View>
  );
}

type LedgerRowProps = { symbol: string; title: string; detail?: string; trailing: ReactNode; onPress?: () => void; accessibilityLabel?: string };

/** One line of the ledger: what it was, when, how much. The whole row is the target. */
export function LedgerRow({ symbol, title, detail, trailing, onPress, accessibilityLabel }: LedgerRowProps) {
  const body = (
    <>
      <Mark symbol={symbol} />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-[17px] leading-[22px] text-foreground">
          {title}
        </Text>
        {detail ? <Text className="text-[13px] leading-[18px] text-muted-foreground">{detail}</Text> : null}
      </View>
      {trailing}
    </>
  );
  if (!onPress) return <View className="min-h-[64px] flex-row items-center gap-item px-margin py-stack">{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-item px-margin py-stack active:bg-secondary"
    >
      {body}
    </Pressable>
  );
}

export function EntryRow({ entry, detail, onPress }: { entry: Entry; detail?: string; onPress: () => void }) {
  return (
    <LedgerRow
      symbol={entry.symbol}
      title={entry.title}
      detail={entry.pending ? "Pending" : (detail ?? clock(entry.at))}
      trailing={<Money cents={entry.amount} signed weight={entry.amount > 0 ? "600" : "500"} />}
      onPress={onPress}
    />
  );
}

/** The hairline between two touching rows, from the text edge to the trailing edge. */
export function RowLine() {
  return <View className="ml-[72px] h-hairline bg-border" />;
}

export function SectionTitle({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View className="min-h-[44px] flex-row items-end justify-between px-margin pb-stack pt-group">
      <Text accessibilityRole="header" className="text-[15px] font-semibold leading-[20px] text-foreground">
        {children}
      </Text>
      {action}
    </View>
  );
}

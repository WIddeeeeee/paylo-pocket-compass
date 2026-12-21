import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Avatar } from "@/components/paylo/Avatar";
import { Money } from "@/components/paylo/Money";
import { LedgerRow, RowLine, SectionTitle } from "@/components/paylo/Rows";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { restore, startOver, useBank } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { customer } from "@/lib/sample";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

export default function YouScreen() {
  const bank = useBank();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();

  return (
    <ScrollView className="flex-1 bg-background" contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ ...readable, paddingBottom: insets.bottom + space.group }}>
      <View className="flex-row items-center gap-inset px-margin pt-inset">
        <Avatar name={customer.name} size={64} />
        <View className="flex-1">
          <Text className="text-[22px] font-semibold leading-[28px] text-foreground">{customer.name}</Text>
          {bank.example ? <Text className="text-[15px] leading-[20px] text-muted-foreground">Example customer</Text> : null}
        </View>
      </View>

      <SectionTitle>Accounts</SectionTitle>
      {bank.accounts.map((a, i) => (
        <View key={a.id}>
          {i > 0 ? <RowLine /> : null}
          <LedgerRow
            symbol="building.columns"
            title={a.name}
            detail={`Ending ${a.number.slice(-4)}`}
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
        <View className="px-margin pt-group">
          <Text accessibilityRole="header" className="pb-stack text-[15px] font-semibold leading-[20px] text-foreground">
            Example accounts
          </Text>
          <Text className="pb-inset text-[15px] leading-[20px] text-muted-foreground">
            These accounts and payments are examples. No real money moves.
          </Text>
          <Button
            variant="tinted"
            onPress={() => {
              const before = startOver();
              toast.show({ message: "Example accounts started over", action: { label: "Undo", onPress: () => restore(before) } });
            }}
          >
            Start the examples over
          </Button>
        </View>
      ) : null}
    </ScrollView>
  );
}

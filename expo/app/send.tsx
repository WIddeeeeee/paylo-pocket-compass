import { router, useLocalSearchParams } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AddPersonTile } from "@/components/paylo/AddPersonTile";
import { Avatar } from "@/components/paylo/Avatar";
import { Money } from "@/components/paylo/Money";
import { Mark } from "@/components/paylo/Rows";
import { GlassButton } from "@/components/ui/GlassButton";
import { Input } from "@/components/ui/Input";
import { sendMoney, useBank } from "@/lib/bank";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { checkSend, formatMoney, parseAmount, type SendTarget, TRANSFER_LIMIT } from "@/lib/ledger";
import { keyboardScrollProps } from "@/lib/motion";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { symbolProps } from "@/lib/symbols";
import { space, useThemeColors } from "@/lib/theme";

// The browser draws its own focus box round a field; the line under the amount is the field here.
const webNoOutline = Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null;

export default function SendScreen() {
  const bank = useBank();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ to?: string }>();
  const signedIn = useLovableSession().status === "signedIn";

  const everyday = bank.accounts.find((a) => a.kind === "everyday") ?? bank.accounts[0];
  // The person paid last comes first and is already chosen.
  const people = [...bank.payees].sort((a, b) => Number(b.id === bank.lastPayeeId) - Number(a.id === bank.lastPayeeId));
  const [toKey, setToKey] = useState(() => `p:${bank.payees.some((p) => p.id === params.to) ? params.to : (people[0]?.id ?? "")}`);
  const [fromId, setFromId] = useState(everyday.id);
  const [amountText, setAmountText] = useState("");
  const [note, setNote] = useState("");
  const [asked, setAsked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  // The people can change under the screen (signing in, a person just added): keep the choice on someone who is there.
  const chosenGone = toKey.startsWith("p:") && !bank.payees.some((p) => p.id === toKey.slice(2));
  if (chosenGone && people[0]) setToKey(`p:${people[0].id}`);
  const toAccountId = toKey.startsWith("a:") ? toKey.slice(2) : null;
  const to: SendTarget = toAccountId ? { accountId: toAccountId } : { payeeId: toKey.slice(2) };
  const toName = toAccountId ? (bank.accounts.find((a) => a.id === toAccountId)?.name ?? "") : (bank.payees.find((p) => p.id === toKey.slice(2))?.name ?? "");
  // Moving money to one of your own accounts comes from the other one.
  const sources = bank.accounts.filter((a) => a.id !== toAccountId);
  const from = sources.find((a) => a.id === fromId) ?? sources[0];
  const amount = parseAmount(amountText);
  const problem = amount === null ? "no-amount" : checkSend(bank, { fromId: from.id, to, amount });

  const message =
    amountText.trim() && amount === null
      ? "Enter an amount like 12.50."
      : problem === "no-account"
        ? `${toName.split(" ")[0]} has no Paylo account number saved. Add them again with it to send money.`
        : problem === "over-limit"
          ? `One payment can be up to ${formatMoney(TRANSFER_LIMIT)}.`
          : failed
            ? "This payment wasn't sent. Check your connection, then try again. It will not be sent twice."
      : problem === "too-much"
        ? `You have ${formatMoney(from.balance)} in ${from.name}.`
        : asked && problem === "no-amount"
          ? "Enter how much to send."
          : asked && problem === "unknown"
            ? "Choose who to send to."
            : null;

  const submit = async () => {
    if (busy) return;
    if (amount === null || problem) {
      setAsked(true);
      return;
    }
    setBusy(true);
    setFailed(false);
    const result = await sendMoney({ fromId: from.id, to, amount, note: note.trim() || undefined });
    setBusy(false);
    if ("failed" in result) {
      setFailed(true);
      return;
    }
    if ("problem" in result) {
      setAsked(true);
      return;
    }
    success();
    router.replace(`/entry/${result.id}?sent=1`);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"} keyboardVerticalOffset={Platform.OS === "ios" ? 96 : 0}>
      <ScrollView className="flex-1 bg-background" {...keyboardScrollProps} contentContainerStyle={{ ...readable, paddingBottom: space.group }}>
        <Text accessibilityRole="header" className="px-margin pb-stack pt-inset text-[15px] font-semibold leading-[20px] text-foreground">
          To
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: space.inset, gap: space.inline }}>
          {people.map((p) => {
            const selected = toKey === `p:${p.id}`;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={p.name}
                onPress={() => {
                  tick();
                  setToKey(`p:${p.id}`);
                }}
                className="w-[72px] items-center gap-stack rounded-control py-stack active:bg-secondary"
              >
                <Avatar name={p.name} selected={selected} />
                <Text numberOfLines={1} className={selected ? "text-[13px] font-semibold leading-[18px] text-foreground" : "text-[13px] leading-[18px] text-muted-foreground"}>
                  {p.name.split(" ")[0]}
                </Text>
              </Pressable>
            );
          })}
          {bank.accounts
            .filter((a) => a.id !== everyday.id)
            .map((a) => {
              const selected = toKey === `a:${a.id}`;
              return (
                <Pressable
                  key={a.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Your ${a.name} account`}
                  onPress={() => {
                    tick();
                    setToKey(`a:${a.id}`);
                  }}
                  className="w-[72px] items-center gap-stack rounded-control py-stack active:bg-secondary"
                >
                  <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: selected ? c.primary : c.secondary }} className="items-center justify-center">
                    <SymbolView {...symbolProps("building.columns")} size={24} tintColor={selected ? c.primaryForeground : c.foreground} />
                  </View>
                  <Text numberOfLines={1} className={selected ? "text-[13px] font-semibold leading-[18px] text-foreground" : "text-[13px] leading-[18px] text-muted-foreground"}>
                    {a.name}
                  </Text>
                </Pressable>
              );
            })}
          {signedIn ? <AddPersonTile /> : null}
        </ScrollView>

        <View className="px-margin pt-group">
          <View className="flex-row items-baseline overflow-hidden">
            <Text className="pr-inline text-[28px] font-semibold leading-[64px] text-muted-foreground">$</Text>
            <TextInput
              autoFocus
              value={amountText}
              onChangeText={(t) => {
                setAmountText(t);
                setFailed(false);
              }}
              placeholder="0.00"
              placeholderTextColor={c.mutedForeground}
              keyboardType="decimal-pad"
              inputMode="decimal"
              accessibilityLabel="Amount in dollars"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
              style={[{ flex: 1, minWidth: 0, minHeight: 64, fontSize: 52, fontWeight: "600", color: c.foreground, fontVariant: ["tabular-nums"], padding: 0 }, webNoOutline]}
            />
          </View>
          <View className="h-hairline bg-border" />
          <Text accessibilityLiveRegion="polite" className={message ? "pt-stack text-[15px] leading-[20px] text-destructive" : "pt-stack text-[15px] leading-[20px] text-muted-foreground"}>
            {message ?? (toName ? `to ${toName}` : "Add a person to send to")}
          </Text>
        </View>

        <Text accessibilityRole="header" className="px-margin pb-stack pt-group text-[15px] font-semibold leading-[20px] text-foreground">
          From
        </Text>
        {sources.map((a, i) => {
          const selected = a.id === from.id;
          return (
            <View key={a.id}>
              {i > 0 ? <View className="ml-[72px] h-hairline bg-border" /> : null}
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${a.name}, ${formatMoney(a.balance)}`}
                onPress={() => {
                  tick();
                  setFromId(a.id);
                }}
                className="min-h-[64px] flex-row items-center gap-item px-margin active:bg-secondary"
              >
                <Mark symbol="building.columns" />
                <View className="flex-1">
                  <Text className="text-[17px] leading-[22px] text-foreground">{a.name}</Text>
                  <Money cents={a.balance} size={13} weight="400" color={c.mutedForeground} />
                </View>
                {selected ? <SymbolView {...symbolProps("checkmark.circle.fill")} size={24} tintColor={c.primary} /> : null}
              </Pressable>
            </View>
          );
        })}

        <View className="px-margin pt-group">
          <Input value={note} onChangeText={setNote} placeholder="Add a note (optional)" accessibilityLabel="Note" maxLength={80} className="text-[17px]" />
        </View>
      </ScrollView>

      <View className="bg-background px-margin pt-item" style={{ paddingBottom: insets.bottom + space.item }}>
        <View style={readable}>
          <GlassButton
            prominent
            fullWidth
            systemImage="paperplane.fill"
            label={busy ? "Sending" : amount && !problem ? `Send ${formatMoney(amount)} to ${toName.split(" ")[0]}` : "Send"}
            onPress={() => void submit()}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

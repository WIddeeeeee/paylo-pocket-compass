import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { addPerson } from "@/lib/api.gen";
import { addPayee } from "@/lib/bank";
import { readable } from "@/lib/layout";
import { BackendUnavailableError } from "@/lib/lovable-api";
import { useLovableSession } from "@/lib/lovable-auth-phone";
import { keyboardScrollProps } from "@/lib/motion";
import { space } from "@/lib/theme";

export default function AddPersonScreen() {
  const insets = useSafeAreaInsets();
  const session = useLovableSession();
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [number, setNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const save = async () => {
    if (busy) return;
    if (!name.trim() || !handle.trim()) {
      setProblem("Enter their name and their Paylo username.");
      return;
    }
    // Typed with spaces or dashes, as it is read out.
    const accountNumber = number.replace(/[\s-]/g, "");
    if (!/^\d{12}$/.test(accountNumber)) {
      setProblem("Enter their 12-digit Paylo account number.");
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const person = await addPerson({ name: name.trim(), handle: handle.trim(), accountNumber });
      addPayee(person);
      router.back();
    } catch (error) {
      setProblem(
        error instanceof BackendUnavailableError
          ? "People can't be saved from here right now. Try again in the full app."
          : "This person couldn't be saved. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (session.status !== "signedIn") {
    return (
      <View className="flex-1 bg-background px-margin pt-group">
        <Text className="pb-inset text-[17px] leading-[22px] text-foreground">Sign in to save people to your Paylo account.</Text>
        <Button onPress={() => router.replace("/you")}>Go to sign in</Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        {...keyboardScrollProps}
        contentContainerStyle={{ ...readable, paddingHorizontal: space.margin, paddingTop: space.inset, paddingBottom: insets.bottom + space.group, gap: space.item }}
      >
        <Input autoFocus value={name} onChangeText={setName} placeholder="Full name" accessibilityLabel="Full name" autoCapitalize="words" textContentType="name" maxLength={80} className="text-[17px]" />
        <Input
          value={handle}
          onChangeText={setHandle}
          placeholder="Paylo username"
          accessibilityLabel="Paylo username"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={80}
          returnKeyType="next"
          className="text-[17px]"
        />
        <Input
          value={number}
          onChangeText={setNumber}
          placeholder="Paylo account number"
          accessibilityLabel="Paylo account number"
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={20}
          returnKeyType="done"
          onSubmitEditing={save}
          className="text-[17px]"
        />
        <Text className="text-[13px] leading-[18px] text-muted-foreground">Twelve digits. They can find it in Paylo under You, then their account.</Text>
        {problem ? (
          <Text accessibilityLiveRegion="polite" className="text-[15px] leading-[20px] text-destructive">
            {problem}
          </Text>
        ) : null}
        <View className="pt-stack">
          <Button onPress={save} disabled={busy} className={busy ? "opacity-60" : undefined}>
            {busy ? "Saving" : "Save person"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

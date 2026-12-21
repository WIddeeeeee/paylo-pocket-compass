import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable, Text, View } from "react-native";

import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";

/** The last tile in a row of people: saves a new person to the customer's account. */
export function AddPersonTile() {
  const c = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Add a person"
      onPress={() => router.push("/add-person")}
      className="w-[72px] items-center gap-stack rounded-control py-stack active:bg-secondary"
    >
      <View style={{ width: 52, height: 52, borderRadius: 26 }} className="items-center justify-center bg-primary/15">
        <SymbolView {...symbolProps("plus")} size={24} tintColor={c.primary} />
      </View>
      <Text numberOfLines={1} className="text-[13px] leading-[18px] text-primary">
        Add
      </Text>
    </Pressable>
  );
}

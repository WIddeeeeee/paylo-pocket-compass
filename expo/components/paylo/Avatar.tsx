import { Text, View } from "react-native";

import { initials } from "@/lib/ledger";
import { useThemeColors } from "@/lib/theme";

/** A person, by their initials. `onNote` sets it for the engraved green band. */
export function Avatar({ name, size = 52, onNote = false, selected = false }: { name: string; size?: number; onNote?: boolean; selected?: boolean }) {
  const c = useThemeColors();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: selected ? c.primary : onNote ? c.noteLine : c.secondary,
      }}
    >
      <Text style={{ fontSize: Math.round(size * 0.36), fontWeight: "600", color: selected ? c.primaryForeground : onNote ? c.noteInk : c.foreground }}>
        {initials(name)}
      </Text>
    </View>
  );
}

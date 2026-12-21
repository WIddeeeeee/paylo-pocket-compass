import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View } from "react-native";

import { useThemeColors } from "@/lib/theme";

import { Guilloche } from "./Guilloche";

/** The engraved ground of a note: light falling from the top left, the rosette running off the right edge. Decoration only. */
export function NoteGround({ size, right, top }: { size: number; right: number; top: number }) {
  const c = useThemeColors();
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={[c.noteLit, c.note]} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={{ position: "absolute", right, top }}>
        <Guilloche size={size} color={c.noteLine} opacity={0.6} />
      </View>
    </View>
  );
}

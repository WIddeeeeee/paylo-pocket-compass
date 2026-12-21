import { Text, View } from "react-native";

import { formatMoney, splitMoney } from "@/lib/ledger";
import { useThemeColors } from "@/lib/theme";

type MoneyProps = {
  cents: number;
  /** Point size of the dollars. From 28 up, the sign and the cents are set smaller on the same baseline. */
  size?: number;
  color?: string;
  /** In a list: money in is marked "+" in the accent, money out is plain. */
  signed?: boolean;
  weight?: "400" | "500" | "600" | "700";
};

/** An amount of money, always with its cents and fixed-width digits. */
export function Money({ cents, size = 17, color, signed = false, weight = "600" }: MoneyProps) {
  const c = useThemeColors();
  const { negative, whole, frac } = splitMoney(cents);
  const ink = color ?? (signed && cents > 0 ? c.primary : c.foreground);
  const lead = signed ? (cents > 0 ? "+" : "") : negative ? "-" : "";
  const label = signed && cents > 0 ? `${formatMoney(cents)} received` : formatMoney(cents);
  const base = { color: ink, fontWeight: weight, fontVariant: ["tabular-nums" as const] };

  if (size < 28) {
    return (
      <Text accessibilityLabel={label} style={{ ...base, fontSize: size, lineHeight: Math.round(size * 1.3) }}>
        {lead}${whole}.{frac}
      </Text>
    );
  }
  const small = Math.round(size * 0.52);
  const lineHeight = Math.round(size * 1.18);
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={label} style={{ flexDirection: "row", alignItems: "baseline" }}>
      <Text style={{ ...base, fontSize: small, lineHeight, marginRight: 2 }}>{lead}$</Text>
      <Text style={{ ...base, fontSize: size, lineHeight, letterSpacing: -size * 0.03 }}>{whole}</Text>
      <Text style={{ ...base, fontSize: small, lineHeight, marginLeft: 1 }}>.{frac}</Text>
    </View>
  );
}

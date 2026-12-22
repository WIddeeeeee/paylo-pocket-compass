import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { tempo, useFirstLaunch, useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

import { Guilloche } from "./Guilloche";

const MARK = 168;
const SETTLE = 900;
const HOLD = 2200;

/**
 * The first launch of an install: Paylo's rosette settles into the middle of a note-green cover, its name and
 * "× MS Banking" rise beneath, and the cover lifts off the app already drawn underneath. Never shown again; a tap lifts it early.
 */
export function StartupCover() {
  const first = useFirstLaunch("startup");
  const [shown, setShown] = useState(first);
  if (!shown) return null;
  return <Cover onDone={() => setShown(false)} />;
}

function Cover({ onDone }: { onDone: () => void }) {
  const c = useThemeColors();
  const reduceMotion = useReduceMotion();
  const { height } = useWindowDimensions();
  const settle = useSharedValue(reduceMotion ? 1 : 0);
  const name = useSharedValue(reduceMotion ? 1 : 0);
  const partner = useSharedValue(reduceMotion ? 1 : 0);
  const lift = useSharedValue(0);
  const fade = useSharedValue(1);

  const leave = () => {
    if (reduceMotion) {
      fade.value = withTiming(0, { duration: 200 }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      });
      return;
    }
    // From wherever it is: a tap mid-lift does not restart it.
    lift.value = withSpring(1, { dampingRatio: 1, duration: tempo.screen }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    });
  };

  useEffect(() => {
    if (!reduceMotion) {
      settle.value = withSpring(1, { dampingRatio: 0.8, duration: SETTLE });
      name.value = withDelay(380, withSpring(1, { dampingRatio: 1, duration: tempo.screen }));
      partner.value = withDelay(620, withSpring(1, { dampingRatio: 1, duration: tempo.screen }));
    }
    const timer = setTimeout(leave, reduceMotion ? 1100 : HOLD);
    return () => clearTimeout(timer);
    // Runs once: the cover plays through from its first frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const coverStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateY: -lift.value * (height + 40) }],
  }));
  const markStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, settle.value * 4),
    transform: [{ scale: 1.6 - 0.6 * settle.value }, { rotate: `${(1 - settle.value) * -50}deg` }],
  }));
  const nameStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, name.value * 5),
    transform: [{ translateY: (1 - name.value) * 16 }],
  }));

  const partnerStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, partner.value * 5),
    transform: [{ translateY: (1 - partner.value) * 16 }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, coverStyle]}>
      <Pressable
        onPress={leave}
        accessibilityRole="button"
        accessibilityLabel="Paylo and MS Banking. Continue"
        style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}
      >
        <LinearGradient
          colors={[c.noteLit, c.note]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View style={markStyle}>
          <Guilloche size={MARK} color={c.noteInk} opacity={0.9} strokeWidth={0.7} />
        </Animated.View>
        <Animated.View style={[{ marginTop: 32 }, nameStyle]}>
          <Text
            allowFontScaling={false}
            style={{ color: c.noteInk, fontSize: 34, lineHeight: 41, fontWeight: "700", letterSpacing: -0.6 }}
          >
            Paylo
          </Text>
        </Animated.View>
        <Animated.View style={[{ marginTop: 8, flexDirection: "row", alignItems: "baseline", gap: 8 }, partnerStyle]}>
          <Text allowFontScaling={false} style={{ color: c.noteInk, opacity: 0.7, fontSize: 17, lineHeight: 22 }}>
            ×
          </Text>
          <Text
            allowFontScaling={false}
            style={{ color: c.noteInk, fontSize: 17, lineHeight: 22, fontWeight: "600", letterSpacing: 0.2 }}
          >
            MS Banking
          </Text>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

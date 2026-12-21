import Svg, { Path } from "react-native-svg";

// The engraved rosette of a banknote: rings of woven lines, each ring the same wave at stepped phases.
const RINGS = [
  { base: 0.84, amp: 0.13, lobes: 12, lines: 9 },
  { base: 0.55, amp: 0.13, lobes: 8, lines: 9 },
  { base: 0.27, amp: 0.1, lobes: 6, lines: 7 },
];
const STEPS = 220;

function build(): string[] {
  const paths: string[] = [];
  for (const ring of RINGS) {
    for (let k = 0; k < ring.lines; k++) {
      const phase = (2 * Math.PI * k) / ring.lines;
      let d = "";
      for (let i = 0; i <= STEPS; i++) {
        const t = (2 * Math.PI * i) / STEPS;
        const r = 100 * (ring.base + ring.amp * Math.sin(ring.lobes * t + phase));
        d += `${i === 0 ? "M" : "L"}${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`;
      }
      paths.push(`${d}Z`);
    }
  }
  return paths;
}

const PATHS = build();

/** Paylo's mark: the same line-work on the Money top, the card and a receipt. Decoration only. */
export function Guilloche({ size, color, opacity = 1, strokeWidth = 0.45 }: { size: number; color: string; opacity?: number; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="-100 -100 200 200" pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {PATHS.map((d, i) => (
        <Path key={i} d={d} stroke={color} strokeWidth={strokeWidth} fill="none" opacity={opacity} />
      ))}
    </Svg>
  );
}

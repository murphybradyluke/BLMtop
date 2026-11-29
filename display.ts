import { fractionHelper } from "./math.ts";
import { gradientColour, Gradient } from "./colour.ts";

export function sparkline(
  values: number[],
  min: number,
  max: number,
  gradient: Gradient,
): string {
  const chars = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];
  const bars = [];
  for (const value of values) {
    const fraction = fractionHelper(value, min, max);
    const colour = gradientColour(value, min, max, gradient);
    if (Number.isNaN(value)) {
      bars.push(colour("?"));
      continue;
    }
    const index = Math.floor(fraction * 8);
    bars.push(colour(chars[Math.min(index, chars.length - 1)]));
  }
  return bars.join("");
}

export function formatLatest(
  history: number[],
  historyWidth: number,
  unit: string,
  unitWidth: number,
  colourFunction: (s: string) => string,
): string {
  return `${colourFunction(String(history.at(-1) ?? "?").padStart(historyWidth))} ${unit.padEnd(unitWidth)}`;
}

import { fractionHelper } from "./math.ts";
import { gradientColour, Gradient } from "./colour.ts";
import { windowStats } from "./history.ts";

export function sparkline(
  values: number[],
  min: number,
  max: number,
  gradient: Gradient,
  width: number,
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
  const padding = " ".repeat(Math.max(0, width - values.length));
  return padding + bars.join("");
}

export function statsDisplay(values: number[]): string {
  const stats = windowStats(values);
  if (stats === undefined) {
    return `MIN: ${"?".padEnd(5)} MAX: ${"?".padEnd(5)} AVG: ${"?".padEnd(5)}`;
  }
  return `MIN: ${stats.min.toFixed(0).padEnd(5)} MAX: ${stats.max.toFixed(0).padEnd(5)} AVG: ${stats.avg.toFixed(0).padEnd(5)}`;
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

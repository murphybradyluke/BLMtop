import { fractionHelper } from "./math.ts";
import { gradientColour, Gradient } from "./colour.ts";
import { windowStats } from "./history.ts";
import type { Sensor } from "./sensors.ts";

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
    return `LOW: ${"?".padEnd(5)} HI: ${"?".padEnd(5)} AVG: ${"?".padEnd(5)}`;
  }
  return `LOW: ${stats.min.toFixed(0).padEnd(5)} HI: ${stats.max.toFixed(0).padEnd(5)} AVG: ${stats.avg.toFixed(0).padEnd(5)}`;
}

export function formatLatest(
  history: number[],
  historyWidth: number,
  unit: string,
  unitWidth: number,
  colourFunction: (s: string) => string,
): string {
  const latest = history.at(-1);
  const text =
    latest !== undefined && !Number.isNaN(latest) ? latest.toFixed(0) : "?";
  return `${colourFunction(text.padStart(historyWidth))} ${unit.padEnd(unitWidth)}`;
}

export function getValuePercent(
  history: number[],
  minimum: number,
  maximum: number,
): string {
  const latest = history.at(-1);
  if (latest === undefined || !Number.isFinite(latest)) {
    return "?".padEnd(3);
  }
  const fraction = fractionHelper(latest, minimum, maximum);
  return String(Math.round(fraction * 100)).padEnd(3);
}

export function formatSensorLine(
  sensor: Sensor,
  sensorWidth: number,
  sparkLineWidth: number,
  unitWidth: number,
  labelWidth: number,
): string {
  let line = `${sensor.label.padEnd(labelWidth)} ${formatLatest(
    sensor.history,
    sensorWidth,
    sensor.unit,
    unitWidth,
    gradientColour(
      sensor.history.at(-1),
      sensor.min,
      sensor.max,
      sensor.colours,
    ),
  )} ${sparkline(sensor.history, sensor.min, sensor.max, sensor.colours, sparkLineWidth)}  ${statsDisplay(sensor.history)}`;
  if (sensor.showPercent) {
    line += `% ${sensor.label}: ${getValuePercent(sensor.history, sensor.min, sensor.max)}`;
  }
  return line;
}

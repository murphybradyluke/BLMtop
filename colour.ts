import { lerp, fractionHelper } from "./math.ts";
import { rgb24, gray } from "@std/fmt/colors";

export type RGB = {
  r: number;
  g: number;
  b: number;
};

export type Gradient = {
  lo: RGB;
  mid: RGB;
  hi: RGB;
};

export function lerpColour(a: RGB, b: RGB, t: number): RGB {
  const lerpR = Math.round(lerp(a.r, b.r, t));
  const lerpG = Math.round(lerp(a.g, b.g, t));
  const lerpB = Math.round(lerp(a.b, b.b, t));
  return {
    r: lerpR,
    g: lerpG,
    b: lerpB,
  };
}

export function gradientColour(
  value: number | undefined,
  min: number,
  max: number,
  colourGrad: Gradient,
): (s: string) => string {
  if (value === undefined || Number.isNaN(value)) {
    return gray;
  }
  const fraction = fractionHelper(value, min, max);
  if (fraction < 0.5) {
    const t1 = fraction * 2;
    const coolColour = lerpColour(colourGrad.lo, colourGrad.mid, t1);
    return (s) => rgb24(s, coolColour);
  }
  const t2 = (fraction - 0.5) * 2;
  const warmColour = lerpColour(colourGrad.mid, colourGrad.hi, t2);
  return (s) => rgb24(s, warmColour);
}

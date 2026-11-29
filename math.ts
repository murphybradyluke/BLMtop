export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

export function fractionHelper(
  value: number,
  min: number,
  max: number,
): number {
  const range = max - min;
  if (value <= min) {
    // this handles min === max
    return 0;
  } else if (value > max) {
    return 1;
  } else {
    const position = (value - min) / range;
    return position;
  }
}

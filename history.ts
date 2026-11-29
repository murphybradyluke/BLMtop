export type Stats = {
  min: number;
  max: number;
  avg: number;
};

export function historyAddAndDrop(
  sensorHistory: number[],
  sensorData: number,
  maxLength: number,
): void {
  if (sensorHistory.length >= maxLength) {
    sensorHistory.shift();
  }
  sensorHistory.push(sensorData);
}

export function windowStats(values: number[]): Stats | undefined {
  const filtered = values.filter((n) => !Number.isNaN(n));
  if (filtered.length === 0) {
    return undefined;
  }
  const min = Math.min(...filtered);
  const max = Math.max(...filtered);
  const avg = filtered.reduce((sum, value) => sum + value, 0) / filtered.length;
  return {
    min: min,
    max: max,
    avg: avg,
  };
}

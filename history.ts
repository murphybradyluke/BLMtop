export function historyAddAndDrop(
  sensorHistory: number[],
  sensorData: number,
  maxLength: number,
): void {
  if (sensorHistory.length === maxLength) {
    sensorHistory.shift();
  }
  sensorHistory.push(sensorData);
}

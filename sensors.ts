import type { Gradient } from "./colour.ts";

export type Sensor = {
  label: string;
  hwmonName: string;
  file: string;
  convert: (raw: number) => number;
  unit: string;
  min: number;
  max: number;
  colours: Gradient;
  history: number[];
  dir?: string;
  maxFile?: string;
  showPercent?: boolean;
};

export const fromMilli = (raw: number) => raw / 1000;
export const asIs = (raw: number) => raw;

export async function getSensorPath(nameText: string): Promise<string> {
  for await (const entry of Deno.readDir("/sys/class/hwmon/")) {
    const text = await Deno.readTextFile(`/sys/class/hwmon/${entry.name}/name`);
    if (nameText === text.trim()) {
      return `/sys/class/hwmon/${entry.name}`;
    }
  }
  throw new Error(`${nameText} not found`);
}

export async function readNumber(dir: string, file: string): Promise<number> {
  const rawReading: string = await Deno.readTextFile(`${dir}/${file}`);
  const trimReading: number = Number(rawReading.trim());
  return trimReading;
}

export async function readSensor(sensor: Sensor): Promise<number> {
  if (sensor.dir === undefined) {
    throw new Error(`${sensor.label}: sensor folder not found`);
  }
  const sensorReading = await readNumber(sensor.dir, sensor.file);
  return sensor.convert(sensorReading);
}

export async function getCoreTemp(dir: string): Promise<number> {
  const tempInCelsius = await readNumber(dir, "temp1_input");
  return tempInCelsius / 1000;
}

export async function getFanSpeed(dir: string): Promise<number> {
  const fanInRPM = await readNumber(dir, "fan1_input");
  return fanInRPM;
}

export async function getValueMax(
  dir: string,
  maxfile: string,
): Promise<number> {
  const max = await readNumber(dir, maxfile);
  return max;
}

export const fetchData = async (tempDir: string, fanDir: string) => {
  const coreTemp = await getCoreTemp(tempDir);
  const fanSpeed = await getFanSpeed(fanDir);
  return { coreTemp, fanSpeed };
};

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

export async function getCoreTemp(dir: string): Promise<number> {
  const tempInCelsius = await readNumber(dir, "temp1_input");
  return tempInCelsius / 1000;
}

export async function getFanSpeed(dir: string): Promise<number> {
  const fanInRPM = await readNumber(dir, "fan1_input");
  return fanInRPM;
}

export async function getFanMax(dir: string): Promise<number> {
  const maxInRPM = await readNumber(dir, "fan1_max");
  return maxInRPM;
}

export const fetchData = async (tempDir: string, fanDir: string) => {
  const coreTemp = await getCoreTemp(tempDir);
  const fanSpeed = await getFanSpeed(fanDir);
  return { coreTemp, fanSpeed };
};

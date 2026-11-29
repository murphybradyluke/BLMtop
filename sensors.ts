export async function getSensorPath(nameText: string): Promise<string> {
  for await (const entry of Deno.readDir("/sys/class/hwmon/")) {
    const text = await Deno.readTextFile(`/sys/class/hwmon/${entry.name}/name`);
    if (nameText === text.trim()) {
      return `/sys/class/hwmon/${entry.name}`;
    }
  }
  throw new Error(`${nameText} not found`);
}

export async function getCoreTemp(dir: string): Promise<number> {
  const rawTemp: string = await Deno.readTextFile(`${dir}/temp1_input`);
  const tempInCelsius: number = Number(rawTemp.trim()) / 1000;
  return tempInCelsius;
}

export async function getFanSpeed(dir: string): Promise<number> {
  const rawSpeed: string = await Deno.readTextFile(`${dir}/fan1_input`);
  const fanInRPM: number = Number(rawSpeed.trim());
  return fanInRPM;
}

export const fetchData = async (tempDir: string, fanDir: string) => {
  const coreTemp = await getCoreTemp(tempDir);
  const fanSpeed = await getFanSpeed(fanDir);
  return { coreTemp, fanSpeed };
};

import { gray, rgb24 } from "@std/fmt/colors";

const coreTempDir = await getSensorPath("coretemp");
const fanSpeedDir = await getSensorPath("applesmc");
const cpuHistory: number[] = [];
const fanHistory: number[] = [];
let lastError: string | null = null;
const WIDTH = 40;
const VALUEWIDTH = 5;
const UNITWIDTH = 4;
const CPUMIN = 60;
const CPUMAX = 105;
const FANMIN = 1297;
const FANMAX = 6199;
const COLOURLO: RGB = { r: 57, g: 255, b: 0 };
const COLOURMID: RGB = { r: 255, g: 246, b: 0 };
const COLOURHI: RGB = { r: 249, g: 10, b: 0 };
const CPU_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
const FAN_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
type RGB = {
  r: number;
  g: number;
  b: number;
};
type Gradient = {
  lo: RGB;
  mid: RGB;
  hi: RGB;
};

async function getCoreTemp(dir: string): Promise<number> {
  const rawTemp: string = await Deno.readTextFile(`${dir}/temp1_input`);
  const tempInCelsius: number = Number(rawTemp.trim()) / 1000;
  return tempInCelsius;
}

async function getFanSpeed(dir: string): Promise<number> {
  const rawSpeed: string = await Deno.readTextFile(`${dir}/fan1_input`);
  const fanInRPM: number = Number(rawSpeed.trim());
  return fanInRPM;
}

async function getSensorPath(nameText: string): Promise<string> {
  for await (const entry of Deno.readDir("/sys/class/hwmon/")) {
    const text = await Deno.readTextFile(`/sys/class/hwmon/${entry.name}/name`);
    if (nameText === text.trim()) {
      return `/sys/class/hwmon/${entry.name}`;
    }
  }
  throw new Error(`${nameText} not found`);
}

const fetchData = async (tempDir: string, fanDir: string) => {
  const coreTemp = await getCoreTemp(tempDir);
  const fanSpeed = await getFanSpeed(fanDir);
  return { coreTemp, fanSpeed };
};

function historyAddAndDrop(sensorHistory: number[], sensorData: number): void {
  if (sensorHistory.length === WIDTH) {
    sensorHistory.shift();
  }
  sensorHistory.push(sensorData);
}

function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

function lerpColour(a: RGB, b: RGB, t: number): RGB {
  const lerpR = Math.round(lerp(a.r, b.r, t));
  const lerpG = Math.round(lerp(a.g, b.g, t));
  const lerpB = Math.round(lerp(a.b, b.b, t));
  return {
    r: lerpR,
    g: lerpG,
    b: lerpB,
  };
}

function gradientColour(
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

function render(
  cpuValue: number[],
  fanValue: number[],
  errorValue: string | null,
): void {
  const cpuColour = gradientColour(
    cpuValue.at(-1),
    CPUMIN,
    CPUMAX,
    CPU_COLOURS,
  );
  const rpmColour = gradientColour(
    fanValue.at(-1),
    FANMIN,
    FANMAX,
    FAN_COLOURS,
  );
  const lines: string[] = [
    `CPU ${formatLatest(cpuValue, VALUEWIDTH, "\u00B0C", UNITWIDTH, cpuColour)} ${sparkline(cpuValue, CPUMIN, CPUMAX, CPU_COLOURS)}`,
    `FAN ${formatLatest(fanValue, VALUEWIDTH, "rpm", UNITWIDTH, rpmColour)} ${sparkline(fanValue, FANMIN, FANMAX, FAN_COLOURS)}`,
  ];
  if (errorValue != null) {
    lines.push(errorValue);
  }

  const message = lines.join("\n");
  console.log(`\x1b[2J\x1b[H${message}`);
}

async function tick() {
  try {
    const { coreTemp, fanSpeed } = await fetchData(coreTempDir, fanSpeedDir);
    historyAddAndDrop(cpuHistory, coreTemp);
    historyAddAndDrop(fanHistory, fanSpeed);
    lastError = null;
  } catch (e) {
    const timestamp: string = new Date().toLocaleTimeString();
    if (e instanceof Error) {
      lastError = `${timestamp}: ${e.message}`;
    } else {
      lastError = `${timestamp}: ${String(e)}`;
    }
  }
  render(cpuHistory, fanHistory, lastError);
}

const pollData = () => {
  tick();
  return setInterval(tick, 1000);
};

function formatLatest(
  history: number[],
  historyWidth: number,
  unit: string,
  unitWidth: number,
  colourFunction: (s: string) => string,
): string {
  return `${colourFunction(String(history.at(-1) ?? "?").padStart(historyWidth))} ${unit.padEnd(unitWidth)}`;
}

function fractionHelper(value: number, min: number, max: number): number {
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

function sparkline(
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

function clearOnQuit(): void {
  clearInterval(intervalId);
  console.log(`\x1b[?1049l\x1b[?25h`);
  Deno.exit(0);
}

console.log(`\x1b[?1049h\x1b[?25l`);
const intervalId = pollData();

Deno.addSignalListener("SIGINT", clearOnQuit);

//else if (value <= min) {
// this handles min === max
//  bars.push(gradientColour(value, min, max, gradient)(chars[0]));
//} else if (value > max) {
//  bars.push(
//    gradientColour(value, min, max, gradient)(chars[chars.length - 1]),
//  );
//} else {

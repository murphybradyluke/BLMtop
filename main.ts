import type { RGB, Gradient } from "./colour.ts";
import type { Sensor } from "./sensors.ts";
import { gradientColour } from "./colour.ts";
import {
  getSensorPath,
  fetchData,
  getValueMax,
  fromMilli,
  asIs,
} from "./sensors.ts";
import {
  formatLatest,
  sparkline,
  statsDisplay,
  getValuePercent,
} from "./display.ts";
import { historyAddAndDrop } from "./history.ts";

const cpuHistory: number[] = [];
const fanHistory: number[] = [];
let lastError: string | null = null;
const WIDTH = 40;
const VALUEWIDTH = 5;
const UNITWIDTH = 4;
const CPUMIN = 60;
const CPUMAX = 105;
const FANMIN = 1297;
// constant as backup for failed fanMax
const FANMAX = 6199;
const COLOURLO: RGB = { r: 57, g: 255, b: 0 };
const COLOURMID: RGB = { r: 255, g: 246, b: 0 };
const COLOURHI: RGB = { r: 249, g: 10, b: 0 };
const CPU_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
const FAN_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
const coreTempDir = await getSensorPath("coretemp");
const fanSpeedDir = await getSensorPath("applesmc");
const fanMax = await getValueMax(fanSpeedDir, "fan1_max").catch(() => FANMAX);
const sensors: Sensor[] = [
  {
    label: "CPU",
    hwmonName: "coretemp",
    file: "temp1_input",
    convert: fromMilli,
    unit: "\u00b0C",
    min: CPUMIN,
    max: CPUMAX,
    colours: CPU_COLOURS,
    history: cpuHistory,
    showPercent: false,
  },
  {
    label: "FAN",
    hwmonName: "applesmc",
    file: "fan1_input",
    convert: asIs,
    unit: "rpm",
    min: FANMIN,
    max: FANMAX,
    colours: FAN_COLOURS,
    history: fanHistory,
    maxFile: "fan1_max",
    showPercent: true,
  },
];

for (const sensor of sensors) {
  sensor.dir = await getSensorPath(sensor.hwmonName);
  if (sensor.maxFile !== undefined) {
    sensor.max = await getValueMax(sensor.dir, sensor.maxFile)
      .then(sensor.convert)
      .catch(() => sensor.max);
  }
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
    fanMax,
    FAN_COLOURS,
  );
  const lines: string[] = [
    `CPU ${formatLatest(cpuValue, VALUEWIDTH, "\u00B0C", UNITWIDTH, cpuColour)} ${sparkline(cpuValue, CPUMIN, CPUMAX, CPU_COLOURS, WIDTH)}  ${statsDisplay(cpuValue)}`,
    `FAN ${formatLatest(fanValue, VALUEWIDTH, "rpm", UNITWIDTH, rpmColour)} ${sparkline(fanValue, FANMIN, fanMax, FAN_COLOURS, WIDTH)}  ${statsDisplay(fanValue)} % FAN: ${getValuePercent(fanValue, FANMIN, fanMax)}`,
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
    historyAddAndDrop(cpuHistory, coreTemp, WIDTH);
    historyAddAndDrop(fanHistory, fanSpeed, WIDTH);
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

function clearOnQuit(): void {
  clearInterval(intervalId);
  console.log(`\x1b[?1049l\x1b[?25h`);
  Deno.exit(0);
}

console.log(`\x1b[?1049h\x1b[?25l`);
const intervalId = pollData();

Deno.addSignalListener("SIGINT", clearOnQuit);

import type { RGB, Gradient } from "./colour.ts";
import type { Sensor } from "./sensors.ts";
import {
  getSensorPath,
  getValueMax,
  fromMilli,
  asIs,
  readSensor,
} from "./sensors.ts";
import { formatSensorLine } from "./display.ts";
import { historyAddAndDrop } from "./history.ts";

let lastError: string | null = null;
const WIDTH = 40;
const VALUEWIDTH = 5;
const UNITWIDTH = 4;
const CPUMIN = 60;
const CPUMAX = 105;
const FANMIN = 1297;
// fallback if fan1_max can't be read
const FANMAX = 6199;
const NVMEMIN = 30;
const NVMEMAX = 89.85;
const BATTMIN = 20;
const BATTMAX = 60;
const COLOURLO: RGB = { r: 57, g: 255, b: 0 };
const COLOURMID: RGB = { r: 255, g: 246, b: 0 };
const COLOURHI: RGB = { r: 249, g: 10, b: 0 };
const CPU_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
const FAN_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
const NVME_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
const BATT_COLOURS: Gradient = { lo: COLOURLO, mid: COLOURMID, hi: COLOURHI };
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
    history: [],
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
    history: [],
    maxFile: "fan1_max",
    showPercent: true,
  },
  {
    label: "NVMe",
    hwmonName: "nvme",
    file: "temp1_input",
    convert: fromMilli,
    unit: "\u00b0C",
    min: NVMEMIN,
    max: NVMEMAX,
    colours: NVME_COLOURS,
    history: [],
    maxFile: "temp1_max",
    showPercent: false,
  },
  {
    label: "BATT",
    hwmonName: "BAT0",
    file: "temp1_input",
    convert: fromMilli,
    unit: "\u00b0C",
    min: BATTMIN,
    max: BATTMAX,
    colours: BATT_COLOURS,
    history: [],
    showPercent: false,
  },
];
const LABELWIDTH = Math.max(...sensors.map((s) => s.label.length));

for (const sensor of sensors) {
  try {
    sensor.dir = await getSensorPath(sensor.hwmonName);
    if (sensor.maxFile !== undefined) {
      sensor.max = await getValueMax(sensor.dir, sensor.maxFile)
        .then(sensor.convert)
        .catch(() => sensor.max);
    }
  } catch {
    sensor.dir = undefined;
  }
}

function render(sensors: Sensor[], errorValue: string | null): void {
  const lines: string[] = [];
  for (const sensor of sensors) {
    lines.push(
      formatSensorLine(sensor, VALUEWIDTH, WIDTH, UNITWIDTH, LABELWIDTH),
    );
  }
  if (errorValue != null) {
    lines.push(errorValue);
  }
  const message = lines.join("\n");
  console.log(`\x1b[2J\x1b[H${message}`);
}

async function tick(sensors: Sensor[]) {
  lastError = null;
  for (const sensor of sensors) {
    try {
      const reading = await readSensor(sensor);
      historyAddAndDrop(sensor.history, reading, WIDTH);
    } catch (e) {
      const timestamp: string = new Date().toLocaleTimeString();
      if (e instanceof Error) {
        lastError = `${timestamp}: ${e.message}`;
      } else {
        lastError = `${timestamp}: ${String(e)}`;
      }
    }
  }
  render(sensors, lastError);
}

const pollData = () => {
  tick(sensors);
  return setInterval(() => tick(sensors), 1000);
};

function clearOnQuit(): void {
  clearInterval(intervalId);
  console.log(`\x1b[?1049l\x1b[?25h`);
  Deno.exit(0);
}

console.log(`\x1b[?1049h\x1b[?25l`);
const intervalId = pollData();

Deno.addSignalListener("SIGINT", clearOnQuit);

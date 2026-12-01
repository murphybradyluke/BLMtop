# BLMtop

My first "self" guided project for Boot.dev. After installing Omarchy (Arch Linux) on my 2015 MacBook Pro, the usual fan daemon, mbpfan, couldn't find the fan on the newer kernel. It was replaced by Claude with a small custom script that drives the fan through the applesmc hwmon files. That script had a couple of hiccups (the fan sticking high at idle, and missing its start at boot), and I wanted an easy way to watch the CPU temperature and fan speed and see whether the fan was keeping up. Building BLMtop was a way to learn how Linux exposes those sensors and to have that view in a terminal. I then added a few extra sensors for practice (NVMe and battery temp). 

![BLMtop showing CPU, fan, NVMe and battery sparklines during a short burst of CPU load](docs/screenshot.png)

This project was written by hand with some hints, guidance, and reviews by Claude. It doesn't write the code.

## Where the numbers live

Linux exposes sensors as plain text files under `/sys/class/hwmon/hwmonN/`.
Each `hwmonN` folder has a file called `name`. The **text inside** that file
(e.g. `coretemp`) tells you which device the folder belongs to. It's not a subfolder.

```
/sys/class/hwmon/hwmon2/name         <- contains "coretemp"
/sys/class/hwmon/hwmon2/temp1_input  <- the temperature
```

| What             | Text in `name` | File (same folder)                   | Units                         |
| ---------------- | -------------- | ------------------------------------ | ----------------------------- |
| CPU package temp | `coretemp`     | `temp1_input` (label "Package id 0") | millidegrees C (63000 = 63°C) |
| Fan speed        | `applesmc`     | `fan1_input`                         | RPM                           |
| Fan maximum      | `applesmc`     | `fan1_max`                           | RPM (6199)                    |

The `N` in `hwmonN` can change between boots, so you have to look folders up by `name`
rather than hard-coding `hwmon5`.

Some possible future directions:

**Make it configurable**

- **Command-line flags.** `--interval 2`, `--width 60`, `--sensors cpu,fan`.
      (Hint: `Deno.args`, or `parseArgs` from `@std/cli`.) What happens with `--interval banana`?
- **`--help`.** Print usage and exit.
- **`--once` mode.** Print one compact line and exit, so the Omarchy bar could run it.

**Make it save and compare**

- **CSV logging.** `--log thermal.csv` appends a timestamped row each tick.
- **Replay.** `fanspark replay thermal.csv` draws sparklines from a saved log instead of live sensors.
      (Your `fetchData` / `sparkline` split pays off here.)
- **Compare runs.** Summarise two CSVs side by side, e.g. a fresh run against
      `~/thermal-baseline/before-2026-10-03-2116.csv`. Check that file's columns first.

**Make it solid**

- **Tests.** `deno test` for `sparkline()` (the edge cases you already found: clamping,
      `min === max`, `NaN`, empty array) and for the CSV parsing.
- **Fake sensors.** Let tests or a `--demo` flag use made-up readings, so it runs on a
      machine without `applesmc`. (Hint: pass the "read a sensor" function in, instead of calling
      `Deno.readTextFile` directly.)
- **Install it.** `deno compile` into a single `fanspark` binary and put it on your PATH.

For after the Linux version is finished:

- **macOS support.** macOS has no `/sys/class/hwmon`; the readings live in Apple's SMC.
      Ways in, easiest first:
      - `sudo powermetrics --samplers smc` (built in, Intel Macs): prints CPU die temp and fan RPM
        as text to parse. Needs `sudo`, and probably doesn't report fan max.
      - A third-party SMC tool (e.g. `smc` from smcFanControl): reads keys like `F0Ac` (fan speed)
        and `F0Mx` (fan max).
      - IOKit through Deno's FFI (`Deno.dlopen`): no dependencies or `sudo`, but a rabbit hole.

      Builds on step 19: once "a sensor" has a defined shape, macOS is a second real implementation.
      Things to figure out: picking Linux vs macOS (`Deno.build.os`), running an outside command
      (`Deno.Command` and its permission), and what to do when `sudo` is needed.

- **Fake sensor folder.** Make the `/sys/class/hwmon/` base path configurable (a flag or an
      environment variable), and add a folder to the repo laid out the same way (`hwmon0/name`
      containing `coretemp`, a `temp1_input` with a number, and so on). Then the real
      file-reading code runs on a machine with no sensors, without needing a VM, since VMs don't
      expose the host's sensors anyway. How could the numbers change over time so the sparkline
      moves? Different from step 19: this tests the real file reading, while passing a function in
      is simpler for unit tests.

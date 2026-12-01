# BLMtop

  My first "self" guided project for Boot.dev. After installing Omarchy (Arch Linux) on my 2015 MacBook Pro, the usual fan daemon, mbpfan, couldn't find the fan on the newer kernel. It was replaced by Claude with a small custom script that drives the fan through the applesmc hwmon files. That script had a couple of hiccups (the fan sticking high at idle, and missing its start at boot), and I wanted an easy way to watch the CPU temperature and fan speed and see whether the fan was keeping up. Building BLMtop was a way to learn how Linux exposes those sensors and to have that view in a terminal. I then added a few extra sensors for practice (NVMe and battery temp). 
  Programming the sparkline to update and represent the values once per second was a fun challenge. Getting the colour gradients to work for the values as well as the sparkline was another fun one.  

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
| NVMe temp        | `nvme`         | `temp1_input`                        | millidegrees C                |
| Battery temp     | `BAT0`         | `temp1_input`                        | millidegrees C                |

The `N` in `hwmonN` can change between boots, so you have to look folders up by `name`
rather than hard-coding `hwmon5`.

## How to run it

- requires Linux with hwmon sensors, and Deno
- run it with `deno task start` 
- the task command forces the project to run with the `--allow-all` flag - this is required as it reads files under /sys

## Some ideas for next direction

- command-line flags
- CSV logging and replay
- fake sensors for testing
- macOS support

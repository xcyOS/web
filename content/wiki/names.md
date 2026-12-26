---
title: The names
cat: start
say: What the short names mean, and which one belongs where.
---
What each name stands for, and where you meet it.

| Name | What it is | Where you meet it |
|---|---|---|
| **xcyOS** | the distribution | titles, prose, the boot menu |
| **xcyOS/oxcy** | the repository that holds all of it | links to the source |
| **xcyos** | the system, as machines write it | `ID=xcyos`, `/etc/xcyos`, `XCYOS_*` variables |
| **oxcyde** | the desktop as a whole, and the package that installs it | prose, xbps |
| **xcywm** | the compositor: windows, canvas, monitors | binary, `config.toml`, socket |
| **xcysh** | the shell: bar, launcher, settings, lock | binary, settings |
| **xcygreet** | the login screen | under greetd |
| **xcyfiles**, **xcyview**, **xcyplay**, **xcyshot** | the apps | the launcher |
| **oxcy** | the system tool | the terminal |
| **oxcy-base**, **oxcy-tuning** | base system, kernel tuning | xbps |
| **oxcy-defaults** | the defaults, and the service of the boot guard, `oxcy-guard` | xbps, runit |
| **linux-xcyos**, **linux-xcyos-zen** | the kernels | the boot menu |
| **xcy-noir** | the default theme | the theme list |

## Rules of thumb

* A name with **xcyos** is the system.
* `xcywm`, `xcysh`, `xcygreet` and the apps, such as `xcyshot`, are the programs of the desktop.
* **oxcy** is the system tool, and `oxcy` followed by a word is one of its commands: `oxcy update`.
* `oxcy-` in front of a word is a base package, and **oxcyde** is the package of the desktop.

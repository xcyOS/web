---
title: The names
cat: start
say: What the short names mean, and which one belongs where.
---
Everything here starts with the same two letters. This is what each name stands for.

| Name | What it is | Where you meet it |
|---|---|---|
| **xcyOS** | the distribution | titles, prose, the boot menu |
| **xcyOS** | the repository that holds all of it | links to the source |
| **xcyos** | the system, as machines write it | `ID=xcyos`, `/etc/xcyos`, `XCYOS_*` variables |
| **xcyde** | the desktop as a whole, and the package that installs it | prose, xbps |
| **xcywm** | the compositor: windows, canvas, monitors | binary, `config.toml`, socket |
| **xcysh** | the shell: bar, launcher, settings, lock | binary, settings |
| **xcygreet** | the login screen | under greetd |
| **xcyfiles**, **xcyview**, **xcyplay**, **xcyshot** | the apps | the launcher |
| **xcy** | the system tool | the terminal |
| **xcy-base**, **xcy-guard**, **xcy-tuning** | base system, boot guard, kernel tuning | xbps |
| **linux-xcyos**, **linux-xcyos-zen** | the kernels | the boot menu |
| **xcy-noir** | the default theme | the theme list |

## Rules of thumb

* A name with **kyz** is the system. A name with **xcy** is its desktop, a program or a package.
* `xcy` followed by a word is a command of the system tool: `xcy update`.
* `xcy` with a word attached is a program of the desktop: `xcyshot`.

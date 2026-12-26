---
title: xcyOS
cat: start
say: What xcyOS is, what it is made of, and where it stands today.
box: Base = Void Linux (glibc)
box: Init = runit
box: Packages = xbps, signed
box: Desktop = [[xcywm|xcywm]] and [[xcysh|xcysh]]
box: Kernel = Linux 7.3 with BORE
box: Default filesystem = btrfs with snapshots
box: Boot loader = Limine (GRUB optional)
box: Written in = Rust
box: Licence = GPL-3.0-or-later, MIT and BSD-2-Clause, by part
box: Status = early, before the first public image
---
**xcyOS** is a Linux distribution built on [Void Linux](https://voidlinux.org). It keeps what Void does well, which is libc, the init system, the toolchains and thousands of packages, and it owns the parts you see, boot and update with: the desktop, the login screen, the installer, the updater, the boot guard and two kernels. All of them are built from one repository and ship as one product.

> [!WARNING]
> Packages go to the **testing** channel first; the [repository page](/repo) says what is out. The first release, v0.1.0, is on **stable** too, and a small [install image](/download#image) is out as a first test. Do not install it on a machine you depend on.

## The parts

| Part | Name | What it is |
|---|---|---|
| Desktop | [[xcywm\|xcywm]] and [[xcysh\|xcysh]] | a compositor with an infinite canvas, and the shell drawn over it |
| Login | [[xcygreet\|xcygreet]] | the login screen, drawn by the desktop itself |
| Apps | [[apps\|xcyfiles, xcyview, xcyplay, xcyshot]] | files, pictures, media and screenshots |
| System tool | [[oxcy-manual\|oxcy]] | one command that installs, updates, checks and repairs the machine |
| Kernels | [[kernels\|linux-xcyos, linux-xcyos-zen]] | one portable build, one for Zen 4 and Zen 5 |
| Packages | [[releases\|the repository]] | a signed repository with two channels and a ledger |
| Installer | [[installer\|oxcy install]] | asks first, then installs, without a network from the full image |

## What is different

**One owner for every concern.** Night light, wallpaper, monitor layout, power: each has one part of the system that decides it, and no second one that fights it. The list is in [[owners]].

**No glue.** The compositor and the shell share typed messages from one workspace ([[xcywm-ipc]]). A change that touches both is one commit and one update.

**A tool without dependencies.** What an installed machine runs of `oxcy` links nothing but Rust's standard library.

**A way back.** On btrfs, every update is put between two snapshots, and a [[updates-and-rollback|boot guard]] goes back by itself after two failed boots.

**Reasons in writing.** Every decision is in the log, with what was rejected and why. This wiki has [an article for each](/wiki/categories#decisions).

## Where it comes from

xcyOS stands on other people's work: Void Linux, driftwm, neri, yami, smithay, and patches from CachyOS and Omarchy. The [lineage page](/lineage) says what came from where, and the [legal page](/legal) which licence covers which part. xcyOS is not affiliated with or endorsed by the Void Linux project.

## Where to go next

* Try it: [[getting-started]]
* Follow the machine from the power button to a window: [[architecture]]
* Learn what the short names mean: [[names]]
* See the desktop move: [the canvas](/desktop)
* See how this wiki works: [[about-this-wiki]]
* Read the numbers: [[numbers]]
* Compare it: [next to four others](/compare)

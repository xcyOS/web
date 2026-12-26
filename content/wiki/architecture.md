---
title: How the parts fit
cat: start
say: The way from the power button to a window, and which part is in charge at each step.
box: Boot loader = Limine
box: Init = runit
box: Login = greetd with [[xcygreet|xcygreet]]
box: Compositor = [[xcywm|xcywm]]
box: Shell = [[xcysh|xcysh]]
---
xcyOS is a stack of small parts with one rule: every concern has one owner. This article follows the machine from the power button to a window and says who is in charge at each step. The [stack page](/stack) shows how finished each layer is.

## Power button to login

1. **Firmware** starts Limine, on UEFI or BIOS.
2. **Limine** shows one menu: the kernels, the snapshots and the rescue entry. `oxcy boot` writes that menu from what is installed.
3. **The kernel** starts with the policy in [[kernel-policy]].
4. **The boot guard** counts this boot before anything else can fail ([[updates-and-rollback]]).
5. **runit** starts the services in three stages. The list is in [[defaults]].
6. **greetd** opens xcygreet, the login screen.

The [boot page](/boot) lets you go through this step by step.

## Login to desktop

1. **The session** starts xcywm with the right environment ([[session]]).
2. **xcywm** opens the canvas. It owns windows, monitors, input, night light and wallpaper.
3. **xcysh** connects to it over a socket ([[xcywm-ipc]]) and draws the bar, the dock and everything else that is not a window.

The two are separate programs, so a crash of the shell takes no window with it.

## The tool underneath

`oxcy` is not a daemon. It runs when you or the desktop call it, and ends. The settings window of the desktop calls the same commands you can type, over the protocol in [[shell-protocol]].

## From source to disk

1. A commit changes a template or a crate in the tree ([[tree-layout]]).
2. The [[gates]] have to pass on the machine of whoever made the change.
3. Packages are built once, signed, and published to **testing** ([[releases]]).
4. [[lab|The lab]] installs, breaks and repairs them in virtual machines.
5. The same files, unchanged, are promoted to **stable**.
6. [[image-builder|The image builder]] puts the packages on a medium that installs without a network.

## Where the code is

Two Rust workspaces hold everything: the tool and the desktop. [[crates]] lists each crate with what it does and what it uses, [[rust-tiers]] says which parts are not Rust, and [[system-tool]] is the short tour of the tool. Whoever changes the shell starts with the [[shell-handbook]], the [[shell-design|design]] and the [[shell-quality|quality rules]]; whoever changes the compositor with its [[compositor-caveats|caveats]], the [[smithay-notes|notes on smithay]], [[compositor-profiling|profiling]] and [[compositor-multi-gpu|several GPUs]].

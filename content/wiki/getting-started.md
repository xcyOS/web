---
title: Getting started
cat: start
say: From a Void Linux system to the oxcyde desktop, and the first things to know on it.
box: Needs = x86-64, a Void Linux (glibc) system
box: Channel = testing
box: Image = a small one, to test
---
There are two ways to start. On an empty disk, the small [install image](/download#image) downloads the system while it installs; it is a first test and has run in virtual machines only. The way below starts from a Void Linux system you are willing to break. A virtual machine is a good place for either.

> [!WARNING]
> This is the testing channel. Keep a backup of anything you care about.

## 1. Add the repository

```sh
echo 'repository=https://github.com/xcyOS/pkgs/releases/download/testing' | sudo tee /etc/xbps.d/00-xcyos-testing.conf
sudo xbps-install -S
```

xbps asks whether you trust the key. The fingerprint has to be exactly this one:

```
5a:e3:66:17:05:de:e5:16:aa:27:3c:0b:56:4a:22:38
```

If it is anything else, answer no. What the key signs and how to check it by hand is on the [verify page](/verify).

> [!NOTE]
> What the channel holds now is on the [repository page](/repo).

## 2. Take what you want

Everything is an ordinary package, so you can start small. [[packages]] lists all of them.

| You want | Install |
|---|---|
| the desktop | `oxcyde` |
| a kernel for any 64-bit PC | `linux-xcyos` |
| a kernel for Zen 4 or Zen 5 | `linux-xcyos-zen` |
| the system tool | `oxcy` |

`oxcy adopt` goes the whole way: it turns a stock Void installation into xcyOS, and back. Read [its chapter in the manual](/wiki/oxcy-manual) first, and run it as root.

## 3. Look around

```sh
oxcy about      # this machine, and a copy with the private parts removed
oxcy doctor     # checks every layer and says what is wrong
oxcy help       # the command overview
```

`oxcy` commands that change the machine say so in the [[oxcy-commands]]; everything marked **read** is safe to try.

## 4. Learn the canvas

There are no workspaces. Windows lie on a plane without edges and the screen is a camera over it: move with three fingers, zoom with a pinch, and let windows snap to each other. [[keys-and-gestures]] has every binding, and the [simulation](/desktop) lets you try them in the browser.

Your own settings go into two files:

| File | For | Reference |
|---|---|---|
| `~/.config/xcywm/config.toml` | canvas, gestures, monitors, window rules | [[xcywm-config]] |
| the settings window | bar, dock, launcher, notifications, theme | [[xcysh-config]] |

## 5. Keep it healthy

```sh
sudo oxcy update     # snapshot, update, snapshot
oxcy rollback --list # the frozen releases you could go back to
```

What happens during an update, and what happens when one goes wrong, is told in [[updates-and-rollback]].

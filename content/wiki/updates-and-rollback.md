---
title: Updates and rollback
cat: start
say: What happens during an update, and the ways back when one goes wrong.
box: Command = `sudo oxcy update`
box: Undo = `oxcy rollback`
box: Needs = btrfs for snapshots
box: Guard = the service `oxcy-guard`, from [[packages|oxcy-defaults]]
---
An update on xcyOS is one command, and it is built so that a closed terminal, a power cut or a bad package does not leave you without a system. The [rollback page](/rollback) shows the same thing as pictures, and lets you break it.

## An update

```sh
sudo oxcy update            # the whole update
sudo oxcy update --check    # only say what would happen
oxcy update --stale         # what still runs on replaced code
```

1. **Before.** On btrfs, a snapshot of the system is taken.
2. **Packages.** xbps installs the new packages. The run is detached from the terminal, so closing the window does not stop it.
3. **After.** The boot entries are written from what is now installed, and a second snapshot is taken.
4. **If it stops halfway**, the next start picks the update up again with `sudo oxcy update --resume`.

Where packages come from is told in [[releases]]. Which channel the machine follows is `oxcy track`.

## The boot guard

The guard counts every boot from the first program in the initramfs on. A boot that reaches the desktop sets the count back to zero. After **two failed boots** in a row it stops trying the same thing and goes to the last snapshot that worked, or to the rescue kernel when there is none.

You do not have to do anything, and you do not need a working screen for it.

## Three ways back by hand

| When | What to do |
|---|---|
| the desktop starts, but something is worse than before | `sudo oxcy rollback`, with the number of a snapshot if it is not the last one |
| the system starts, but not the desktop | choose an older snapshot in the boot menu |
| the new kernel does not start | choose the other kernel in the boot menu |

A frozen release of the package set is a way back too. `oxcy rollback --list` shows them, `sudo oxcy rollback --to previous` goes one back, and `sudo oxcy track` keeps the machine on the one you name.

## Without btrfs

ext4 and xfs work, but they have no snapshots. The boot guard still falls back to the kept packages and the rescue kernel, and an update can still be resumed. Undoing one is then up to your backup.

## After a rollback

A rollback changes the system, not your files: `/home` is outside the snapshots. Tell us what broke, with the report from [[help]], so that it gets a gate.

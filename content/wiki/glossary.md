---
title: Glossary
cat: start
say: The words used on these pages, each in a sentence.
---
## The system

| Word | Meaning |
|---|---|
| **boot guard** | counts boots that fail and goes back to the last system that worked |
| **channel** | where a machine takes its packages from: testing or stable |
| **ledger** | the public record of every release and the hash of its index |
| **snapshot** | a frozen copy of the system, taken before and after an update |
| **rescue kernel** | a second kernel that is only started when the first one does not work |
| **adopt** | turning a stock Void system into xcyOS |
| **template** | the recipe a package is built from |
| **overlay** | our templates, laid over a fresh copy of Void's |
| **lock** | the file that fixes every input of a kernel build by its hash |
| **edition** | which set of packages an image carries |
| **lab** | the virtual machines that test an image |
| **incident** | the record of a failed run, with its likely cause |
| **playbook** | what to check when a step fails |
| **safety class** | what a command may do: read, local, root, outward or system |

## The canvas

| Word | Meaning |
|---|---|
| **canvas** | the plane without edges that windows lie on |
| **camera** | the part of the canvas a screen shows: a position and a zoom |
| **viewport** | what one monitor sees of the canvas; every monitor has its own |
| **cluster** | windows that snapped together and move as one |
| **bookmark** | a place on the canvas you can jump back to |
| **damage** | the part of the screen that changed and has to be drawn again |

## Words from outside

| Word | Meaning |
|---|---|
| **xbps** | Void's package manager |
| **runit** | Void's init system, which starts and watches services |
| **compositor** | the program that puts all windows into one picture |
| **BORE** | a change to the kernel's scheduler that favours programs you interact with |
| **sched_ext** | a kernel interface to load a scheduler while the system runs |
| **ThinLTO** | optimising the whole kernel at once instead of file by file |
| **btrfs** | the filesystem that makes snapshots cheap |
| **Limine** | the boot loader |
| **VRR** | a monitor that waits for the frame instead of the other way round |

## The shell

---
title: Getting help
cat: start
say: Find out what is wrong, collect what is needed, and report it.
box: First command = `oxcy doctor`
box: Report = `oxcy report`
box: Security = [[security-policy]]
---
Three questions, in this order: what does the machine say, does this wiki know it, and what do we need to fix it.

## Ask the machine

```sh
oxcy doctor             # checks every layer after a boot
oxcy doctor --fix       # applies the repairs that are safe and reversible
xcysh doctor           # the same for the desktop shell
oxcy verify             # compares what is installed with what should be
oxcy logs --boot        # the system log since the last boot
oxcy crash list         # programs that crashed, and kernel logs
```

`oxcy doctor --fix` never installs or removes a package.

## Search the wiki

Press <kbd>/</kbd> on any page of the wiki and type the words from the error message. [[known-failures]] lists messages with their cause and cure, and [[playbook]] says where each log is.

| Something is wrong with | Start at |
|---|---|
| an update or a boot | [[updates-and-rollback]] |
| the desktop, windows, monitors | [[xcywm-config]], [[window-rules]] |
| the bar, launcher or lock screen | [[xcysh-config]], [[xcysh-health]] |
| graphics drivers | `oxcy gpu status` and [[oxcy-manual]] |
| a kernel setting | [[defaults]], [[kernel-tuning]] |
| a game | [[xcysh-games]] |
| building packages or images | [[known-failures]] |

## Report it

```sh
oxcy report
```

This writes a tar with the logs that matter. Host names, addresses, serial numbers and IDs are removed before anything is written. Read it before you share it all the same.

<!--open-->
Then open an [issue on GitHub](https://github.com/xcyOS/xcyOS/issues) and say what you did, what you expected and what happened. A security problem does not belong there: [[security-policy]] says where to send it.
<!--closed-->
There is no public tracker yet, because nothing is published. Keep the report: it says what you did, what you expected and what happened, and the tracker will ask for exactly that.
<!--end-->

> [!TIP]
> The most useful report says when it last worked. `oxcy pkg history` shows what changed since then.

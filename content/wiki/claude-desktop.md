---
title: Claude Desktop
cat: packages
say: The package that builds Anthropic's Claude Desktop on your own machine.
box: Package = `claude-desktop-xcyos`
box: Update = `claude-desktop-update`
box: Leave it out = `oxcy install --no-claude-desktop`
box: Licence = the builder MIT, the program Anthropic's own
---
Claude Desktop is proprietary software of Anthropic. No package, image or repository of ours carries it. What we ship is a builder: it downloads the program from Anthropic onto your machine, checks Anthropic's signature and the SHA-256 of the file, and packs the unchanged files as a normal xbps package. The installer sets it up unless you say no. This project is not affiliated with or endorsed by Anthropic.

```sh
oxcy pkg add claude-desktop-xcyos   # the builder
claude-desktop-update              # a new release, when there is one
```

The builder needs x86_64 with glibc and about 1 GB of free disk space while it works. Cowork runs in a virtual machine of its own, so it is only installed on a CPU with VT-x or AMD-V.

Its source, its manual and its troubleshooting guide are in [xcyOS/apps](https://github.com/xcyOS/apps/tree/main/claude-desktop). It began as [Claude-Desktop-Void-Linux](https://github.com/soubarnak/Claude-Desktop-Void-Linux) by Bongbetic, under the MIT licence.

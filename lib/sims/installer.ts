// 10 / install: the screens of `oxcy install --guided`, played as frames of HTML into the monitor.
import { RM, gate, sleep, whenVisible } from "../dom";

const STEPS = ["welcome", "keyboard", "hardware", "login shell", "disk", "strategy", "layout", "account", "encryption", "review", "install", "done"];

export function startInstaller(el: HTMLElement) {
  const { hold, dispose } = gate(el);
  const steps = STEPS;
  let token = 0, started = false;
  function frame(i: number, main: string) {
    el.innerHTML = `<div class=tui-side>${steps.map((s, k) => `<div class="${k < i ? "done" : k === i ? "act" : "todo"}">${s}</div>`).join("")}</div>
      <div class=tui-main>${main}<div class=tui-foot><span>OXCY INSTALL · ${i + 1}/${steps.length}</span><span>↑↓ move · ENTER select · ESC back</span></div></div>`;
  }
  const opts = (title: string, list: string[], sel: number, note = "") => `<b class=th>${title}</b>${list.map((o, k) => `<div class="opt${k === sel ? " sel" : ""}">${k === sel ? "▸ " : "  "}${o}</div>`).join("")}${note ? `<div class=log>${note}</div>` : ""}`;
  async function play() {
    const my = ++token; const ok = () => my === token; const w = (ms: number) => sleep(RM ? 0 : ms).then(hold);
    frame(0, `<b class=th>Install xcyOS</b><div class=row><span>live session</span><b>oxcyde · 2560×1440</b></div><div class=row><span>hypervisor</span><b>kvm · guest agent on</b></div><div class=row><span>repository</span><b>/oxcy/repo · signed · offline</b></div><div class=row><span>firmware</span><b>UEFI</b></div>`); await w(1400); if (!ok()) return;
    frame(1, opts("Keyboard layout", ["us", "us-intl", "de", "fr"], 0, "Sets the console keymap and the desktop layout.")); await w(900); if (!ok()) return;
    frame(2, `<b class=th>Hardware</b><div class=row><span>cpu</span><b>AMD Ryzen · every Zen 4 flag</b></div><div class=row><span>kernel</span><b>linux-xcyos-zen · portable as fallback</b></div><div class=row><span>gpu</span><b>amdgpu · mesa-vulkan-radeon</b></div><div class=log>Picked from the CPU's own flags, never its name. Change it with --kernel.</div>`); await w(1300); if (!ok()) return;
    frame(3, opts("Login shell", ["Bash", "Zsh", "Fish"], 2, "The shell your terminals open.")); await w(900); if (!ok()) return;
    for (const s of [0, 1, 0]) { frame(4, opts("Target disk", ["nvme0n1  1.8 TiB  Samsung 990 PRO", "sda      476 GiB  Crucial MX500"], s, "Everything after this applies to it.")); await w(500); if (!ok()) return; }
    for (const s of [1, 2, 0]) { frame(5, opts("Disk strategy", ["Erase the whole disk", "Install alongside", "Shrink a partition"], s, "Nothing is erased until you confirm.")); await w(520); if (!ok()) return; }
    frame(6, opts("Disk layout", ["btrfs · snapshots · @ @home @snapshots @log @cache", "ext4", "xfs"], 0, "boot loader limine · swap: zram only")); await w(1000); if (!ok()) return;
    frame(7, `<b class=th>Administrator account</b><div class=row><span>name</span><b>void</b></div><div class=row><span>administrator tool</span><b>sudo</b></div><div class=row><span>login shell</span><b>bash</b></div>`); await w(1000); if (!ok()) return;
    frame(8, opts("Disk encryption", ["LUKS2", "none"], 0, "You type its passphrase at every boot.")); await w(1000); if (!ok()) return;
    frame(9, `<b class=th>Review</b><div class=row><span>desktop</span><b>oxcyde · xcygreet</b></div><div class=row><span>disk</span><b>nvme0n1 · whole disk · LUKS2 · btrfs</b></div><div class=row><span>boot</span><b>limine · UEFI</b></div><div class=log>Last safe point, nothing written yet.</div>`); await w(1300); if (!ok()) return;
    const L = ["partition: gpt · esp + root", "filesystems: luks2 (argon2id) · mkfs.btrfs", "filesystems: subvol @ @home @snapshots @log @cache", "mount: /mnt · /mnt/boot", "packages: xbps-install -R /oxcy/repo · offline", "packages: signatures checked against the image's keys", "configure: services, users, snapper, zram", "configure: oxcy gpu plan · zen kernel default entry", "bootloader: limine bios + uefi", "bootloader: menu with fallback and snapshots"];
    for (let p = 0; p <= 100; p += 2) {
      const n = Math.floor((p / 100) * L.length);
      frame(10, `<b class=th>Installing xcyOS</b><div class=row><span>progress</span><b>${p}%</b></div><div class=bar><i style="width:${p}%"></i></div><div class=log>${L.slice(Math.max(0, n - 6), n).map((l) => "› " + l).join("\n")}</div>`);
      await w(90); if (!ok()) return;
    }
    frame(11, `<b class=th>xcyOS is installed.</b><div class=row><span>boot loader</span><b>limine · fallback · snapshots</b></div><div class=row><span>updates</span><b>sudo oxcy update · signed · snapshotted</b></div><div class=row><span>next</span><b>power off · remove the medium</b></div><div class=log>  failed boots start the last good snapshot</div>`);
  }
  const unsee = whenVisible(el, () => { if (!started) { started = true; void play(); } });
  return { play, dispose: () => { token++; dispose(); unsee(); } };
}

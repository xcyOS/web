// 01 / boot: the Limine menu, then the kernel log, then runit stage 1 and 2, typed into a <pre>.
// The text is written as HTML in one assignment per line; while the terminal is off screen the
// sim waits, so it never rewrites DOM nobody can see.
import { RM, gap, gate, sleep, whenVisible } from "../dom";

const menu = (sel: number) => [
  `<span class=hd>  xcyOS · Limine</span>`, "",
  ...["linux 7.3.10-xcyos-zen_1", "linux 7.3.10-xcyos-zen_1 (fallback)", "linux 7.3.10-xcyos_1", "linux 6.12 (rescue)", "Snapshots ▸"].map((s, i) => (i === sel ? `<span class=sel>  ▸ ${s.padEnd(42)}</span>` : `    ${s}`)),
  "", `<span class=dm>  ↑↓ select · enter boot · e edit · auto in 3s</span>`];
const LINES: readonly (readonly [string, number])[] = [
  ["[    0.000000] Linux version 7.3.10-xcyos-zen_1 (clang, lld) #1 SMP PREEMPT", 18],
  ["[    0.000000] Command line: root=UUID=7f3e… rw rootflags=subvol=@ rcu_nocbs=all audit=0 … quiet splash", 18],
  ["[    0.031337] sched: BORE (Burst-Oriented Response Enhancer) enabled", 18],
  ["[    0.402118] btrfs: device fsid 7f3e… devid 1 transid 4412 /dev/nvme0n1p2", 18],
  ["[    0.611904] amd-pstate: driver amd-pstate-epp, status active", 60],
  ["<span class=dm>dracut: oxcy boot guard · this boot is counted until the desktop confirms it</span>", 80],
  ["", 10],
  ["<span class=hd>runit: stage 1</span>", 80],
  ["  mounting pseudo-filesystems ............................. <span class=ok>ok</span>", 40],
  ["  udevd: coldplug ......................................... <span class=ok>ok</span>", 40],
  ["  oxcy gpu policy: nouveau or nvidia, before drivers load ... <span class=ok>ok</span>", 40],
  ["  btrfs subvolumes @ @home @snapshots @log @cache ......... <span class=ok>ok</span>", 40],
  ["  firewall: nftables rules loaded ......................... <span class=ok>ok</span>", 40],
  ["  hwclock, sysctl, swap ................................... <span class=ok>ok</span>", 40],
  ["<span class=hd>runit: stage 2</span>", 80],
  ["  [<span class=ok>run</span>] dbus  polkitd  NetworkManager  chronyd  turnstiled", 50],
  ["  [<span class=ok>run</span>] socklog-unix  nanoklogd  nftables  bluetoothd", 50],
  ["  [<span class=ok>run</span>] oxcy-zram  oxcy-firstboot  elogind  greetd", 50],
  ["  [<span class=wn>vm </span>] qemu-ga enabled (hypervisor=kvm) · spice-vdagent enabled", 50],
  ["", 10],
  ["<span class=dm>zram0: 50% of RAM · zstd · swap priority 100 · sched: BORE</span>", 120],
  ["", 10],
  ["  <span class=hd>xcyOS</span> · greetd · xcygreet draws the login screen", 30],
  ["  password: <span class=c>█</span>", 0],
];

export function startBoot(el: HTMLElement) {
  const { hold, dispose } = gate(el);
  let token = 0, started = false;
  async function play() {
    const my = ++token;
    for (let s = 0; s < 3; s++) { el.innerHTML = gap(menu(s === 2 ? 0 : s % 2).join("\n")); await sleep(500); if (my !== token) return; }
    el.innerHTML = gap(menu(0).join("\n")); await sleep(500);
    let out = "";
    for (const [l, ms] of LINES) {
      if (my !== token) return;
      out += l + "\n"; el.innerHTML = gap(out); await sleep(RM ? 0 : ms + Math.random() * 60); await hold();
    }
  }
  const unsee = whenVisible(el, () => { if (!started) { started = true; void play(); } });
  return { play, dispose: () => { token++; dispose(); unsee(); } };
}

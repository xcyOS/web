import Link from "next/link";
import type { ReactNode } from "react";
import { Instrument } from "@/components/instrument";
import { Card, Html, Page, Sub, rich, table } from "@/components/kit";
import { Boot as Sim } from "@/components/sections/sims";
import { built, facts, mb, num } from "@/lib/facts";
import { blob, tree } from "@/lib/tree";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/boot");
const WHY: Record<string, string> = {
  dbus: "the message bus", polkitd: "who may do what, from gate.toml", NetworkManager: "wired and Wi-Fi", "oxcy-zram": "compressed swap in RAM", "oxcy-firstboot": "one-time setup, then nothing", "oxcy-guard": "counts the boot, confirms it, goes back if it must",
  "oxcy-backlight": "brightness kept across reboots", "oxcy-snapper-cleanup": "old snapshots go, after a confirmed boot only", "oxcy-greeter-guard": "a greeter that cannot show twice hands over to the text one", "oxcy-power": "power policy", "oxcy-maint": "weekly trim, monthly scrub on AC power",
  nanoklogd: "the kernel's log", turnstiled: "user services", nftables: "the firewall", "power-profiles-daemon": "the profile switch", sshd: "remote login", "oxcy-gate": "the native authority, instead of polkitd",
};
const always = facts.services.filter((s) => s.on === "every boot").length;

const pkg = (name: string) => built.testing.packages.find((p) => p.name === name)!;
const kernels = [pkg("linux-xcyos"), pkg("linux-xcyos-zen")];
const hz = facts.policy.flatMap((g) => g.items).find((i) => /^HZ_\d+$/.test(i.s) && i.v === "y")!.s.slice(3);
const tel = (rows: readonly (readonly [string, ReactNode])[]) => <dl className="tel">{rows.map(([k, v]) => <div key={k} className="tel-r"><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

/** what the guard does with each boot */
function Guard() {
  const box = (x: number, y: number, w: number, cls: string, a: string, b: string) => <g><rect className={cls} x={x} y={y} width={w} height="50" /><text className="hi" x={x + 12} y={y + 21}>{a}</text><text x={x + 12} y={y + 38}>{b}</text></g>;
  return (
    <svg className="dia" viewBox="0 0 820 300" role="img" aria-label="Each boot is counted in the initramfs. A desktop or ten minutes of uptime confirms it and the count returns to zero. A second boot that was never confirmed sends the machine back: to the newest snapshot from before the update, else to the previous packages, else to the rescue kernel.">
      <path className="ln" d="M200 75H290M510 75H600M400 100V160M400 185H180V215M400 185V215M400 185H640V215" />
      <path className="lm" d="M700 50C700 12 110 12 110 50" /><text x="350" y="16" className="mi">count back to zero</text>
      {box(20, 50, 180, "bx", "initramfs", "count this boot")}
      {box(290, 50, 220, "bx", "is the desktop up?", "or ten minutes of uptime")}
      {box(600, 50, 200, "bm", "confirmed", "this state is good")}
      <text x="530" y="66">yes</text><text x="410" y="134">not before the next boot</text>
      <text x="410" y="178" className="am">second unconfirmed boot</text>
      {box(60, 215, 240, "ba", "1 · snapshot", "newest from before the update")}
      {box(320, 215, 210, "ba", "2 · previous packages", "kept offline by the update")}
      {box(550, 215, 230, "ba", "3 · rescue kernel", "Void's own, gcc-built")}
    </svg>
  );
}

export default function Boot() {
  return (
    <Page path="/boot" facts={[["firmware", "BIOS + UEFI"], ["runit stages", 3], ["services", facts.services.length], ["at every boot", always], ["ways back", 3], ["boot crate, lines", num(facts.crates.find((c) => c.name === "oxcy-boot")!.n)]]}
      jump={[["sim", "watch it"], ["timeline", "timeline"], ["menu", "the menu"], ["guard", "the guard"], ["cmdline", "command line"], ["services", "services"]]}>
      <Sub id="sim">Watch it start</Sub>
      <Sim />

      <Sub id="timeline" note="step through it">Seven stages</Sub>
      <Instrument what="the seven stages" left="from power on to the desktop" right={<span>every count from the repository</span>} stages={[
        { name: "firmware", box: "BIOS+UEFI", figure: "2", unit: "kinds of firmware, one loader", title: "The machine finds the loader", body: <><p>BIOS or UEFI, 32-bit UEFI too. The loader also lies at the fallback path, for firmware that forgets its entries.</p>{tel([["also at", "\\EFI\\BOOT"], ["loader", "Limine"]])}</> },
        { name: "limine", box: "one menu", figure: String(kernels.length + 1), unit: "kernels it can offer", title: "One menu, written from what is installed", body: <><p>Nobody edits it by hand. Every installed kernel gets an entry and a fallback, and the snapshots are listed too.</p>{tel([...kernels.map((k) => [k.name, mb(k.size)] as const), ["linux6.12", "Void's own, the rescue entry"], ["written to", "limine.conf"]])}</> },
        { name: "kernel", box: `${hz} Hz`, figure: hz, unit: "ticks a second", title: "The kernel your CPU can run", body: <><p>The Zen build where the CPU has the flags, the portable one everywhere else. Both come from one recipe.</p>{tel([["version", kernels[0].ver], ["scheduler", "BORE"], ["initramfs", "zstd, with the guard inside"]])}</> },
        { name: "guard", box: "+1", figure: "+1", unit: "to a count kept across boots", title: "The boot is counted before the root is mounted", body: <><p>A desktop, or ten minutes of uptime, sets the count back to zero. A second boot that was never confirmed sends the machine back to its last good state.</p>{tel([["lives in", "a dracut module"], ["ways back", "snapshot, previous packages, rescue kernel"]])}</> },
        { name: "stage 1", box: `${facts.sysctl.length} values`, figure: String(facts.sysctl.length), unit: "kernel values set", title: "Devices, disks and the firewall", body: <><p>The GPU policy comes first, before any driver loads. Then udev, the mounts, the firewall and the kernel values.</p>{tel([["script", "/etc/runit/1"], ["read them", <Link key="t" className="ul" href="/tuning">each with its reason</Link>]])}</> },
        { name: "stage 2", box: `${always} start`, figure: String(always), unit: `of ${facts.services.length} services start at every boot`, title: "Everything at once, each one supervised", body: <p className="svc">{facts.services.toSorted((a, b) => Number(b.on === "every boot") - Number(a.on === "every boot")).map((s) => <i key={s.n} className={s.on === "every boot" ? "on" : undefined}>{s.n}</i>)}</p> },
        { name: "login", box: mb(pkg("xcygreet").size), figure: mb(pkg("xcygreet").size), unit: "the login screen, as a package", title: "Your name, then your desktop", body: <><p>greetd starts xcygreet in a xcywm of its own. After the password, xcywm and xcysh start for you, and the boot counts as good.</p>{tel([["started by", "greetd"], ["then", `xcywm ${mb(pkg("xcywm").size)} · xcysh ${mb(pkg("xcysh").size)}`]])}</> },
      ]} />

      <Sub id="menu" note={<a className="ul" href={tree("tools/crates/oxcy-boot/src")}>oxcy-boot</a>}>The menu is a function of what is installed</Sub>
      <div className="tune">
        <Card sig="LIMINE.CONF // AS WRITTEN" k="example">
          <Html className="pre" html={`<b>xcyOS · Limine</b>\n\n<b>▸ linux 7.3.10-xcyos-zen_4</b>          <i>default</i>\n  linux 7.3.10-xcyos-zen_4 (fallback)\n  linux 7.3.10-xcyos_4\n  linux 7.3.10-xcyos_4 (fallback)\n  <u>linux 6.12 (rescue)</u>                  <i>listed last</i>\n  Snapshots ▸                          <i>from snapper</i>`} />
          <p className="desc">Fallback entries leave out <code>quiet splash</code>. GRUB users get the same choices from the same data.</p>
        </Card>
        <Card sig="OXCY BOOT UPDATE" k="safe at every step">
          <ul className="fl">
            <li>a kernel file no package owns, no snapshot needs and nobody is running is removed</li>
            <li>the order is the menu, then the loader, then the removals</li>
            <li>each file is written aside, flushed, and renamed over the old one</li>
            <li>it never removes the last kernel, another system&apos;s kernel or anything in <code>EFI/</code></li>
            <li>a test cuts the plan after every step and checks that the menu names only files that exist</li>
          </ul>
          <div className="eco-links"><a className="btn" href={blob("docs/xcyos/OXCY.md")}>how it is specified</a></div>
        </Card>
      </div>

      <Sub id="guard">A boot counts as good when you can use it</Sub>
      <Card>
        <Guard />
        <p className="desc" style={{ marginTop: 12 }}>The guard changes nothing on a healthy machine: it adds one to a counter in the initramfs and sets it back once the desktop is up. The idea of a boot that has to be confirmed is not ours alone; Ryoku has one too. <a className="ul" href="/rollback">What each way back does</a>.</p>
      </Card>

      <Sub id="cmdline">The command line comes from snippets</Sub>
      <div className="tune">
        <Card sig="WHO WRITES WHICH WORD" k="oxcy boot cmdline --explain">
          <Html html={table(["file", "holds"], [["/etc/xcyos/kernel-cmdline", rich("the words only the installer knows: `root=`, `rootflags=`, `rd.luks.uuid=`, `resume=`")], ["/usr/lib/xcyos/cmdline.d/*.conf", "what packages ask for"], ["/etc/xcyos/cmdline.d/*.conf", "what you ask for; a file of the same name replaces the shipped one, an empty one masks it"]])} />
        </Card>
        <Card sig="SHIPPED SNIPPETS" k="each one can be masked">
          <dl className="tel cl">
            <dt><a href={blob("system/srcpkgs/oxcy-defaults/files/cmdline-40-xcyos-rcu.conf")}>rcu_nocbs=all</a></dt><dd>RCU callbacks run in kernel threads, not on the CPU that happens to draw the desktop</dd>
            <dt><a href={blob("system/srcpkgs/oxcy-defaults/files/cmdline-40-xcyos-no-audit.conf")}>audit=0</a></dt><dd>no audit daemon runs, so the per-syscall hooks are off; AppArmor turns them back on</dd>
          </dl>
          <p className="hint">a snippet may not touch root, LUKS or resume: such a word is refused with a note</p>
        </Card>
      </div>

      <Sub id="services" note={<a className="ul" href={blob("tools/crates/oxcy-distro/src/distro.rs")}>distro.rs</a>}>What runs after that</Sub>
      <Card>
        <Html html={table(["service", "starts", "why it is here"], facts.services.map((s) => [s.n, `<span class="${s.on === "every boot" ? "ok" : ""}">${s.on}</span>`, rich(s.w || WHY[s.n] || "")]))} />
      </Card>
    </Page>
  );
}

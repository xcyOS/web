import Link from "next/link";
import type { ReactNode } from "react";
import { Fx } from "@/components/fx";
import { Bars, Card, Cmd, Html, Layers, Split, Sub, esc, treemap } from "@/components/kit";
import { LatestCommits } from "@/components/live";
import { Channels } from "@/components/packages";
import { PageEffects } from "@/components/page-effects";
import { Cta } from "@/components/sections/cta";
import { Faq } from "@/components/sections/faq";
import { Brief, Hero, Ticker } from "@/components/sections/hero";
import { Desktop } from "@/components/sections/sims";
import { Trace } from "@/components/trace";
import { COMMANDS } from "@/lib/data/commands";
import { COMPARE, COMPARE_HEAD } from "@/lib/data/compare";
import { MIRRORS } from "@/lib/data/mirrors";
import { ROADMAP } from "@/lib/data/roadmap";
import { built, facts, mb, num, toolCrates, later } from "@/lib/facts";
import { Waits } from "@/components/file";
import { ADDRESS, KEY_FP, OPEN, PUBLISHED, REPOSITORY_LINE } from "@/lib/links";
import { pageAt } from "@/lib/pages";

const PROMISES: readonly (readonly [string, string, string, string])[] = [
  ["∅", "One product", "Desktop, tool, kernel recipe, packages and image builder in one tree, one version.", "/manifesto"],
  ["◇", "A canvas, not workspaces", "Windows keep their size on an endless plane; the screen is a camera over it.", "/desktop"],
  ["↺", "A way back", "Two failed boots and the machine returns to the last good state by itself.", "/rollback"],
  ["⚙", "Two kernels", "One recipe, one portable build, one for Zen 4 and Zen 5, every input pinned.", "/kernel"],
  ["▣", "One tool", "What builds the system also installs, updates, checks and rolls it back.", "/oxcy"],
  ["✓", "Signed delivery", "One key, one updater, the same files from testing to stable.", "/repo"],
];

/** a section of the site in one card: its essence here, the rest behind its link */
function Part({ to, id, wide, k, text, children }: { to: string; id?: string; wide?: boolean; k?: ReactNode; text: string; children?: ReactNode }) {
  const page = pageAt(to);
  return (
    <div className={`card fx rv${wide ? " w2" : ""}`} id={id ?? to.slice(1)}><Fx />
      <div className="hm-h"><h3><Link href={to}>{page.name}</Link></h3><span>{k ?? page.hint}</span></div>
      <p className="desc">{text}</p>
      {children}
      <Link className="hm-more" href={to}>{page.hint} →</Link>
    </div>
  );
}

/** the front page: every section in short. The long version of each is a page of its own. */
export default function Home() {
  const t = built.testing, size = (re: RegExp) => t.packages.filter((p) => re.test(p.name)).reduce((a, p) => a + p.size, 0);
  const kinds = ["read", "local", "root", "outward", "system"].map((k, i) => [k, facts.commands.filter((c) => c.k === k).length, `c-${"acbde"[i]}`] as const);
  const areas = [...new Set(facts.gates.map((g) => g.area))].map((a) => [a, "", facts.gates.filter((g) => g.area === a).length] as const).sort((a, b) => b[2] - a[2]).slice(0, 6);
  return (
    <main className="wrap">
      <Hero />
      <Ticker />
      <Brief />
      <div className="prom" id="manifesto">{PROMISES.map(([g, title, text, to]) => <Link key={title} href={to}><i aria-hidden="true">{g}</i><b>{title}</b><span>{text}</span></Link>)}</div>

      <Sub id="trace" note={PUBLISHED ? "every figure from the signed index" : "every figure from an earlier build"}>Follow one package</Sub>
      <Trace initial={t} fingerprint={KEY_FP} repository={ADDRESS} />

      <Sub id="desktop" note={<Link className="ul" href="/desktop">gestures, options, bindings</Link>}>Try the desktop</Sub>
      <Desktop />

      <Sub id="get" note={PUBLISHED ? "live from the repository" : "the first publish is still to come"}>Get it</Sub>
      <div className="hm">
        <Part to="/download" text={PUBLISHED ? "Signed packages are on the testing channel today. So is a first small install image, tested in virtual machines only." : "The lab builds every package of this tree; their first publish is still to come. The installer images come after them."}>
          <Channels initial={t} later={later} />
        </Part>
        <Part to="/repo" text="One line makes a Void system read our packages. xbps shows the key once and checks every file after that.">
          <Cmd label="add the repository line">{`echo '${REPOSITORY_LINE}' | sudo tee /etc/xbps.d/00-xcyos-testing.conf`}</Cmd>
          <Cmd label="read the index">sudo xbps-install -S</Cmd>
          <Waits>works from the first publish on</Waits>
        </Part>
        <Part to="/git" wide k={`${num(facts.tree.files)} files, ${num(facts.tree.lines)} lines`} text={OPEN ? "Everything is in one public repository. Read the code, follow the commits and open any diff right here." : "Everything is in one repository. It is not open yet, but you can read a good part of it right here."}>
          <div className="hm-2"><LatestCommits initial={built.commits} count={7} /><Html html={treemap(facts.tree.dirs, 560, 210, () => "/git#shape")} /></div>
        </Part>
        <Part to="/install" text="Every question first, any of them again, nothing written before you type YES. Then one install, from the medium or over the network.">
          <ol className="chips">{facts.steps.map((s, i) => <li key={s.k}><i>{i + 1}</i>{s.t.toLowerCase()}</li>)}</ol>
        </Part>
        <Part to="/mirrors" text="Void's packages come from Void's mirrors, asked every few minutes whether they are up, fast and fresh.">
          <Split parts={[["europe", MIRRORS.filter((m) => m[3] === "europe").length, "c-a"], ["asia", MIRRORS.filter((m) => m[3] === "asia").length, "c-b"], ["americas", MIRRORS.filter((m) => m[3] === "americas").length, "c-c"], ["world", MIRRORS.filter((m) => m[3] === "world").length, "c-d"], ["oceania", 1, "c-e"]]} />
        </Part>
      </div>

      <Sub id="system">The system</Sub>
      <div className="hm">
        <Part to="/stack" wide text="What this tree owns, and what it stands on.">
          <Layers rows={[["oxcyde", "compositor, shell, apps and login over one typed protocol", "ours", "ours"], ["oxcy", "install, update, verify, roll back, tune", "ours", "ours"], ["kernels", "our recipe over Linux, the CachyOS patch set and BORE", "both", "both"], ["Void", "runit, xbps, glibc, Mesa and the rest, as they come", "Void's", "base"]]} />
        </Part>
        <Part to="/oxcyde" id="oxcyde" text="Compositor and shell from one workspace, one version, one renderer. No toolkit, no second session behind it.">
          <Bars rows={[["xcywm", "compositor", 20.1, "20.1 MB"], ["xcysh", "bar to settings", 15.5, "15.5 MB"], ["xcyfiles", "files", 8.1, "8.1 MB"], ["xcygreet", "login", 3.5, "3.5 MB"]]} />
        </Part>
        <Part to="/kernel" text="Linux 7.3.10 with BORE at 1000 Hz, Clang ThinLTO and -O3. The installer reads the CPU's flags and picks the build.">
          <dl className="tel"><dt>portable</dt><dd>any x86-64 machine · {mb(size(/^linux-xcyos$/))}</dd><dt>zen</dt><dd>-march=znver4 -mtune=znver5 · {mb(size(/^linux-xcyos-zen$/))}</dd><dt>rescue</dt><dd>Void&apos;s own linux6.12 stays in the menu</dd><dt>pinned</dt><dd>every source and patch by SHA-256</dd></dl>
        </Part>
        <Part to="/boot" text="One menu for BIOS and UEFI, three runit stages, and a guard that counts every boot from the initramfs on.">
          <ol className="line"><li><b>limine</b>8 entries</li><li><b>initramfs</b>the guard counts</li><li><b>runit 1</b>mounts, devices</li><li><b>runit 2</b>services</li><li><b>greetd</b>xcygreet</li><li><b>oxcyde</b>your desktop</li></ol>
        </Part>
        <Part to="/rollback" text="Every update is bracketed by snapshots. When a machine fails twice to reach the desktop, it goes back by itself.">
          <ol className="line"><li><b>lane 1</b>the last good snapshot</li><li><b>lane 2</b>the packages the update replaced</li><li><b>lane 3</b>the rescue kernel</li></ol>
        </Part>
        <Part to="/tuning" k={`${facts.sysctl.length} kernel values, each with its reason`} text="What the defaults set for memory, disks and network, and why each value is what it is.">
          <ul className="phases">{facts.sysctl.filter((s) => /swappiness|vfs_cache|congestion|qdisc|sched_auto|split_lock|dirty_/.test(s.k)).slice(0, 7).map((s) => <li key={s.k}><b>{s.k}</b><span>{s.v}</span></li>)}</ul>
        </Part>
        <Part to="/ships" text="Every package on the disk is on a list, with the reason it is there.">
          <div className="mfx">{facts.image.slice(0, 14).map((g) => <span key={g.g}>{g.g.toLowerCase().replace(/ \(.*\)/, "")} · {g.p.length}</span>)}</div>
        </Part>
        <Part to="/oxcy" text={`${toolCrates.length} crates of Rust that link nothing but the standard library where it is installed. Each command says how far it can reach.`}>
          <Split parts={kinds} />
          <ul className="phases" style={{ marginTop: 12 }}>{COMMANDS.slice(0, 5).map(([c, w]) => <li key={c}><b>oxcy {c}</b><span>{w}</span></li>)}</ul>
        </Part>
        <Part to="/verify" text={OPEN ? "No hosted CI to trust. Every fixed bug left a gate, and you can run all of them yourself." : "No hosted CI to trust. Every fixed bug left a gate, and all of them run before a release."}>
          <Bars rows={areas.map(([a, b, n]) => [a, b, n, String(n)])} />
        </Part>
      </div>

      <Sub id="compare" note={<Link className="ul" href="/compare">the long version, with sources</Link>}>Next to the others</Sub>
      <Card>
        <Html className="scr" html={`<table class="cmp cmp-all cmp-short"><thead><tr><td></td>${COMPARE_HEAD.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${COMPARE.filter(([q]) => ["base", "compositor", "shell", "kernel", "a bad update"].includes(q)).map(([q, ...a]) => `<tr><th scope="row">${esc(q)}</th>${a.map((v, i) => `<td data-k="${esc(COMPARE_HEAD[i])}">${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>`} />
      </Card>

      <div className="hm" style={{ marginTop: 14 }}>
        <Part to="/roadmap" text="Six phases of six steps, each with the document or release that proves it.">
          <ol className="phases">{ROADMAP.map(([n, title, state, , steps]) => { const done = steps.filter((s) => s[0]).length; return <li key={n} className={state}><b>{title}</b><span>{done}/{steps.length}</span><div className="meter"><i data-w={Math.round((done / steps.length) * 100)} /></div></li>; })}</ol>
        </Part>
        <Part to="/lineage" text="Built on other people's work, and says so. What comes from where, and what it does here.">
          <dl className="tel"><dt>Void Linux</dt><dd>the base, runit, xbps, the build tools</dd><dt>driftwm</dt><dd>the canvas compositor xcywm is built on</dd><dt>neri, yami</dt><dd>the pixel shell xcysh is built on</dd><dt>Ryoku</dt><dd>the layout, the installer&apos;s flow, the boot guard&apos;s idea</dd><dt>CachyOS</dt><dd>the kernel tree and patches</dd></dl>
        </Part>
      </div>

      <Sub id="faq" note={<Link className="ul" href="/faq">all of them</Link>}>Questions</Sub>
      <Faq only={[2, 3, 5, 8]} />
      <div style={{ height: 14 }} />
      <Cta />
      <PageEffects />
    </main>
  );
}

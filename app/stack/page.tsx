import Link from "next/link";
import { PUBLISHED } from "@/lib/links";
import { Card, Html, Layers, Page, Split, Sub } from "@/components/kit";
import { templateList } from "@/components/lists";
import { Stack as Parts } from "@/components/sections/stack";
import { stackCount } from "@/lib/data/stack";
import { facts, num } from "@/lib/facts";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/stack");
const at = (p: string) => facts.crates.filter((c) => c.at.startsWith(p)).reduce((a, c) => a + c.n, 0);

export default function Stack() {
  return (
    <Page path="/stack" facts={[[PUBLISHED ? "parts on testing" : "parts built", stackCount("live")], ["in the tree", stackCount("dev")], ["still open", stackCount("plan")], ["templates", facts.templates.length], ["lines of Rust", num(facts.tree.rust)], ["packages from Void", "the rest"]]}
      jump={[["layers", "layers"], ["parts", "every part"], ["lines", "where the code is"], ["templates", "templates"]]}>
      <Sub id="layers" note="top to bottom, the way a frame or a key press travels">The layers</Sub>
      <Card>
        <Layers rows={[
          ["apps", <>files, view, play, shot; kitty, and whatever you install</>, "ours + void", "both"],
          ["shell", <><Link className="ul" href="/oxcyde">xcysh</Link>: bar, launcher, dock, notifications, lock, settings</>, "ours", "ours"],
          ["compositor", <><Link className="ul" href="/desktop">xcywm</Link>: the canvas, input, outputs, effects</>, "ours, on smithay", "ours"],
          ["session", <>greetd, xcygreet, elogind, Turnstile, PipeWire, portals</>, "ours + void", "both"],
          ["system tool", <><Link className="ul" href="/oxcy">oxcy</Link>: install, update, roll back, settings, checks</>, "ours", "ours"],
          ["base", <>glibc, runit, xbps, Mesa, NetworkManager</>, "void", "base"],
          ["kernel", <><Link className="ul" href="/kernel">linux-xcyos</Link>, two builds; Void&apos;s own as the rescue</>, "ours, from the cachyos tree", "ours"],
          ["boot", <>Limine or GRUB, the <Link className="ul" href="/boot">boot guard</Link>, the snapshot menu</>, "ours + upstream", "both"],
          ["disk", <>btrfs with snapper, ext4 or xfs; LUKS2 if you want it</>, "void", "base"],
        ]} />
      </Card>

      <Sub id="parts">Every part, with its state</Sub>
      <Parts />

      <Sub id="lines" note={<Link className="ul" href="/git">the whole tree</Link>}>Where the code is</Sub>
      <Card>
        <Split parts={[["compositor", at("xcywm/compositor"), "c-a"], ["shell", at("xcywm/shell"), "c-c"], ["apps", at("xcywm/apps"), "c-b"], ["login and IPC", at("xcywm/login") + at("xcywm/ipc"), "c-e"], ["system tool", at("tools/"), "c-d"]]} />
        <p className="hint">lines of Rust, tests and blank lines included, counted when this page was built</p>
      </Card>

      <Sub id="templates">The package templates</Sub>
      <Card><Html html={templateList()} /><p className="hint">one template can build several packages: xcywm makes the compositor, the shell, the greeter and the apps</p></Card>
    </Page>
  );
}

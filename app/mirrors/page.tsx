import Link from "next/link";
import { Card, Cmd, Flow, Page, Sub } from "@/components/kit";
import { Mirrors as Board } from "@/components/mirrors";
import { LivePackages } from "@/components/live";
import { MIRRORS } from "@/lib/data/mirrors";
import { built } from "@/lib/facts";
import { Waits } from "@/components/file";
import { OPEN, PUBLISHED, REPOSITORY_LINE } from "@/lib/links";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/mirrors");

export default function Mirrors() {
  return (
    <Page path="/mirrors" facts={[["servers for the base", MIRRORS.length], ["run by Void", MIRRORS.filter((m) => m[4] === 1).length], ["for our packages", 1], ["signatures checked", "always"], ["a slow mirror costs", "time"], ["a bad one", "nothing"]]}
      jump={[["two", "two sources"], ["map", "map and list"], ["how", "how it is measured"], ["own", "run your own"]]}>
      <Sub id="two">Two sources, two kinds of trust</Sub>
      <div className="tune">
        <Card sig="OUR PACKAGES" k="one place"><p className="desc">The <LivePackages built={built.testing.packages.length} /> packages of xcyOS {PUBLISHED ? "live" : "will live"} {OPEN ? <>on this project&apos;s GitHub releases, on GitHub&apos;s own delivery network, and nowhere else</> : "in one place, which is not open yet"}. A mirror of them would need no trust either: the index and every file are signed.</p><p className="pre">{REPOSITORY_LINE}</p><Waits>the first publish is still to come</Waits><div className="eco-links"><Link className="btn" href="/download">all files</Link><Link className="btn" href="/repo">how they get there</Link></div></Card>
        <Card sig="THE BASE" k="Void's mirrors"><p className="desc">Everything under our packages is stock Void Linux and comes from the mirrors below. A mirror cannot change a package: xbps checks Void&apos;s signature on it. What a mirror can be is slow, gone, or behind, which is what this page watches.</p><p className="hint">tier 1 is run by the Void project · tier 2 is run by others, with no promise of freshness</p></Card>
      </div>
      <Sub id="map" note="pick one to get its commands">The map</Sub>
      <Board />
      <Sub id="how">What the numbers mean</Sub>
      <Card><Flow label="how a mirror is measured" steps={[["ask", "This site's server asks every mirror for the head of its x86_64 index.", "HEAD x86_64-repodata"], ["time", "The milliseconds are from that server, not from you.", "one request"], ["compare", "The date of that index, next to the default mirror's.", "Last-Modified"], ["keep", "The answer is kept for ten minutes, however many people look.", "so mirrors are not hammered"]]} /><p className="hint">to find what is fastest from where you sit, Void&apos;s own <code>xmirror</code> asks from your machine</p></Card>
      <Sub id="own">Run your own</Sub>
      <div className="tune">
        <Card wide sig="A FULL VOID MIRROR" k="about 1 TB">
          <p className="desc" style={{ marginBottom: 12 }}>Void hands out its repository over rsync. A plain web server in front of the copy is a mirror; a timer keeps it fresh.</p>
          <Cmd label="copy everything">rsync -rlptH --delete-after --delay-updates rsync://repo-sync.voidlinux.org/voidlinux/ /srv/void/</Cmd>
          <Cmd label="serve it on your network">cd /srv/void && caddy file-server --listen :8080</Cmd>
        </Card>
        <Card wide sig="ONLY FOR YOUR OWN MACHINES" k="a cache, much smaller">
          <p className="desc">Several machines on one network do not need a terabyte. A caching web proxy in front of any mirror keeps only what your machines ask for, and since every package is signed, the cache does not have to be trusted. Point the machines at it with the same commands as any other mirror.</p>
        </Card>
      </div>
    </Page>
  );
}

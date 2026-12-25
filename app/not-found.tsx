import type { Metadata } from "next";
import Link from "next/link";
import { AsciiArt } from "@/components/ascii-art";
import { Fx } from "@/components/fx";

export const metadata: Metadata = { title: "xcyOS · no such page" };

export default function NotFound() {
  return (
    <main className="wrap lost">
        <AsciiArt art="hole" label="A black hole: the near side of its disc crosses the shadow, dust spirals in." />
        <section className="cta card fx">
          <Fx />
          <div>
            <div className="k">404 · no signal</div>
            <h1 className="cta-t" style={{ fontWeight: "inherit" }}>nothing is mounted at this path</h1>
            <p className="desc">The page you asked for does not exist. The menus above list every one that does.</p>
          </div>
          <div className="cta-a"><Link className="btn" href="/">os.xcy.cx →</Link></div>
        </section>
      </main>
  );
}

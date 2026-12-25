import type { Metadata } from "next";
import Link from "next/link";
import { Fx } from "@/components/fx";

export const metadata: Metadata = { title: "xcyOS · no such page" };

export default function NotFound() {
  return (
    <main className="wrap">
        <section className="cta card fx" style={{ marginTop: 56 }}>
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

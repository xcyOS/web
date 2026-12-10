import type { Metadata } from "next";
import Link from "next/link";
import { Fx, Footer, TopBar } from "@/components/chrome";

export const metadata: Metadata = { title: "xcyOS · no such page" };

export default function NotFound() {
  return (
    <>
      <TopBar />
      <main className="wrap" id="top">
        <section className="cta card fx rv in" style={{ marginTop: 56 }}>
          <Fx />
          <div>
            <div className="k">404 · no signal</div>
            <div className="cta-t">nothing is mounted at this path</div>
            <p className="desc">The page you asked for does not exist. Everything xcyOS has to show lives on the front page.</p>
          </div>
          <div className="cta-a"><Link className="btn" href="/">os.xcy.cx →</Link></div>
        </section>
      </main>
      <Footer />
    </>
  );
}

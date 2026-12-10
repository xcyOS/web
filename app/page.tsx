import { Footer, TopBar } from "@/components/chrome";
import { PageEffects } from "@/components/page-effects";
import { Cta } from "@/components/sections/cta";
import { Ecosystem } from "@/components/sections/ecosystem";
import { Faq } from "@/components/sections/faq";
import { Brief, Hero, Ticker } from "@/components/sections/hero";
import { Kernel } from "@/components/sections/kernel";
import { Lineage } from "@/components/sections/lineage";
import { Manifesto } from "@/components/sections/manifesto";
import { Roadmap } from "@/components/sections/roadmap";
import { Ships } from "@/components/sections/ships";
import { Boot, Desktop, Install, Rollback } from "@/components/sections/sims";
import { Source } from "@/components/sections/source";
import { Stack } from "@/components/sections/stack";
import { Tuning } from "@/components/sections/tuning";
import { Verify } from "@/components/sections/verify";
import { Xcy } from "@/components/sections/xcy";

/** The whole site is this one page, prerendered at build time. Sections are Server Components;
    only the live parts (theme picker, cube, simulations, ASCII illustrations, explorer) ship JavaScript. */
export default function Page() {
  return (
    <>
      <TopBar />
      <main className="wrap" id="top">
        <Hero />
        <Ticker />
        <Brief />
        <Source />
        <Manifesto />
        <Boot />
        <Desktop />
        <Ecosystem />
        <Rollback />
        <Stack />
        <Kernel />
        <Tuning />
        <Ships />
        <Install />
        <Verify />
        <Xcy />
        <Lineage />
        <Roadmap />
        <Faq />
        <Cta />
      </main>
      <Footer />
      <PageEffects />
    </>
  );
}

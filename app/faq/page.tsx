import { Page, Sub } from "@/components/kit";
import { Faq as Answers } from "@/components/sections/faq";
import { ISSUES, PUBLISHED } from "@/lib/links";
import { metaOf } from "@/lib/meta";

export const metadata = metaOf("/faq");

export default function Faq() {
  return (
    <Page path="/faq" facts={[["can I install it today?", PUBLISHED ? "to test" : "not yet"], ["is there an image?", "a small one, to test"], ["does it cost anything?", "no"], ["does it phone home?", "no"]]}>
      <Sub id="answers" note={<a className="ul" href={ISSUES}>ask another</a>}>Answers</Sub>
      <Answers />
    </Page>
  );
}

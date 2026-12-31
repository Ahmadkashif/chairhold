import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "How it works", description: "The trip of one wheelchair: the call before the flight, the swap an hour before departure, the card under the wing and the record afterwards." };
const Leg = ({ when, title, children, pic, hot }: { when: string; title: string; children: ReactNode; pic: ReactNode; hot?: boolean }) => <li className={hot ? "hot" : ""}><div className="wrap"><p className="leg-when">{when}</p><div><h2>{title}</h2>{children}</div><div className="leg-pic">{pic}</div></div></li>;
const wide = (src: string, alt: string, w: number, h: number) => <Image src={`/screens/${src}.webp`} alt={alt} width={w} height={h} sizes="600px" />;
const phone = (src: string, alt: string, w: number, h: number) => <Image className="tall" src={`/screens/${src}.webp`} alt={alt} width={w} height={h} sizes="300px" />;
export default function Page() {
  return (
    <Site wide>
      <div className="wrap legs-top"><h1>The trip of one wheelchair</h1><p className="lead">The pictures come from the sample station. Its flights and bookings are made up, and you can open it now.</p><Do path="/api/sample" then="/app">Try a sample station</Do></div>
      <ol className="legs">
        <Leg when="Two days before" title="The passenger tells you about the chair" pic={phone("ask", "The passenger's form on a phone, asking for maker, weight and battery", 640, 1209)}><p>Send a link. They fill in the size, the weight, the battery, and what folds. They write their own directions, in their own words.</p><p>Or pick the model from the list, or take a photo of its label. The words are read inside the browser and you compare them with the picture.</p></Leg>
        <Leg when="At check-in" title="A person confirms the plan" pic={wide("plan", "The chair drawn to scale in the forward cargo door, with both heights", 1300, 813)}><p>Chairhold tries every folded shape in every door and keeps the one with the fewest steps. It draws the chair in the door to scale.</p><p>If the battery or the weight is not known, it asks. Somebody confirms with their name, then prints the tag and the notice of rights.</p></Leg>
        <Leg hot when="One hour before" title="The plane is swapped" pic={wide("swap", "The chair's page after a swap: it does not fit the Airbus A220, half an inch too high", 1300, 867)}><p>Your flight system sends the change, or you paste the new list. The old plan is taken back at once. The loader&apos;s card turns red, and everyone at the station gets an email.</p><p>If the chair still fits, you confirm the new plan. If not, you see the other flights on the route that take it.</p></Leg>
        <Leg when="Under the wing" title="The loader scans the tag" pic={phone("card", "The loader's card: ready to load, 313 lb, wet battery, and the first steps", 640, 1209)}><p>Weight, battery, which way up and which door come first. Then the steps, one box each. The last button writes down the time and the name.</p><p>The desk sees it and tells the passenger that the chair is on board.</p></Leg>
        <Leg when="After landing" title="It goes back together, or it goes on record" pic={wide("harm", "A damaged chair's page: what happened, who was told and which papers are ready", 1300, 867)}><p>The same card shows the way back: what to refit, in which order. Photos from before and after sit side by side.</p><p>If something broke, write down what you see. The notice for the passenger is ready to print, and the record has every step.</p></Leg>
      </ol>
      <section className="owner"><div className="wrap"><h2>What it does not do</h2><div><ul><li>It does not know which plane is coming. That comes from your system or your list.</li><li>It does not work out weight and balance, floor loads or tie-down.</li><li>It does not replace your dangerous goods procedure. It shows the public rule and says so.</li><li>It can&apos;t see the chair. A wrong size gives a wrong answer, so someone checks.</li></ul><p className="acts"><Link className="button" href="/sign-up">Create account</Link><Link href="/method">How we tested it</Link></p></div></div></section>
    </Site>
  );
}

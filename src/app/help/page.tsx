import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Help", description: "How to measure a wheelchair for a cargo door, find its battery, and use Chairhold at the desk, on the ramp and as a passenger." };
export default function Page() {
  return (
    <Site wide>
      <section className="measure"><div className="wrap"><div><h1>Help</h1><h2>How to measure a chair</h2><p>Measure it the way it will be loaded. Hold the tape straight, not along the frame.</p><ol><li><b>Height</b> is from the floor to the highest point. That is often the push handle or the headrest.</li><li><b>Width</b> is across the widest point. That is often the joystick or the hand rims.</li><li><b>Length</b> is from the back of the frame to the end of the footplate.</li><li>Fold it as far as the owner says it folds, and measure again.</li></ol></div>
        <svg viewBox="0 0 640 580" role="img" aria-label="A power chair from the side with its height and length marked, taken at the outermost points"><g fill="none" stroke="var(--ink)" strokeWidth="4"><path d="M560 40V500M540 40h40M540 500h40M90 530H500M90 515v30M500 515v30" /></g><path d="M130 40H540M90 330V515M500 480V515" stroke="var(--ink)" strokeWidth="2" strokeDasharray="8 8" /><g fill="var(--deep)"><path d="M118 52q0-14 16-12l40 6q16 3 18 20l30 214h170q22 0 22 22v24H196q-22 0-26-24z" /><path d="M404 312l66 150h30v18h-52l-72-160z" fill="var(--soft)" /><rect x="196" y="348" width="200" height="86" rx="16" fill="var(--ink)" /><path d="M210 190h130q14 0 14 12v10H214z" fill="var(--ink)" /></g><path d="M346 206v-34" stroke="var(--ink)" strokeWidth="10" strokeLinecap="round" /><g><circle cx="150" cy="440" r="60" fill="var(--ink)" /><circle cx="150" cy="440" r="26" fill="var(--hull)" /><circle cx="380" cy="456" r="44" fill="var(--ink)" /><circle cx="380" cy="456" r="18" fill="var(--hull)" /></g><g fill="var(--ink)" fontSize="26" fontWeight="700"><text x="620" y="280" textAnchor="middle" transform="rotate(-90 620 280)">Height</text><text x="295" y="556" textAnchor="middle">Length</text></g></svg></div></section>
      <section className="answers"><div className="wrap">
        <nav aria-label="Questions"><ul>{[["desk", "At the desk"], ["ramp", "On the ramp"], ["battery", "Batteries"], ["passenger", "If it is your chair"]].map(([id, n]) => <li key={id}><a href={`#${id}`}>{n}</a></li>)}</ul></nav>
        <div>
          <section id="desk"><h2>At the desk</h2>
            <h3>The plane changed. What do I do?</h3><p>Open the flight and choose the new plane, or paste the flight list again. Every chair on it is checked at once. The ones that need you turn red on the Today page.</p>
            <h3>It says the doors are not checked</h3><p>We start each type with published door sizes and their source. Compare them once with your fleet&apos;s own figures on the Planes page. After that nobody is asked again.</p>
            <h3>What does &quot;tight&quot; mean?</h3><p>It goes through with less space than your station wants to keep. Somebody has to put a tape on the door and the chair before the plan is confirmed.</p>
            <h3>It doesn&apos;t fit at all</h3><p>The chair&apos;s page lists the other flights on the route that take it. In the United States the airline must also offer the passenger another flight at no extra cost, where one has room.</p></section>
          <section id="ramp"><h2>On the ramp</h2>
            <h3>How do I open the card?</h3><p>Point your phone&apos;s camera at the square on the tag. There is nothing to install.</p>
            <h3>I marked the wrong step</h3><p>Open the chair and take back the last step. If the chair is already back with the passenger, or the notice after mishandling was given, open the record again first. The history keeps what stood there, with the name and the time.</p>
            <h3>The card turned red</h3><p>The plan was taken back, most often because the plane changed. Wait, or call the desk. If the chair is already on board the wrong plane, the card says so.</p>
            <h3>There is no signal under the wing</h3><p>Open the card before you walk out. The open page keeps showing the steps and your ticks. The last button needs a signal.</p></section>
          <section id="battery"><h2>Batteries</h2>
            <h3>Where do I see which battery it is?</h3><p>On the battery&apos;s label, or in the maker&apos;s manual. If nobody can tell, Chairhold keeps asking and doesn&apos;t let the plan through.</p>
            <h3>The lithium battery comes off</h3><p>Then it goes to the cabin with the passenger, in a cover, with its contacts protected. The public limit in the United States is 300 watt-hours for a battery that comes off, or 160 each if there are two. The rule is in <a href="https://www.govinfo.gov/content/pkg/CFR-2025-title49-vol2/xml/CFR-2025-title49-vol2-sec175-10.xml">49 CFR 175.10</a>. Your airline may be stricter.</p></section>
          <section id="passenger"><h2>If it is your chair</h2>
            <h3>What should I send the airline?</h3><p>The height with everything folded, the weight with batteries, the kind of battery, and where a stranger may hold it. Say clearly whether it may be tipped.</p>
            <h3>My chair came back damaged</h3><p>Tell the airline before you leave the airport, take photos, and ask for the Complaints Resolution Official. For flights to, from and inside the United States the airline has to give you your rights in writing.</p>
            <p>Something else? <Link href="/contact">Write to us</Link>.</p></section>
        </div></div></section>
    </Site>
  );
}

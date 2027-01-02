import { chairs } from "../engine/chairs.ts";
import { Chair } from "./pic.tsx";
import type { Plan } from "../engine/fit.ts";

const m3 = chairs.find((c) => c.key === "m3")!.sheet;
const plan: Plan = { door: "Forward door", shape: 1, way: "upright", heading: "sideways", high: 823, across: 855, long: 790, over: 66, beside: 364, batteryOut: false, behind: null, unweighed: null, verdict: "fits" };
/** The message the whole station gets. */
export const MailPic = () => (
  <figure className="mail"><p className="mail-top"><strong>ZZ 412 has a new plane, Embraer 175: confirm the loading again</strong><span>13:06, to everyone at the station</span></p>
    <p>The plane changed from Airbus A319 to Embraer 175. Earlier plans are taken back until a person confirms them.</p><p>Tag CH-0009, Permobil M3 Corpus. Fits through the forward door: smallest for transport, upright, on its wheels. 2.5 in to spare over the top.</p>
    <figcaption>What the email says, with a made-up flight</figcaption></figure>
);
export const CardPic = () => (
  <figure className="phone"><div className="phone-in">
    <p className="phone-go">Ready to load</p><p className="phone-kg">388 lb<span>176 kg with batteries</span></p>
    <svg viewBox="-60 -40 975 903" aria-hidden="true"><Chair sheet={m3} plan={plan} /></svg>
    <ol><li data-done="">Lever at the back of the chair to off</li><li data-done="">Seat down, backrest down</li><li>Keep it on its wheels</li></ol><p className="phone-button">It is on board</p>
  </div><figcaption>The loader&apos;s card on a phone</figcaption></figure>
);
const rows = [["10:42", "Written notice given", "Dana"], ["11:05", "Plan confirmed, A319", "Sam"], ["13:06", "Plane swapped, plan taken back", "Flight feed"], ["13:11", "Plan confirmed, Embraer 175", "Sam"], ["14:02", "On board", "Lee, by link"], ["14:04", "Passenger told", "Dana"], ["16:51", "Back with the passenger", "Ana, by link"]];
export const RecordPic = () => <figure className="ledger"><table><caption>One chair, one day (made-up names)</caption><tbody>{rows.map(([a, b, c]) => <tr key={a}><td>{a}</td><th scope="row">{b}</th><td>{c}</td></tr>)}</tbody></table></figure>;

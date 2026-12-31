import type { Metadata } from "next";
import Link from "next/link";
import { chairs } from "@/engine/chairs";
import { planeTypes } from "@/engine/doors";
import { fit } from "@/engine/fit";
import { chairSize, doorSize } from "@/engine/say";
import { Site } from "@/product/shell";

export const metadata: Metadata = { title: "How we tested it", description: "Every published chair we could find against every plane's cargo door, compared with the way people check it now." };
// The page works out its own figures, so they can't fall behind the program.
const rows = planeTypes.map((p) => { const doors = p.doors.map((d) => ({ ...d, kg: null })), big = Math.max(...doors.map((d) => d.h)), wide = doors.find((d) => d.h === big)!.w; return { name: p.short, h: big, simple: chairs.filter(({ sheet: { shapes: [{ size: a }] } }) => a.h <= big && Math.min(a.w, a.l) <= wide).length, ours: chairs.filter(({ sheet }) => fit(sheet, doors).verdict !== "no").length }; }).sort((a, b) => a.h - b.h);
const n = chairs.length, pairs = n * rows.length, simple = rows.reduce((s, r) => s + r.simple, 0), ours = rows.reduce((s, r) => s + r.ours, 0);
export default function Page() {
  return (
    <Site wide>
      <section className="tested"><div className="wrap"><div><h1>How we tested it</h1><p>Most desks compare one number: how tall the chair stands, against the door. We did that for {n} chairs and {rows.length} planes, {pairs} pairs in all. Then we let Chairhold do the same pairs with every folded shape and every door.</p><p><b>The one number says yes {simple} times. Chairhold says yes {ours} times.</b> The {ours - simple} between them are chairs that would be turned away though they fit once something is folded.</p><p>A folded shape only counts if the maker prints its size. Tipping counts for none of them.</p></div>
        <figure><table className="bars"><caption>Chairs out of {n} that go through, by plane. The lowest door is at the top.</caption><thead><tr><th scope="col">Plane and door height</th><th scope="col">As it stands</th><th scope="col">Folded as far as the maker says</th></tr></thead><tbody>{rows.map((r) => <tr key={r.name}><th scope="row">{r.name}<small>{doorSize(r.h, "in")}</small></th><td><i style={{ width: `${(r.simple / n) * 70}%` }} />{r.simple}</td><td><i className="yes" style={{ width: `${(r.ours / n) * 70}%` }} />{r.ours}</td></tr>)}</tbody></table></figure></div></section>
      <section className="owner"><div className="wrap"><h2>What this does not prove</h2><div><p>It is a count from published sizes. No public record says which chairs really went into which hold, so we can&apos;t show you that every yes was loaded.</p><p>The chairs are the ones whose makers print folded sizes. A chair with no folded size gets the same answer from both ways.</p></div></div></section>
      <section className="tested"><div className="wrap even"><div><h2>Two papers, two door heights</h2><p>We looked for door sizes in papers that airlines, makers and public bodies put online. For seven planes, two of them print different heights. For 161 pairs of chair and plane we tried both figures, and in 44 the answer changed.</p><p>We start with the smaller figure, except on the 737, where one paper gives each door its own. Someone at your station still has to check each door once against the fleet&apos;s own figures, and no plan can be confirmed before that.</p></div>
        <div><h2>Reading labels from photos</h2><p>We drew 40 labels of our own. On the 20 clean ones it read every value right. On 20 that were tilted, dim or blurred it read 68 values of 100 right, left 30 empty and got two weights wrong.</p><p>That is why a value from a photo is only an offer. You compare it with the picture before it counts. We have not tested it on real labels.</p></div></div></section>
      <section className="tested sources"><div className="wrap"><h2>Where the door sizes come from</h2><div className="scroll" tabIndex={0} role="region" aria-label="Door sizes and their sources"><table><thead><tr><th scope="col">Plane</th><th scope="col">Door</th><th scope="col">Wide</th><th scope="col">High</th><th scope="col">Source</th></tr></thead><tbody>{planeTypes.flatMap((p) => p.doors.map((d, i) => <tr key={p.key + d.name}><th scope="row">{i ? "" : p.name}</th><td>{d.name}</td><td>{doorSize(d.w, "in")}</td><td>{doorSize(d.h, "in")}</td><td>{i ? "" : p.sources.map((s) => <span className="line" key={s.link}><a href={s.link}>{s.name}</a></span>)}</td></tr>))}</tbody></table></div>
        <h2>And the chairs</h2><div className="scroll" tabIndex={0} role="region" aria-label="Chairs and their sources"><table><thead><tr><th scope="col">Chair</th><th scope="col">As it stands</th><th scope="col">At its lowest</th><th scope="col">Source</th></tr></thead><tbody>{chairs.map(({ key, sheet: s }) => <tr key={key}><th scope="row">{s.name}</th><td>{chairSize(s.shapes[0].size.h, "in")}</td><td>{chairSize(Math.min(...s.shapes.map((x) => x.size.h)), "in")}</td><td><a href={s.link}>{s.from}</a></td></tr>)}</tbody></table></div>
        <p>A figure is wrong, or you have a better paper? <Link href="/contact">Tell us</Link>.</p></div></section>
    </Site>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { status } from "@/product/book";
import { chairsBetween, tally } from "@/product/desk";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "Record" };
const ok = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export default async function Page({ searchParams }: PageProps<"/app/record">) {
  const ws = await pageWorkspace(), q = await searchParams, to = ok(q.to) ? q.to : today(ws), from = ok(q.from) ? q.from : new Date(Date.parse(to) - 29 * 86400_000).toISOString().slice(0, 10), list = chairsBetween(ws, from, to), n = tally(list);
  const gaps = (c: (typeof list)[number]) => [!c.marks.notice && "rights notice", c.marks.loaded && !c.marks.told && "told it is on board", c.row.state === "left" && !c.marks.told && "told it did not go", c.row.state === "left" && !c.marks.offered && "another flight offered", c.marks.unloaded && !c.marks.offTold && "told it is off", c.marks.harm && !c.marks.claim && "notice after mishandling"].filter(Boolean) as string[];
  return (
    <><h1>Record</h1><form className="range" method="get"><p data-part="field"><label htmlFor="from">From</label><input id="from" type="date" name="from" defaultValue={from} /></p><p data-part="field"><label htmlFor="to">To</label><input id="to" type="date" name="to" defaultValue={to} /></p><button type="submit">Show</button><a href={`/api/record?from=${from}&to=${to}`} download>Download as CSV</a></form>
      <p className="tell"><strong>{n.carried} {n.carried === 1 ? "chair" : "chairs"} carried, {n.harm} mishandled{n.per100 !== null && n.carried >= 100 ? `, ${n.per100} in every 100` : ""}.</strong> {n.damaged} damaged, {n.late} late, {n.lost} not found. {n.left} did not go.</p>
      {list.length === 0 ? <p className="empty">No chairs in these days.</p> : <div className="scroll"><table className="record"><thead><tr><th scope="col">Tag</th><th scope="col">Flight</th><th scope="col">Chair</th><th scope="col">How it ended</th><th scope="col">Not on record</th></tr></thead><tbody>{list.map((c) => { const g = gaps(c); return <tr key={c.row.id}><th scope="row"><Link href={`/app/chairs/${c.row.id}`}>{c.row.tag}</Link></th><td>{c.flight.number}<small>{c.flight.day}, {c.flight.origin} to {c.flight.dest}</small></td><td>{c.sheet.name}</td><td>{status(c).say}{c.marks.harm && <small>{c.marks.harm.what}</small>}{c.marks.left && <small>{c.marks.left.why}</small>}</td><td>{g.length ? g.join(", ") : "Nothing missing"}</td></tr>; })}</tbody></table></div>}</>
  );
}

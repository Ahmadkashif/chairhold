import type { Metadata } from "next";
import Link from "next/link";
import { Fresh } from "@/client/card";
import { type ChairRow, type FlightRow, openChair, type PlaneRow, status } from "@/product/book";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";
import { clock } from "@/product/lines";

export const metadata: Metadata = { title: "Today" };
const move = (d: string, n: number) => new Date(Date.parse(d) + n * 86400_000).toISOString().slice(0, 10);
const long = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), q = (await searchParams).day, day = typeof q === "string" && /^\d{4}-\d{2}-\d{2}$/.test(q) && Number.isFinite(Date.parse(q)) ? q : today(ws), now = day === today(ws);
  const flights = ws.data.list<FlightRow>("flight", { where: { day }, order: "departs" }).map((f) => ({ f, plane: ws.data.get<PlaneRow>("plane", f.plane_id), chairs: ws.data.list<ChairRow>("chair", { where: { flight_id: f.id }, order: "tag" }).map((r) => { const c = openChair(ws.data, r); return { c, s: status(c) }; }) }));
  const all = flights.flatMap((x) => x.chairs), stop = all.filter((x) => x.s.light === "stop" || (x.s.light === "ask" && x.c.was)).length, ask = all.filter((x) => x.s.light === "ask" && !x.c.was).length;
  return (
    <><Fresh />
      <div className="day-head"><h1>{now ? "Today" : long(day)}</h1><p className="acts"><Link className="button" href="/app/chairs/new">Add a chair</Link><Link className="button plain" href="/app/flights">Add flights</Link></p></div>
      <nav className="days" aria-label="Day"><Link href={`/app?day=${move(day, -1)}`}>Day before</Link><strong>{long(day)}</strong><Link href={`/app?day=${move(day, 1)}`}>Day after</Link>{!now && <Link href="/app">Today</Link>}</nav>
      {all.length > 0 && <p className="tell">{stop ? <strong>{stop} {stop === 1 ? "chair needs" : "chairs need"} someone now. </strong> : <strong>No chair is in trouble. </strong>}{ask > 0 && `${ask} still to check and confirm.`}</p>}
      {flights.length === 0 && <div className="empty"><h2>No flights on this day</h2><p>Paste the day&apos;s flight list, or add one flight. Then add the chairs that travel on it.</p><p><Link className="button" href="/app/flights">Add flights</Link></p></div>}
      <ol className="board">{flights.map(({ f, plane, chairs }) => { const swap = f.swap ? (JSON.parse(f.swap) as { from: string; at: string }) : null; return (
        <li key={f.id} className={chairs.length ? "" : "none"}>
          <div className="board-flight"><time>{f.departs}</time><h2><Link href={`/app/flights/${f.id}`}>{f.number}</Link></h2><p>{f.origin} to {f.dest}{f.off ? <strong className="off">Cancelled</strong> : null}</p><p>{plane.name}{f.tail && ` ${f.tail}`}</p>{swap && <p className="swapped">Plane swapped at {clock(ws, swap.at)}. It was the {swap.from}</p>}</div>
          {chairs.length ? <ul className="board-chairs">{chairs.map(({ c, s }) => <li key={c.row.id}><Link href={`/app/chairs/${c.row.id}`}><span className={`light ${s.light}`} aria-hidden="true" /><span><strong>{s.say}</strong><small>{c.sheet.name}, tag {c.row.tag}{c.row.booking && `, ${c.row.booking}`}</small></span></Link></li>)}</ul> : <p className="board-chairs quiet-text">No chairs. <Link href={`/app/chairs/new?flight=${f.id}`}>Add one</Link></p>}
        </li>); })}</ol>
    </>
  );
}

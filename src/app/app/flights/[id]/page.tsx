import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { SwapForm, TimeForm } from "@/client/desk";
import { headline } from "@/engine/say";
import { type ChairRow, type FlightRow, openChair, type PlaneRow, status } from "@/product/book";
import { askOwner, canDelete } from "@/product/finished";
import { pageWorkspace } from "@/server/page";
import { clock } from "@/product/lines";

export const metadata: Metadata = { title: "Flight" };
export default async function Page({ params }: PageProps<"/app/flights/[id]">) {
  const ws = await pageWorkspace(), { id } = await params, f = ws.data.find<FlightRow>("flight", id); if (!f) notFound();
  const planes = ws.data.list<PlaneRow>("plane", { order: "name" }), plane = planes.find((p) => p.id === f.plane_id)!, chairs = ws.data.list<ChairRow>("chair", { where: { flight_id: id }, order: "tag" }).map((r) => openChair(ws.data, r)), swap = f.swap ? (JSON.parse(f.swap) as { from: string; at: string }) : null, path = `/api/flights/${id}`;
  return (
    <><p className="crumb"><Link href={`/app?day=${f.day}`}>{f.day}</Link></p><h1>{f.number}, {f.origin} to {f.dest}</h1>
      <p className="lead">{f.day} {f.departs}. {plane.name}{f.tail && ` ${f.tail}`}.{f.off ? " Cancelled." : ""}</p>{swap && <p className="note swap-note">Plane swapped at {clock(ws, swap.at)}. It was the {swap.from}.</p>}
      <div className="two">
        <section><h2>Chairs</h2>{chairs.length ? <ul className="board-chairs">{chairs.map((c) => { const s = status(c); return <li key={c.row.id}><Link href={`/app/chairs/${c.row.id}`}><span className={`light ${s.light}`} aria-hidden="true" /><span><strong>{s.say}</strong><small>{c.sheet.name}, tag {c.row.tag}</small><small>{headline(c.sheet, c.fit, c.station.units)}</small></span></Link></li>; })}</ul> : <p>No chairs on this flight.</p>}{!f.off && <p><Link className="button plain" href={`/app/chairs/new?flight=${id}`}>Add a chair</Link></p>}</section>
        <section className="box"><h2>Another plane</h2><p>Every plan on this flight is checked again at once.</p><SwapForm id={id} planes={planes.map((p) => ({ id: p.id, name: p.name }))} now={f.plane_id} tail={f.tail} /><details><summary>Another day or time</summary><TimeForm id={id} day={f.day} departs={f.departs} /></details>
          <p className="acts plain"><Do path={path} method="PATCH" body={{ do: f.off ? "on" : "off" }}>{f.off ? "It flies after all" : "The flight is cancelled"}</Do>{!chairs.length && canDelete(ws, f) && <Do path={path} method="DELETE" confirm={`Delete ${f.number}?`} then={`/app?day=${f.day}`}>Delete this flight</Do>}</p>{!chairs.length && !canDelete(ws, f) && <p className="fine">A chair went on this flight or was left behind from it. {askOwner(ws)}</p>}</section>
      </div></>
  );
}

import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { PlaneForm, TypeForm } from "@/client/desk";
import { planeType, planeTypes } from "@/engine/doors";
import { doorOdds } from "@/engine/odd";
import { doorSize, oddText, weight } from "@/engine/say";
import { planeDoors, type PlaneRow, stationOf } from "@/product/book";
import { Checked } from "@/product/checked";
import { checkedVersions } from "@/product/earlier";
import { askOwner, canDelete } from "@/product/finished";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { title: "Planes" };
export default async function Page() {
  const ws = await pageWorkspace(), planes = ws.data.list<PlaneRow>("plane", { order: "name" }), u = stationOf(ws.data).units, have = new Set(planes.map((p) => p.type_key));
  return (
    <><h1>Planes</h1><p className="lead">The cargo doors of the planes that come here. Doors differ inside one type, so someone here checks each one once against your fleet&apos;s own figures.</p>
      {planes.length === 0 && <p className="empty">No planes yet. Add a type below, or paste a flight list and we add the types we know.</p>}
      <ul className="planes">{planes.map((p) => { const t = p.type_key ? planeType(p.type_key) : undefined, doors = planeDoors(p); return (
        <li key={p.id} id={`p-${p.id}`}><div><h2>{p.name}</h2>{p.tails && <p>{p.tails}</p>}{p.confirmed_by ? <p className="ok">Doors checked by {p.confirmed_by}, {dayOf(ws, p.confirmed_at!)}</p> : doors.flatMap(doorOdds).length ? <p className="note">{oddText(doors.flatMap(doorOdds)[0], u)} Change the plane, or say there that it is right.</p> : <><p className="wait">Nobody here has checked these doors</p><Do path={`/api/planes/${p.id}`} method="PATCH" body={{ do: "confirm" }}>These sizes are right for our planes</Do></>}</div>
          <svg viewBox={`0 0 ${doors.reduce((n, d) => n + d.w + 200, 0)} 1900`} aria-hidden="true">{doors.map((d, i) => { const x = doors.slice(0, i).reduce((n, y) => n + y.w + 200, 100); return <rect key={d.name} x={x} y={1880 - d.h} width={d.w} height={d.h} rx={70} className="mini-door" />; })}</svg>
          <div className="door-list"><table><thead><tr><th scope="col">Door</th><th scope="col">Wide</th><th scope="col">High</th><th scope="col">Limit</th></tr></thead><tbody>{doors.map((d) => <tr key={d.name}><th scope="row">{d.name}</th><td>{doorSize(d.w, u)}</td><td>{doorSize(d.h, u)}</td><td>{d.kg ? weight(d.kg, u) : "None set"}</td></tr>)}</tbody></table>
            {t && <p className="fine">{t.note} From {t.sources.map((s, i) => <span key={s.link}>{i ? " and " : ""}<a href={s.link}>{s.name}</a></span>)}.</p>}
            <details><summary>Change {p.name}</summary><PlaneForm units={u} plane={{ id: p.id, name: p.name, tails: p.tails, note: p.note, doors }} />{canDelete(ws, p) ? <p className="plain"><Do path={`/api/planes/${p.id}`} method="DELETE" confirm={`Delete ${p.name}?`}>Delete this plane</Do></p> : <p className="fine">Somebody checked the doors of this plane. {askOwner(ws)}</p>}</details><Checked list={checkedVersions(ws, "plane", p.id, u)} /></div></li>); })}</ul>
      <div className="two"><section className="box"><h2>Add a type we know</h2><TypeForm types={planeTypes.filter((t) => !have.has(t.key)).map((t) => [t.key, t.name])} /></section><section className="box"><h2>Add your own</h2><details><summary>Type the door sizes</summary><PlaneForm units={u} /></details></section></div></>
  );
}

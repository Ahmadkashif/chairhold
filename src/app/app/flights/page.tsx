import type { Metadata } from "next";
import Link from "next/link";
import { FlightForm, ListForm } from "@/client/desk";
import type { FlightRow, PlaneRow } from "@/product/book";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "Flights" };
export default async function Page() {
  const ws = await pageWorkspace(), planes = ws.data.list<PlaneRow>("plane", { order: "name" }), next = ws.data.list<FlightRow>("flight", { order: "day", desc: true, limit: 2000 }).filter((f) => f.day >= today(ws)).sort((a, b) => `${a.day} ${a.departs}`.localeCompare(`${b.day} ${b.departs}`)), name = new Map(planes.map((p) => [p.id, p.name]));
  return (
    <><h1>Flights</h1>
      <div className="two">
        <section className="box"><h2>The whole day at once</h2><ListForm example={`flight,date,from,to,departs,aircraft,tail\nZZ 412,${today(ws)},PIT,ORD,14:35,B738,N901ZZ`} /></section>
        <section className="box"><h2>One flight</h2>{planes.length ? <FlightForm day={today(ws)} planes={planes.map((p) => ({ id: p.id, name: p.name }))} /> : <p>Add the planes that fly from here first, or paste a list and we add the types we know. <Link href="/app/planes">Go to planes</Link></p>}</section>
      </div>
      <section><h2>From today on</h2>{next.length ? <div className="scroll"><table><thead><tr><th scope="col">Flight</th><th scope="col">Leaves</th><th scope="col">Route</th><th scope="col">Plane</th></tr></thead><tbody>{next.slice(0, 200).map((f) => <tr key={f.id}><th scope="row"><Link href={`/app/flights/${f.id}`}>{f.number}</Link></th><td>{f.day} {f.departs}</td><td>{f.origin} to {f.dest}</td><td>{name.get(f.plane_id)}{f.off ? ", cancelled" : ""}</td></tr>)}</tbody></table></div> : <p>No flights yet.</p>}</section>
    </>
  );
}

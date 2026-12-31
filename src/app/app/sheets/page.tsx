import type { Metadata } from "next";
import Link from "next/link";
import { EditSheet } from "@/client/new-chair";
import { batteryName, both, chairSize } from "@/engine/say";
import type { Sheet } from "@/engine/types";
import { type SheetRow, stationOf } from "@/product/book";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Handling sheets" };
export default async function Page() {
  const ws = await pageWorkspace(), u = stationOf(ws.data).units, list = ws.data.list<SheetRow>("sheet", { order: "name" });
  return (
    <><h1>Handling sheets</h1><p className="lead">Every model this station has met, with its sizes and steps. The next time one turns up, nobody measures it again.</p>
      {list.length === 0 && <p className="empty">No sheets yet. The first chair you add makes one.</p>}
      <ul className="sheets">{list.map((r) => { const s = JSON.parse(r.data) as Sheet, small = [...s.shapes].sort((a, b) => a.size.h - b.size.h)[0]; return <li key={r.id}><Link href={`/app/sheets/${r.id}`}><strong>{r.name}</strong><span>{both(s.kg)}</span><span>{batteryName[s.battery]}</span><span>{chairSize(s.shapes[0].size.h, u)} high{small !== s.shapes[0] && `, ${chairSize(small.size.h, u)} at its lowest`}</span><span className={r.confirmed_by ? "ok" : "wait"}>{r.confirmed_by ? `Checked by ${r.confirmed_by}` : "Not checked yet"}</span></Link></li>; })}</ul>
      <details className="wide"><summary>Add a sheet</summary><EditSheet sheet={null} units={u} path="/api/sheets" make="new" button="Add sheet" /></details></>
  );
}

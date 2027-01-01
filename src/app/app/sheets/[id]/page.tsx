import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { EditSheet } from "@/client/new-chair";
import type { Sheet } from "@/engine/types";
import { type SheetRow, stationOf } from "@/product/book";
import { Checked } from "@/product/checked";
import { checkedVersions } from "@/product/earlier";
import { askOwner, canDelete } from "@/product/finished";
import { pageWorkspace } from "@/server/page";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { title: "Handling sheet" };
export default async function Page({ params }: PageProps<"/app/sheets/[id]">) {
  const ws = await pageWorkspace(), { id } = await params, r = ws.data.find<SheetRow>("sheet", id); if (!r) notFound(); const s = JSON.parse(r.data) as Sheet, path = `/api/sheets/${id}`;
  return (
    <><p className="crumb"><Link href="/app/sheets">Handling sheets</Link></p><h1>{r.name}</h1>
      {r.confirmed_by ? <p className="ok">Checked by {r.confirmed_by}, {dayOf(ws, r.confirmed_at!)}</p> : <div className="note"><p>Nobody here has checked this sheet. Compare it with the maker&apos;s papers or with a chair in front of you.</p><Do path={path} method="PATCH" body={{ do: "confirm" }}>I checked it</Do></div>}
      {s.from && <p>Figures from {s.link ? <a href={s.link}>{s.from}</a> : s.from}.</p>}<p className="fine">A change here counts for the next chair. Chairs already on a flight keep their own figures.</p>
      <EditSheet sheet={s} units={stationOf(ws.data).units} path={path} make="sheet" button="Save sheet" /><Checked list={checkedVersions(ws, "sheet", r.id, stationOf(ws.data).units)} />{canDelete(ws, r) ? <p className="plain"><Do path={path} method="DELETE" confirm={`Delete ${r.name}?`} then="/app/sheets">Delete this sheet</Do></p> : <p className="fine">Somebody checked this sheet. {askOwner(ws)}</p>}</>
  );
}

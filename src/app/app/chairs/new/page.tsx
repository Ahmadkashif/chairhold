import type { Metadata } from "next";
import Link from "next/link";
import { NewChair } from "@/client/new-chair";
import type { Sheet } from "@/engine/types";
import { type FlightRow, type SheetRow, stationOf } from "@/product/book";
import { nextTag } from "@/product/desk";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "Add a chair" };
export default async function Page({ searchParams }: PageProps<"/app/chairs/new">) {
  const ws = await pageWorkspace(), q = (await searchParams).flight, flights = ws.data.list<FlightRow>("flight", { where: { off: 0 }, order: "day", desc: true, limit: 2000 }).filter((f) => f.day >= today(ws)).sort((a, b) => `${a.day} ${a.departs}`.localeCompare(`${b.day} ${b.departs}`));
  if (!flights.length) return <div className="empty"><h1>Add a flight first</h1><p>A chair is planned for one flight and its plane.</p><p><Link className="button" href="/app/flights">Add flights</Link></p></div>;
  return <><h1>Add a chair</h1><NewChair demo={ws.sample} units={stationOf(ws.data).units} tag={nextTag(ws)} flight={typeof q === "string" && flights.some((f) => f.id === q) ? q : ""} flights={flights.map((f) => ({ id: f.id, name: `${f.number}, ${f.day} ${f.departs}, ${f.origin} to ${f.dest}` }))} own={ws.data.list<SheetRow>("sheet", { order: "name" }).map((s) => ({ id: s.id, sheet: JSON.parse(s.data) as Sheet, checked: !!s.confirmed_by }))} /></>;
}

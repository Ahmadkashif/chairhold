import { createHash, randomBytes } from "node:crypto";
import { planeType, typeFrom } from "../engine/doors.ts";
import { headline } from "../engine/say.ts";
import { db } from "../server/db.ts";
import { sendMail } from "../server/email.ts";
import { env } from "../server/env.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { type ChairRow, type FlightRow, live, type Open, open, openChair, planeDoors, type PlaneRow, sheetOf, stationOf, status, type Was } from "./book.ts";
import { replaced } from "./earlier.ts";
import type { FeedFlight } from "./input.ts";
import type { z } from "zod";

/** Someone who writes in this workspace: a person, or the feed. */
export type Desk = { id: string; data: Scoped; record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => void };

export const tailsOf = (p: PlaneRow) => p.tails.toUpperCase().split(/[\s,;]+/).filter(Boolean);

/** Adds a type from our list to the station's own planes. Its doors wait for a person to check them. */
export function planeFrom(ws: Desk, key: string): PlaneRow {
  const t = planeType(key); if (!t) throw new Oops(404, "We don't have that type. Add it with its door sizes.");
  const have = ws.data.list<PlaneRow>("plane", { where: { type_key: key }, limit: 1 })[0]; if (have) return have;
  ws.record("plane.added", t.name);
  return ws.data.insert<PlaneRow>("plane", { name: t.name, type_key: key, doors: t.doors, note: t.note });
}
export function findPlane(ws: Desk, aircraft: string, tail: string): PlaneRow | null {
  const all = ws.data.list<PlaneRow>("plane", { order: "name" }), t = tail.trim().toUpperCase(), a = aircraft.trim().toLowerCase();
  const byTail = t ? all.find((p) => tailsOf(p).includes(t)) : undefined; if (byTail) return byTail;
  const byName = a ? all.find((p) => p.name.toLowerCase() === a) : undefined; if (byName) return byName;
  const type = typeFrom(aircraft); return type ? planeFrom(ws, type.key) : null;
}

/** Takes back every confirmed plan that no longer matches what the hands will meet, and tells the team. */
export async function settle(ws: Desk, flights: FlightRow[], why: Was["why"], before?: string) {
  const at = new Date().toISOString(), hit: Open[] = [];
  for (const f of flights) for (const row of ws.data.list<ChairRow>("chair", { where: { flight_id: f.id } })) {
    if (!live(row.state)) continue;
    const c = openChair(ws.data, row);
    // A chair nobody confirmed is only worth a message when the new plane is the trouble.
    if (c.confirm ? c.confirm.mark === c.mark && c.confirm.plane === c.plane.name : why !== "swap") continue;
    const was: Was = { at, plane: before ?? c.confirm?.plane ?? "", why, loaded: row.state === "loaded" };
    const set = { state: "planned" as const, confirm: null, was, ticks: [], marks: { ...c.marks, loaded: undefined, told: undefined } }, next = ws.data.update<ChairRow>("chair", row.id, set);
    const o = openChair(ws.data, next); hit.push(o);
    ws.record("plan.withdrawn", `${row.tag}: ${headline(o.sheet, o.fit, o.station.units)}`, replaced(c, set));
  }
  if (hit.length) await tell(ws, hit, why, before);
  return hit;
}
async function tell(ws: Desk, hit: Open[], why: Was["why"], before?: string) {
  const station = stationOf(ws.data); if (!station.mail) return;
  const f = hit[0].flight, bad = hit.filter((c) => !c.fit.plan && !c.fit.odd.length).length, u = station.units;
  const subject = why === "swap" ? `${f.number} has a new plane, ${hit[0].plane.name}: ${bad ? `${bad} ${bad === 1 ? "chair does" : "chairs do"} not fit` : "confirm the loading again"}` : `Check ${hit.length === 1 ? `chair ${hit[0].row.tag}` : `${hit.length} chairs`} again`;
  const lines = hit.map((c) => `${c.flight.number}, ${c.flight.day} ${c.flight.departs}, tag ${c.row.tag}, ${c.sheet.name}\n${headline(c.sheet, c.fit, u)}${c.was?.loaded ? "\nIt was already on board the other plane." : ""}\n${env.appUrl}/app/chairs/${c.row.id}`);
  const text = `${why === "swap" ? `The plane changed from ${before} to ${hit[0].plane.name}.` : "Something the loaders rely on has changed."} Earlier plans are taken back until a person confirms them.\n\n${lines.join("\n\n")}\n`;
  for (const { email } of db().prepare("select u.email from member m join user u on u.id = m.userId where m.organizationId = ? and u.isAnonymous is not 1").all(ws.id) as { email: string }[]) await sendMail({ to: email, subject, text });
}

export async function changePlane(ws: Desk, flight: FlightRow, plane: PlaneRow, tail: string): Promise<{ flight: FlightRow; changed: Open[] }> {
  const old = ws.data.get<PlaneRow>("plane", flight.plane_id), same = old.id === plane.id;
  if (same && tail === flight.tail) return { flight, changed: [] };
  const next = ws.data.update<FlightRow>("flight", flight.id, { plane_id: plane.id, tail, ...(same ? {} : { swap: { from: old.name, at: new Date().toISOString() } }) });
  ws.record(same ? "flight.tail" : "flight.swapped", flight.number, `${old.name} ${flight.tail}`.trim(), `${plane.name} ${tail}`.trim());
  return { flight: next, changed: same ? [] : await settle(ws, [next], "swap", old.name) };
}

export type FeedResult = { added: number; swapped: number; moved: number; same: number; chairs: number; problems: string[] };
/** Reads a list of flights again and again: new ones are added, and a changed plane is a swap. */
export async function takeFlights(ws: Desk, rows: z.infer<typeof FeedFlight>[]): Promise<FeedResult> {
  const out: FeedResult = { added: 0, swapped: 0, moved: 0, same: 0, chairs: 0, problems: [] };
  for (const r of rows) {
    const plane = findPlane(ws, r.aircraft, r.tail);
    if (!plane) { out.problems.push(`${r.number} on ${r.day}: we don't know the plane “${r.aircraft || r.tail || "blank"}”. Add it under Planes.`); continue; }
    const have = ws.data.list<FlightRow>("flight", { where: { number: r.number, day: r.day, origin: r.from }, limit: 1 })[0];
    if (!have) { ws.data.insert("flight", { number: r.number, day: r.day, origin: r.from, dest: r.to, departs: r.departs, plane_id: plane.id, tail: r.tail }); out.added++; continue; }
    const swap = have.plane_id !== plane.id, move = have.departs !== r.departs || have.dest !== r.to;
    if (move) { ws.data.update("flight", have.id, { departs: r.departs, dest: r.to }); out.moved++; }
    const { changed } = await changePlane(ws, have, plane, r.tail || (swap ? "" : have.tail));
    if (swap) { out.swapped++; out.chairs += changed.length; } else if (!move) out.same++;
  }
  ws.record("flights.read", `${rows.length} rows: ${out.added} new, ${out.swapped} with another plane`);
  return out;
}

/** Reads rows pasted from a spreadsheet or a CSV file. The first row names the columns. */
export function readRows(text: string): { rows: Record<string, string>[]; problem?: string } {
  const lines = text.replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim()); if (lines.length < 2) return { rows: [], problem: "Paste the row of column names and at least one flight." };
  const sep = ["\t", ";", ","].find((s) => lines[0].includes(s)) ?? ",", cut = (l: string) => { const out: string[] = []; let v = "", q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c === '"') { if (q && l[i + 1] === '"') { v += c; i++; } else q = !q; } else if (c === sep && !q) { out.push(v.trim()); v = ""; } else v += c; } return [...out, v.trim()]; };
  const names: Record<string, RegExp> = { number: /^(flight|number|flt|flight ?(no|number)\.?)$/i, day: /^(day|date)$/i, from: /^(from|origin|dep|departure airport)$/i, to: /^(to|dest|destination|arr)$/i, departs: /^(departs|std|time|departure|departure time)$/i, aircraft: /^(aircraft|plane|type|equipment|equip)$/i, tail: /^(tail|registration|reg|ship)$/i };
  const head = cut(lines[0]), at = Object.fromEntries(Object.entries(names).map(([k, r]) => [k, head.findIndex((h) => r.test(h))]));
  const miss = ["number", "day", "from", "to", "departs"].filter((k) => at[k] < 0); if (at.aircraft < 0 && at.tail < 0) miss.push("aircraft");
  if (miss.length) return { rows: [], problem: `We can't find the ${miss.length === 1 ? "column" : "columns"} ${miss.join(", ")}. The first row should read: flight, date, from, to, departs, aircraft, tail.` };
  const day = (s: string) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s); return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : s; }, time = (s: string) => { const m = /^(\d{1,2}):?(\d{2})$/.exec(s); return m ? `${m[1].padStart(2, "0")}:${m[2]}` : s; };
  return { rows: lines.slice(1).map((l) => { const v = cut(l), r = Object.fromEntries(Object.entries(at).map(([k, i]) => [k, i < 0 ? "" : v[i] ?? ""])); return { ...r, day: day(r.day), departs: time(r.departs) }; }) };
}

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
export const newKey = () => `ch_${randomBytes(24).toString("base64url")}`;

/** Later flights to the same airport, and whether the chair goes on each. */
export function others(data: Scoped, c: Open): { flight: FlightRow; plane: PlaneRow; ok: boolean; say: string }[] {
  const station = stationOf(data), now = `${c.flight.day} ${c.flight.departs}`;
  return data.list<FlightRow>("flight", { where: { origin: c.flight.origin, dest: c.flight.dest, off: 0 }, order: "day", limit: 2000 }).filter((f) => f.id !== c.flight.id && `${f.day} ${f.departs}` > now)
    .sort((a, b) => `${a.day} ${a.departs}`.localeCompare(`${b.day} ${b.departs}`)).slice(0, 6)
    .map((flight) => { const plane = data.get<PlaneRow>("plane", flight.plane_id), o = open(c.row, flight, plane, station); return { flight, plane, ok: !!o.fit.plan, say: headline(o.sheet, o.fit, station.units) }; });
}
export { planeDoors, sheetOf, status };

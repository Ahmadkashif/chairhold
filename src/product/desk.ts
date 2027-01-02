import { headline } from "../engine/say.ts";
import type { Sheet } from "../engine/types.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { AuditRow } from "../server/audit.ts";
import { type AskRow, type ChairRow, closed, type FlightRow, live, type Open, openChair, openFirst, type Photo, type SheetRow } from "./book.ts";
import { replaced } from "./earlier.ts";
import { assertReal } from "./odd.ts";
import { type Desk, others, settle } from "./flights.ts";
import type { ChairMove } from "./input.ts";
import { act } from "./moves.ts";

/** The next free tag number of this station. People may type the airline's own instead. */
export function nextTag(ws: Desk) { let n = ws.data.count("chair") + 1; const taken = db().prepare("select 1 from chair where workspace_id = ? and tag = ?"); while (taken.get(ws.id, `CH-${String(n).padStart(4, "0")}`)) n++; return `CH-${String(n).padStart(4, "0")}`; }

/** Keeps the chair's sizes and steps for the next time this model turns up. */
export function keepSheet(ws: Desk, sheet: Sheet, id: string | null): SheetRow {
  const old = id ? ws.data.find<SheetRow>("sheet", id) : ws.data.list<SheetRow>("sheet", { order: "name", limit: 5000 }).find((s) => s.name.toLowerCase() === sheet.name.toLowerCase());
  if (old) return old;
  ws.record("sheet.added", sheet.name);
  return ws.data.insert<SheetRow>("sheet", { name: sheet.name, code: sheet.code, data: sheet });
}

export async function moveChair(ws: Desk, id: string, m: ChairMove, by: string): Promise<Open> {
  const row = ws.data.get<ChairRow>("chair", id, "That chair"), c = openChair(ws.data, row);
  const save = async (set: Partial<ChairRow>, what: string, subject?: string, before?: unknown, after?: unknown) => { const next = ws.data.update<ChairRow>("chair", id, set); ws.record(what, `${row.tag}${subject ? `: ${subject}` : ""}`, before, after); return next; };
  if (m.do === "about") return openChair(ws.data, await save({ booking: m.booking, note: m.note }, "chair.changed", undefined, { booking: row.booking, note: row.note }, { booking: m.booking, note: m.note }));
  if (m.do === "sheet" || m.do === "answers") {
    if (!live(row.state)) throw new Oops(409, "This flight is over for the chair, so its record stays as it was.", "closed"); if (closed(c)) throw new Oops(409, openFirst, "closed");
    if (m.do === "sheet") assertReal({ sheet: m.sheet, units: c.station.units }); let sheet = m.do === "sheet" ? m.sheet : null, note = row.note;
    if (m.do === "answers") {
      const ask = ws.data.list<AskRow>("ask", { where: { chair_id: id }, limit: 1 })[0]; if (!ask?.answer) throw new Oops(409, "The passenger has not answered yet.");
      const a = JSON.parse(ask.answer) as { sheet: Sheet; words: string }; sheet = a.sheet; note = a.words || row.note; ws.data.update("ask", ask.id, { used_at: new Date().toISOString() });
    }
    await save({ sheet: JSON.stringify(sheet), note }, m.do === "answers" ? "answers.used" : "chair.measured", sheet!.name, m.do === "answers" ? { ...c.sheet, note: row.note } : c.sheet, m.do === "answers" ? { ...sheet, note } : sheet);
    await settle(ws, [c.flight], "chair"); return openChair(ws.data, ws.data.get<ChairRow>("chair", id));
  }
  if (m.do === "flight") {
    if (row.state === "loaded") throw new Oops(409, "The chair is on board. Take that step back first.", "order");
    if (!live(row.state) && row.state !== "left") throw new Oops(409, "This flight is over for the chair. Add it again for the next one.", "closed");
    if (c.marks.harm) throw new Oops(409, "Something went wrong on this flight, so the record stays with it. Add the chair again for the next one.", "closed");
    const to = ws.data.get<FlightRow>("flight", m.flight_id, "That flight"), was = { at: new Date().toISOString(), plane: c.plane.name, why: "flight", loaded: false };
    const set = { flight_id: to.id, state: "planned" as const, confirm: null, was: JSON.stringify(was), ticks: "[]", marks: JSON.stringify({ ...(c.marks.notice ? { notice: c.marks.notice } : {}) }) };
    return openChair(ws.data, await save(set, "chair.rebooked", `${to.number}, ${to.day}`, { flight: `${c.flight.number}, ${c.flight.day}`, ...replaced(c, set) }, { flight: `${to.number}, ${to.day}` }));
  }
  const d = act(c, m, by); return openChair(ws.data, await save(d.set, d.what, d.subject, replaced(c, d.set)));
}
export const photosOf = (r: ChairRow) => JSON.parse(r.photos) as Photo[];
export const linesFor = (workspaceId: string, tag: string) => db().prepare("select id, user_name, action, subject, before, after, at from audit where workspace_id = ? and (subject = ? or subject like ? escape '\\') order by id").all(workspaceId, tag, `${tag.replace(/[\\%_]/g, "\\$&")}: %`) as AuditRow[];
export { headline, others };

export type Tally = { carried: number; harm: number; damaged: number; late: number; lost: number; left: number; per100: number | null };
/** The chairs taken in a span of days, counted the way the monthly report asks: carried, and mishandled. */
export function tally(list: Open[]): Tally {
  const flown = list.filter((c) => c.marks.loaded), k = (x: string) => flown.filter((c) => c.marks.harm?.kind === x).length, harm = flown.filter((c) => c.marks.harm).length;
  return { carried: flown.length, harm, damaged: k("damaged"), late: k("late"), lost: k("lost"), left: list.filter((c) => c.row.state === "left").length, per100: flown.length ? Math.round((harm / flown.length) * 10000) / 100 : null };
}
export function chairsBetween(ws: Desk, from: string, to: string): Open[] {
  const ids = db().prepare("select c.id from chair c join flight f on f.id = c.flight_id where c.workspace_id = ? and f.workspace_id = c.workspace_id and f.day between ? and ? order by f.day desc, f.departs desc, c.tag limit 5000").all(ws.id, from, to) as { id: string }[];
  return ids.map(({ id }) => openChair(ws.data, ws.data.get<ChairRow>("chair", id)));
}

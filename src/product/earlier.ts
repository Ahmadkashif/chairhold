import { batteryName, both, chairSize, doorSize, type Units } from "../engine/say.ts";
import type { Door, Sheet } from "../engine/types.ts";
import type { AuditRow } from "../server/audit.ts";
import { db } from "../server/db.ts";
import type { ChairRow, Confirm, Marks, Open, Stamp } from "./book.ts";
import { when } from "./lines.ts";

type Value = string | object | null | undefined;
const read = (v: Value) => (typeof v === "string" ? JSON.parse(v) : v) as Record<string, unknown> | null;
/** What a step takes off a chair's record or writes over, with who wrote it and when. The history keeps it. */
export function replaced(c: Open, set: { [K in keyof ChairRow]?: Value | number }): Record<string, unknown> | undefined {
  const out: Record<string, unknown> = {}, same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  if (set.marks !== undefined) { const next = read(set.marks as Value) ?? {}; for (const [k, v] of Object.entries(c.marks)) if (v && !same(next[k], v)) out[k] = v; }
  if (c.confirm && set.confirm !== undefined && !same(read(set.confirm as Value), c.confirm)) out.confirm = c.confirm;
  if (c.ticks.length && set.ticks !== undefined && !same(read(set.ticks as Value), c.ticks)) out.ticks = c.ticks;
  return Object.keys(out).length ? out : undefined;
}

const names: [keyof Marks | "confirm", string][] = [["confirm", "Plan confirmed"], ["notice", "Notice of rights given"], ["loaded", "On board"], ["left", "Did not go"], ["told", "Passenger told"], ["offered", "Another flight offered"], ["unloaded", "Off the plane"], ["offTold", "Told it is off the plane"], ["back", "Back with the passenger"], ["harm", "Something went wrong"], ["claim", "Notice after mishandling given"]];
type Before = Partial<Marks> & { confirm?: Confirm; flight?: string; answer?: { sheet: Sheet; words: string } | null };
/** One line under a step of the history: what stood there before it. Empty when the step replaced nothing. */
export function earlier(ws: { id: string }, l: Pick<AuditRow, "before">): string {
  if (!l.before?.startsWith("{")) return "";
  const b = JSON.parse(l.before) as Before, out = names.flatMap(([k, name]) => { const s = b[k] as (Stamp & { why?: string; what?: string; kind?: string; plane?: string }) | undefined; return s?.by ? [`${name}${k === "confirm" ? ` for the ${s.plane}` : ""}${s.why ? `: ${s.why}` : s.what ? `: ${s.kind}, ${s.what}` : ""} (${s.by}, ${when(ws, s.at)})`] : []; });
  if (b.flight) out.unshift(`Flight ${b.flight}`);
  if (b.answer) out.push(`The passenger's answer: ${b.answer.sheet.name}, ${batteryName[b.answer.sheet.battery]}, ${both(b.answer.sheet.kg)}${b.answer.words ? `, “${b.answer.words}”` : ""}`);
  return out.length ? `Before: ${out.join("; ")}` : "";
}

type Checked = { confirmed_by: string | null; confirmed_at: string | null };
/** The versions of a handling sheet or a plane that somebody had checked before they were changed. */
export function checkedVersions(ws: { id: string }, of: "sheet" | "plane", id: string, u: Units): { id: number; checked: string; changed: string; lines: string[] }[] {
  const rows = db().prepare("select id, user_name, before, at from audit where workspace_id = ? and action = ? and case when json_valid(before) then json_extract(before, '$.id') = ? and json_extract(before, '$.confirmed_by') is not null else 0 end order by id desc limit 50").all(ws.id, `${of}.changed`, id) as Pick<AuditRow, "id" | "user_name" | "before" | "at">[];
  return rows.map((r) => {
    const b = JSON.parse(r.before!) as Checked & { name: string }, lines = of === "sheet" ? sheetLines(b as unknown as Sheet, u) : (b as unknown as { doors: Door[] }).doors.map((d) => `${d.name}: ${doorSize(d.w, u)} wide, ${doorSize(d.h, u)} high${d.kg ? `, ${both(d.kg)} at most` : ""}`);
    return { id: r.id, checked: `${b.name}. Checked by ${b.confirmed_by}, ${when(ws, b.confirmed_at!)}`, changed: `Changed by ${r.user_name}, ${when(ws, r.at)}`, lines };
  });
}
const sheetLines = (s: Sheet, u: Units) => [`${batteryName[s.battery]}, ${both(s.kg)}`, ...s.shapes.map((x) => `${x.name}: ${chairSize(x.size.l, u)} long, ${chairSize(x.size.w, u)} wide, ${chairSize(x.size.h, u)} high`)];

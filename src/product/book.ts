import { asks, judge, type Judged, mark, type Plan } from "../engine/fit.ts";
import { batteryPlan, type BatteryPlan } from "../engine/battery.ts";
import type { Units } from "../engine/say.ts";
import type { Door, Sheet } from "../engine/types.ts";
import type { Scoped } from "../server/scoped.ts";

export type StationRow = { id: string; units: Units; spare: number; airline: string; cro: string; claim: string; mail: number; feed_hash: string | null; feed_at: string | null };
export type PlaneRow = { id: string; name: string; type_key: string | null; tails: string; doors: string; note: string; confirmed_by: string | null; confirmed_at: string | null; finished_at: string | null };
export type SheetRow = { id: string; name: string; code: string; data: string; confirmed_by: string | null; confirmed_at: string | null; finished_at: string | null; updated_at: string };
export type FlightRow = { id: string; number: string; day: string; origin: string; dest: string; departs: string; plane_id: string; tail: string; swap: string | null; off: number; finished_at: string | null };
export type State = "planned" | "ready" | "loaded" | "left" | "unloaded" | "back";
export type ChairRow = { id: string; tag: string; flight_id: string; booking: string; note: string; sheet: string; state: State; confirm: string | null; was: string | null; marks: string; ticks: string; photos: string; created_at: string };
export type AskRow = { id: string; chair_id: string; answer: string | null; answered_at: string | null; used_at: string | null };

export type Stamp = { at: string; by: string };
/** What was done and by whom. `harm` is what went wrong with the chair while the airline had it. */
export type Marks = { notice?: Stamp; loaded?: Stamp; left?: Stamp & { why: string }; told?: Stamp; offered?: Stamp; unloaded?: Stamp; offTold?: Stamp; back?: Stamp; harm?: Stamp & { kind: "damaged" | "late" | "lost"; what: string }; claim?: Stamp };
export type Confirm = Stamp & { mark: string; plane: string; plan: Plan };
export type Was = { at: string; plane: string; why: "swap" | "doors" | "chair" | "flight"; loaded: boolean };
export type Photo = { id: string; when: "before" | "loaded" | "after" | "label"; at: string; by: string };

export const planeDoors = (p: PlaneRow) => JSON.parse(p.doors) as Door[];
export const sheetOf = (r: { sheet: string }) => JSON.parse(r.sheet) as Sheet;

export type Open = { row: ChairRow; sheet: Sheet; flight: FlightRow; plane: PlaneRow; station: StationRow; fit: Judged; battery: BatteryPlan; asks: ReturnType<typeof asks>; confirm: Confirm | null; was: Was | null; marks: Marks; ticks: string[]; photos: Photo[]; mark: string };

export function stationOf(data: Scoped): StationRow {
  return data.list<StationRow>("station", { order: "updated_at", limit: 1 })[0] ?? data.insert<StationRow>("station", {});
}
export function open(row: ChairRow, flight: FlightRow, plane: PlaneRow, station: StationRow): Open {
  const sheet = sheetOf(row), doors = planeDoors(plane), f = judge(sheet, doors, station.spare), marks = JSON.parse(row.marks) as Marks;
  return { row, sheet, flight, plane, station, fit: f, battery: batteryPlan(sheet, f.plan), asks: asks(sheet, f, plane.confirmed_by, station.units), confirm: row.confirm ? (JSON.parse(row.confirm) as Confirm) : null, was: row.was ? (JSON.parse(row.was) as Was) : null, marks, ticks: JSON.parse(row.ticks) as string[], photos: JSON.parse(row.photos) as Photo[], mark: mark(sheet, doors, station.spare) };
}
export function openChair(data: Scoped, row: ChairRow): Open {
  const flight = data.get<FlightRow>("flight", row.flight_id);
  return open(row, flight, data.get<PlaneRow>("plane", flight.plane_id), stationOf(data));
}

/** Before it is unloaded, the plan still matters. After that the record stands as it was. */
export const live = (s: State) => s === "planned" || s === "ready" || s === "loaded";
/** Nothing is left to do: the chair is back with the passenger, or the notice after mishandling was given. */
export const closed = (c: Pick<Open, "row" | "marks">) => (c.marks.harm ? !!c.marks.claim : c.row.state === "back");
export const openFirst = "This record is closed. Open it again first.";
export type Light = "stop" | "ask" | "go" | "done";
/** One word and one line for a list. */
export function status(c: Open): { light: Light; say: string } {
  const { row, marks, fit: f } = c;
  if (marks.harm) return { light: marks.claim ? "done" : "stop", say: { damaged: "Came back damaged", late: "Came back late", lost: "Lost" }[marks.harm.kind] + (marks.claim ? "" : ". Give the passenger the notice") };
  if (row.state === "back") return { light: "done", say: "Back with the passenger" };
  if (row.state === "unloaded") return { light: "go", say: "Off the plane, on its way to the passenger" };
  if (row.state === "left") return { light: "stop", say: marks.offered ? "Did not go. Rebooking offered" : "Did not go. Offer another flight" };
  if (c.flight.off) return { light: "stop", say: "Flight cancelled. Move the chair to another" };
  if (row.state === "loaded") return { light: "go", say: marks.told ? "On board, passenger told" : "On board. Tell the passenger" };
  if (row.state === "ready") return { light: "go", say: "Ready to load" };
  if (f.odd.length) return { light: "ask", say: `Check ${f.odd[0].of === "weight" ? "a weight" : "a size"} of the ${f.odd[0].what}. It looks like another unit` };
  if (f.verdict === "no") return { light: "stop", say: c.was ? `Does not fit the ${c.plane.name}` : "Does not fit" };
  if (c.battery.stop) return { light: "ask", say: c.battery.stop };
  if (c.was) return { light: "ask", say: { swap: "New plane: confirm the new plan", doors: "Door sizes changed: confirm again", chair: "Chair changed: confirm again", flight: "New flight: confirm the plan" }[c.was.why] };
  const first = c.asks.find((a) => a.key !== "weight"); if (first) return { light: "ask", say: first.say };
  return { light: "ask", say: "Check the plan and confirm" };
}

export type CardStep = { key: string; do: string; tool: string; bag: string };
export type Card = { before: CardStep[]; apart: CardStep[]; load: CardStep[]; back: CardStep[]; bags: string[]; captain: string };
/** The loader's steps, in the order the hands do them. */
export function card(sheet: Sheet, plan: Plan): Card {
  const b = batteryPlan(sheet, plan), shape = sheet.shapes[plan.shape], k = (p: string, list: Omit<CardStep, "key">[]) => list.map((x, i) => ({ key: `${p}${i}`, ...x })), one = (d: string) => ({ do: d, tool: "", bag: "" });
  // A battery is made safe first. Lifting it out waits until the owner's own steps have opened the chair.
  const apart = plan.shape ? shape.steps : [], held = sheet.hold.trim();
  const load = [
    one({ upright: "Keep it on its wheels. Never on its side or its back.", back: "Tip it back slowly, two people at least, until it lies on its back.", side: "Lay it on its side slowly, two people at least. Not on the side with the joystick." }[plan.way]),
    one(`Through the ${plan.door.toLowerCase()}, ${plan.heading === "straight" ? "narrow end first" : "sideways"}.`),
    one("Strap it so it can't roll or tip. Nothing on top of it, nothing leaning on it."),
  ];
  const back = [one("First off the plane. Bring it to the aircraft door unless the passenger asked for the baggage hall."), ...(plan.way === "upright" ? [] : [one("Set it back on its wheels.")]), ...[...apart].reverse().map((s) => ({ do: `Undo: ${s.do}`, tool: s.tool, bag: s.bag ? `Put back: ${s.bag}` : "" })), ...(b.steps.some((s) => s.bag) ? [one("Put the battery back and connect it.")] : sheet.battery === "none" ? [] : [one("Switch it back on and check that it drives.")]), one("Look it over with the passenger before you leave.")];
  return { before: k("b", b.steps.map((s) => ({ do: s.do, tool: "", bag: s.bag }))), apart: k("a", apart), load: k("l", [...(held ? [one(held)] : []), ...load]), back: k("r", back), bags: [...b.steps, ...apart].map((s) => s.bag).filter(Boolean), captain: b.captain };
}

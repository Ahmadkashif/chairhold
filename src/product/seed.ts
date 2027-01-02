import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chairs } from "../engine/chairs.ts";
import { planeType } from "../engine/doors.ts";
import type { Sheet } from "../engine/types.ts";
import { record } from "../server/audit.ts";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import { today } from "../server/zone.ts";
import { type ChairRow, type FlightRow, openChair, type PlaneRow, type Photo, type SheetRow } from "./book.ts";
import { changePlane, type Desk } from "./flights.ts";
import { act } from "./moves.ts";

const real = (key: string, more: Partial<Sheet> = {}): Sheet => ({ ...chairs.find((c) => c.key === key)!.sheet, ...more });
const made = (name: string, more: Partial<Sheet>): Sheet => ({ name, kind: "manual", kg: 12, battery: "none", wh: null, packs: 1, code: "", turn: "side", turnBy: "Owner, at check-in", off: "", hold: "Hold it by the frame, never by the wheels or the footrest.", shapes: [{ name: "As ridden", size: { l: 860, w: 620, h: 780 }, steps: [] }], from: "Made-up sample", link: "", ...more });

export const sampleChairs = {
  rigid: made("Sample Rigid 1", { shapes: [{ name: "As ridden", size: { l: 860, w: 620, h: 780 }, steps: [] }, { name: "Backrest down, wheels off", size: { l: 760, w: 480, h: 420 }, steps: [{ do: "Fold the backrest down.", tool: "", bag: "" }, { do: "Press the button in each hub and pull the wheels off.", tool: "", bag: "Two wheels, in the owner's cover" }] }] }),
  wet: made("Sample Hauler 5", { kind: "power", kg: 142, battery: "spillable", turn: "no", turnBy: "", off: "Key out, then the red switch under the seat to off.", hold: "Push it by the bar at the back. Never by the armrests.", shapes: [{ name: "As ridden", size: { l: 1090, w: 640, h: 1120 }, steps: [] }, { name: "Backrest folded", size: { l: 980, w: 640, h: 760 }, steps: [{ do: "Pull the two pins and fold the backrest forward.", tool: "", bag: "" }, { do: "Lift the headrest out.", tool: "", bag: "Headrest" }] }] }),
  glide: made("Sample Glide 3", { kind: "folding-power", kg: 31.5, battery: "lithium-out", wh: 240, code: "00614141424450", turn: "back", turnBy: "Owner, by phone", off: "Hold the round button until the light goes out.", hold: "Lift it by the two frame tubes, one person on each side.", shapes: [{ name: "As ridden", size: { l: 990, w: 600, h: 930 }, steps: [] }, { name: "Folded", size: { l: 620, w: 600, h: 780 }, steps: [{ do: "Pull the red strap under the seat until the frame clicks shut.", tool: "", bag: "" }] }] }),
};

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every person, booking and flight is made up. */
export async function seedSample({ id, data }: { id: string; data: Scoped }) {
  const first = Date.parse(today({ id })), day = (n: number) => new Date(first + n * 86400_000).toISOString().slice(0, 10);
  const now = Date.now(), at = (hours: number) => new Date(now + hours * 3600_000).toISOString();
  const desk = (name: string): Desk & { name: string } => ({ id, data, name, record: (a, ...rest) => record({ workspaceId: id, userId: null, userName: name }, a, ...rest) });
  const dana = desk("Dana, passenger desk"), sam = desk("Sam, ramp lead");
  data.insert("station", { airline: "Sample Air", cro: "Ask at any Sample Air desk, call 412-555-0137 or write to access@example.com, day and night.", claim: "Fill in the form at any Sample Air desk, or write to chairs@example.com." });

  const plane = (key: string, tails: string, checked: boolean) => { const t = planeType(key)!; return data.insert<PlaneRow>("plane", { name: t.name, type_key: key, doors: t.doors.map((d) => ({ ...d, kg: null })), note: t.note, tails, ...(checked ? { confirmed_by: "Sam, ramp lead", confirmed_at: at(-900) } : {}) }); };
  const p737 = plane("737", "N901ZZ N902ZZ", true), a220 = plane("a220", "N220ZZ", true), e175 = plane("e175", "N175ZZ", true), crj = plane("crj900", "N900ZZ", true); plane("a320", "", false);
  const flight = (number: string, d: number, origin: string, dest: string, departs: string, p: PlaneRow, tail = "") => data.insert<FlightRow>("flight", { number, day: day(d), origin, dest, departs, plane_id: p.id, tail });
  const f412 = flight("ZZ 412", 0, "PIT", "ORD", "14:35", p737, "N901ZZ"), f418 = flight("ZZ 418", 0, "PIT", "ORD", "18:20", p737, "N902ZZ"), f230 = flight("ZZ 230", 0, "PIT", "CLT", "15:10", crj, "N900ZZ"), f77 = flight("ZZ 77", 0, "PIT", "BOS", "13:05", e175, "N175ZZ");
  flight("ZZ 412", 1, "PIT", "ORD", "14:35", p737); const f51 = flight("ZZ 51", -1, "PIT", "DEN", "09:15", p737, "N902ZZ"), f63 = flight("ZZ 63", -2, "PIT", "SEA", "11:40", p737, "N901ZZ"), f88 = flight("ZZ 88", -3, "PIT", "MIA", "16:00", crj, "N900ZZ"), f12 = flight("ZZ 12", -5, "PIT", "ORD", "07:20", e175, "N175ZZ");

  const { rigid, wet, glide } = sampleChairs, m3 = real("m3");
  const sheet = (s: Sheet, by = "") => data.insert<SheetRow>("sheet", { name: s.name, code: s.code, data: s, ...(by ? { confirmed_by: by, confirmed_at: at(-700) } : {}) });
  sheet(m3, "Sam, ramp lead"); sheet(rigid, "Dana, passenger desk"); sheet(wet, "Sam, ramp lead"); sheet(glide, "Dana, passenger desk"); sheet(real("ryley"));

  let n = 0;
  type Mv = Parameters<typeof act>[1];
  const chair = (s: Sheet, f: FlightRow, booking: string, hours: number, moves: [Mv, Desk & { name: string }, number][], note = "") => {
    const tag = `CH-${String(++n).padStart(4, "0")}`; let row = data.insert<ChairRow>("chair", { tag, flight_id: f.id, booking, sheet: s, note, created_at: at(hours) }); dana.record("chair.added", `${tag}: ${s.name}`);
    for (const [m, who, h] of moves) { const d = act(openChair(data, row), m, who.name, at(hours + h)); row = data.update<ChairRow>("chair", row.id, d.set); who.record(d.what, `${tag}${d.subject ? `: ${d.subject}` : ""}`); }
    return row;
  };
  const go = (m: Mv["do"]) => ({ do: m }) as Mv, whole: [Mv, Desk & { name: string }, number][] = [[go("notice"), dana, 0.1], [{ do: "confirm", weight: true }, sam, 0.5], [go("loaded"), sam, 2], [go("told"), dana, 2.2], [go("unloaded"), sam, 5], [go("off-told"), dana, 5.1], [go("back"), sam, 5.4]];
  chair(rigid, f12, "K4TT2M", -122, whole); chair(glide, f88, "R9WLQ3", -76, whole);
  const harmed = chair(wet, f63, "T7NN4D", -53, [...whole.slice(0, 5), [{ do: "harm", kind: "damaged", what: "Left armrest bent and the joystick bracket cracked. Seen at the aircraft door in Seattle." }, sam, 5.3], [go("claim"), dana, 5.6]]);
  chair(m3, f51, "B2XKQ8", -30, whole);
  chair(glide, f51, "H5CCV1", -29, [...whole.slice(0, 2), [{ do: "left", why: "The bag with the battery came too late to the gate." }, sam, 2], [go("told"), dana, 2.1], [go("offered"), dana, 2.2]]);
  const boarded = chair(rigid, f77, "Q8JDL6", -3, whole.slice(0, 4)); chair(wet, f230, "M3FFP7", -2.5, whole.slice(0, 2));
  chair(glide, f230, "W6RZT4", -1, []);
  chair(m3, f412, "Z2PLN9", -4, whole.slice(0, 2), "Please keep it on its wheels. The joystick swings in and clips to the armrest. Call me at the gate before you lift anything.");
  const asked = chair(real("ryley"), f418, "V1GHS5", -1.5, []);
  data.insert("ask", { chair_id: asked.id, answered_at: at(-0.4), answer: { sheet: { ...real("ryley"), battery: "sealed", off: "Key out of the joystick.", from: "The passenger", link: "" }, words: "The seat lifts straight up when you pull the lever at the front. Please keep the seat and the base together." } });
  record({ workspaceId: id, userId: null, userName: "Passenger (by link)" }, "answers.given", asked.tag);

  const label = new Uint8Array(readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "public/sample-label.jpg")));
  for (const [c, when] of [[boarded, "label"], [harmed, "label"]] as const) { const f = await saveFile(id, null, { name: `label-${c.tag}.jpg`, bytes: label }), p: Photo = { id: f.id, when, at: c.created_at, by: "Dana, passenger desk" }; data.update("chair", c.id, { photos: [p] }); }
  // Ninety minutes before departure the airline puts a smaller plane on ZZ 412.
  await changePlane(desk("Flight feed"), f412, a220, "N220ZZ");
}

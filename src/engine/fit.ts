import { doorOdds, exact, type Odd, sheetOdds } from "./odd.ts";
import { oddText, type Units, weight } from "./say.ts";
import type { Door, Sheet, Size, Turn } from "./types.ts";

export type Way = "upright" | "back" | "side";
/** Which end goes in first: the narrow way (feet or back first), or sideways. */
export type Heading = "straight" | "sideways";
export type Verdict = "fits" | "tight" | "no";
export type Plan = {
  door: string; shape: number; way: Way; heading: Heading;
  /** The face that meets the opening, and how far the chair reaches into the hold. */
  high: number; across: number; long: number;
  /** Space left over the top, and left in all from side to side. Below zero means it does not go through. */
  over: number; beside: number;
  /** Space left behind it, when the hold is short. */
  behind: number | null;
  /** What was missing, so that the weight could not be compared: the door's limit or the chair's weight. */
  unweighed: "limit" | "chair" | null;
  batteryOut: boolean;
  verdict: Verdict;
};
export type Stop = { door: string; why: "high" | "wide" | "deep" | "room" | "heavy"; short: number; plan: Plan };
export type Fit = {
  verdict: Verdict;
  /** What to do, or null when nothing works. */
  plan: Plan | null;
  /** The best answer for each door, in the order the doors were given. */
  doors: { door: string; plan: Plan | null; stop: Stop | null }[];
  /** What comes nearest when nothing works. */
  nearest: Stop | null;
  /** It would go if someone who may decide says the chair can be turned this far. */
  ifTurned: Plan | null;
};

/** Space we want over the top, and on each side, before we call it a fit. Below it the answer is "tight". */
export const SPARE = 20;
const ways: Way[] = ["upright", "back", "side"];
const allowed = (turn: Turn): Way[] => (turn === "no" ? ["upright"] : turn === "back" ? ["upright", "back"] : ways);

/** The chair's outer box after it is turned. Tipped back, its height lies along the floor and its length stands up. */
export function turned({ l, w, h }: Size, way: Way): Size {
  return way === "upright" ? { l, w, h } : way === "back" ? { l: h, w, h: l } : { l, w: h, h: w };
}

function look(sheet: Sheet, door: Door, spare: number, ways: Way[]): { plans: Plan[]; stops: Stop[] } {
  const plans: Plan[] = [], stops: Stop[] = [];
  sheet.shapes.forEach((shape, i) => {
    for (const way of ways) for (const heading of ["straight", "sideways"] as const) {
      const box = turned(shape.size, way), across = heading === "straight" ? box.w : box.l, long = heading === "straight" ? box.l : box.w;
      const over = exact(door.h - box.h), beside = exact(door.w - across), inside = door.room === null ? Infinity : exact(door.room - box.h), depth = door.deep === null ? Infinity : exact(door.deep - long);
      const verdict: Verdict = Math.min(over, beside, inside, depth) < 0 ? "no" : Math.min(over, beside / 2, inside, depth) < spare ? "tight" : "fits";
      const plan: Plan = { door: door.name, shape: i, way, heading, high: box.h, across, long, over: exact(Math.min(over, inside)), beside: exact(beside), behind: door.deep === null ? null : exact(depth), unweighed: sheet.kg === null ? "chair" : door.kg === null ? "limit" : null, batteryOut: sheet.battery === "spillable" && way !== "upright", verdict };
      const heavy = door.kg !== null && sheet.kg !== null && sheet.kg > door.kg;
      if (verdict !== "no" && !heavy) { plans.push(plan); continue; }
      const worst = ([["high", over], ["wide", beside], ["room", inside], ["deep", depth]] as const).reduce((a, b) => (b[1] < a[1] ? b : a));
      stops.push(worst[1] < 0 ? { door: door.name, why: worst[0], short: -worst[1], plan } : { door: door.name, why: "heavy", short: Math.ceil(sheet.kg! - door.kg!), plan });
    }
  });
  return { plans, stops };
}

/** Least harm first: on its wheels before turned, room to spare before tight, then no tools, then fewer steps, then the roomier door. */
function order(sheet: Sheet) {
  const work = (p: Plan) => { const s = sheet.shapes[p.shape].steps; return [s.filter((x) => x.tool).length, p.shape === 0 ? 0 : Math.max(1, s.length)]; };
  const key = (p: Plan) => [ways.indexOf(p.way), p.verdict === "tight" ? 1 : 0, ...work(p), p.heading === "straight" ? 0 : 1, -Math.min(p.over, p.beside / 2)];
  return (a: Plan, b: Plan) => { const x = key(a), y = key(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };
}
/** The stop that misses by least. Weight comes first: the chair does go through that door, so the limit is the one thing to ask about. */
const near = (stops: Stop[]) => [...stops].sort((a, b) => Number(b.why === "heavy") - Number(a.why === "heavy") || a.short - b.short)[0] ?? null;

export function fit(sheet: Sheet, doors: Door[], spare = SPARE): Fit {
  const may = allowed(sheet.turn), by = order(sheet), all: Plan[] = [], stops: Stop[] = [];
  const each = doors.map((d) => {
    const r = look(sheet, d, spare, may), plan = r.plans.sort(by)[0] ?? null;
    // A door that is too weak is too weak in every shape, so say that and not a size.
    const heavy = d.kg !== null && sheet.kg !== null && sheet.kg > d.kg ? r.stops.find((s) => s.why === "heavy") : undefined;
    const stop = plan ? null : heavy ?? near(r.stops);
    if (plan) all.push(plan); if (stop) stops.push(stop);
    return { door: d.name, plan, stop };
  });
  const plan = all.sort(by)[0] ?? null;
  const more = plan ? null : doors.flatMap((d) => look(sheet, d, spare, ways).plans).sort(by)[0] ?? null;
  return { verdict: plan?.verdict ?? "no", plan, doors: each, nearest: plan ? null : near(stops), ifTurned: more };
}

export type Judged = Fit & { odd: Odd[] };
/** The answer for a real chair and plane. A size that no chair or door has is a question first, and no "Fits" comes before somebody settled it. */
export function judge(sheet: Sheet, doors: Door[], spare = SPARE): Judged {
  const odd = [...sheetOdds(sheet), ...doors.flatMap(doorOdds)];
  if (!odd.length) return { ...fit(sheet, doors, spare), odd };
  return { verdict: "no", plan: null, doors: doors.map((d) => ({ door: d.name, plan: null, stop: null })), nearest: null, ifTurned: null, odd };
}

/** The same chair and plane give the same text. When it differs from what a person confirmed, they have to look again. */
export const mark = (sheet: Sheet, doors: Door[], spare: number) => JSON.stringify([sheet.kg, sheet.battery, sheet.wh, sheet.packs, sheet.turn, sheet.shapes.map((s) => [s.size.l, s.size.w, s.size.h, s.steps.map((x) => [x.do, x.tool, x.bag])]), sheet.off, sheet.hold, doors.map((d) => [d.name, d.w, d.h, d.kg, d.deep, d.room]), spare]);

/** What still has to be found out before a person may confirm. */
export function asks(sheet: Sheet, f: Judged, doorsBy: string | null, u: Units): { key: "size" | "weight" | "doors" | "kg" | "battery" | "wh" | "turn" | "tape"; say: string }[] {
  const out: ReturnType<typeof asks> = [], p = f.plan;
  if (f.odd.length) out.push({ key: "size", say: oddText(f.odd[0], u) });
  if (!doorsBy) out.push({ key: "doors", say: "Nobody here has checked this plane's door sizes yet." });
  if (sheet.kg === null) out.push({ key: "kg", say: "Weigh the chair, or find the weight on its label." });
  if (sheet.battery === "ask") out.push({ key: "battery", say: "Ask what kind of battery it has." });
  if (sheet.battery === "lithium-out" && sheet.wh === null) out.push({ key: "wh", say: "Read the watt-hours (Wh) on the battery." });
  if (p && p.way !== "upright" && !sheet.turnBy.trim()) out.push({ key: "turn", say: "Write down who said this chair may be tipped." });
  if (p?.unweighed === "limit") out.push({ key: "weight", say: `The ${weight(sheet.kg!, u)} of this chair was not compared: no limit is stored for the ${p.door.toLowerCase()}.` });
  if (p?.verdict === "tight") out.push({ key: "tape", say: "It is tight. Put a tape on the chair and on the door, then confirm." });
  return out;
}

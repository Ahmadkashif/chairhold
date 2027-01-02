import type { Judged, Plan, Stop } from "./fit.ts";
import type { Odd } from "./odd.ts";
import type { Battery, Kind, Sheet, Turn } from "./types.ts";

export type Units = "in" | "cm";
const per = { in: 25.4, cm: 10 };
/** The figure as it was typed, to a thousandth, or null when a maker's millimetres make no such figure in this unit. */
export const typed = (mm: number, u: Units) => { const n = (mm / per[u]) * 1000, whole = Math.round(n); return Math.abs(n - whole) < 0.005 ? whole / 1000 : null; };
/** A chair's size rounds up and an opening rounds down, so a rounded figure never hides a clash. A typed figure stays as it was typed. */
export const chairSize = (mm: number, u: Units) => `${typed(mm, u) ?? Math.ceil((mm / per[u]) * 10) / 10} ${u}`;
export const doorSize = (mm: number, u: Units) => `${typed(mm, u) ?? Math.floor((mm / per[u]) * 10) / 10} ${u}`;
/** The difference between the two printed figures, so a reader who does the sum gets the same answer. */
const gap = (big: string, small: string) => `${Math.max(0, Math.round((parseFloat(big) - parseFloat(small)) * 1000)) / 1000} ${big.split(" ")[1]}`;
export const spare = (p: Plan, u: Units) => gap(doorSize(p.high + p.over, u), chairSize(p.high, u));
export const weight = (kg: number, u: Units) => (u === "in" ? `${Math.round(kg * 2.20462)} lb` : `${Math.round(kg * 10) / 10} kg`);
export const both = (kg: number | null) => kg === null ? "Not known" : `${Math.round(kg * 2.20462)} lb (${Math.round(kg * 10) / 10} kg)`;

export const batteryName: Record<Battery, string> = { ask: "Not known yet", none: "No battery", sealed: "Sealed battery (gel or AGM)", spillable: "Wet battery that can spill", "lithium-in": "Lithium battery, stays in the chair", "lithium-out": "Lithium battery, comes out" };
export const kindName: Record<Kind, string> = { power: "Power chair", "folding-power": "Folding power chair", scooter: "Scooter", manual: "Manual chair, rigid", "manual-folding": "Manual chair, folding" };
export const turnName: Record<Turn, string> = { no: "Keep it on its wheels", back: "May be tipped on its back", side: "May be tipped back or laid on its side" };

export const wayName = (p: Plan) => ({ upright: "Upright, on its wheels", back: "Tipped on its back", side: "Laid on its side" })[p.way];
export const headingName = (p: Plan) => (p.heading === "straight" ? "narrow end first" : "sideways through the door");

export function stopText(s: Stop, u: Units): string {
  const size = s.why === "wide" ? s.plan.across : s.why === "deep" ? s.plan.long : s.plan.high, by = s.why === "heavy" ? "" : gap(chairSize(size, u), doorSize(size - s.short, u));
  return s.why === "high" ? `${chairSize(s.plan.high, u)} high, and the ${s.door.toLowerCase()} is ${doorSize(s.plan.high - s.short, u)}. Too high by ${by}.`
    : s.why === "wide" ? `${chairSize(s.plan.across, u)} across, and the ${s.door.toLowerCase()} is ${doorSize(s.plan.across - s.short, u)} wide. Too wide by ${by}.`
    : s.why === "room" ? `${chairSize(s.plan.high, u)} high, and there is only ${doorSize(s.plan.high - s.short, u)} inside the hold. Too high by ${by}.`
    : s.why === "deep" ? `${chairSize(s.plan.long, u)} long, and the hold is ${doorSize(s.plan.long - s.short, u)} deep there. Too long by ${by}.`
    : `Too heavy for the ${s.door.toLowerCase()} by ${weight(s.short, u)}.`;
}
/** Said beside the result itself: a missing weight is not a light chair. */
export const notWeighed = (p: Plan) => (p.unweighed ? ` Weight was not compared: ${p.unweighed === "limit" ? "no limit is stored for this door" : "the chair's weight is not known"}.` : "");
/** The question about a size or a weight that nothing real has. */
export function oddText(o: Odd, u: Units): string {
  const what = o.what === "door" ? `The ${o.name.toLowerCase()}` : o.of === "weight" ? "The chair" : `“${o.name}”`, than = `we know no ${o.what === "door" ? "cargo door" : "chair of its kind"}`;
  const unit = o.small && u === "cm" ? (o.of === "weight" ? "" : "inches") : !o.small && u === "in" ? (o.of === "weight" ? "" : "centimeters") : "", kg = o.small === (u === "in") ? (u === "in" ? "kilograms" : "pounds") : "";
  const ask = (o.of === "weight" ? kg : unit) ? `Is this in ${o.of === "weight" ? kg : unit}?` : "Was it typed in another unit?";
  if (o.of === "weight") return `${what} ${o.what === "door" ? "takes" : "weighs"} ${weight(o.kg!, u)} here, and ${than} ${o.what === "door" ? "with such a limit" : o.small ? "that light" : "that heavy"}. ${ask}`;
  return `${what} is ${o.size.map((x) => chairSize(x, u).split(" ")[0]).join(" x ")} ${u} here, and ${than} that ${o.small ? "small" : "large"}. ${ask}`;
}
/** One sentence for the desk: what to do with this chair on this plane. */
export function headline(sheet: Sheet, f: Judged, u: Units): string {
  const p = f.plan;
  if (f.odd.length) return oddText(f.odd[0], u);
  if (!p) return f.nearest ? `Does not fit. At best it is ${stopText(f.nearest, u).replace(/^./, (c) => c.toLowerCase())}` : "This plane has no cargo door here yet.";
  const shape = p.shape ? `${sheet.shapes[p.shape].name}, ` : "", door = `the ${p.door.toLowerCase()}`, short = p.verdict === "tight" && p.behind !== null && p.behind < Math.min(p.over, p.beside / 2);
  return `${p.verdict === "tight" ? "Tight" : "Fits"} through ${door}: ${(shape + wayName(p)).replace(/^./, (c) => c.toLowerCase()).replace(", Upright", ", upright").replace(", Tipped", ", tipped").replace(", Laid", ", laid")}. ${short ? gap(doorSize(p.long + p.behind!, u), chairSize(p.long, u)) : spare(p, u)} to spare over the ${short ? "length" : "top"}.${notWeighed(p)}`;
}

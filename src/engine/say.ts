import type { Fit, Plan, Stop } from "./fit.ts";
import type { Battery, Kind, Sheet, Turn } from "./types.ts";

export type Units = "in" | "cm";
/** A chair's size rounds up and an opening rounds down, so a rounded figure never hides a clash. */
export const chairSize = (mm: number, u: Units) => (u === "in" ? `${(Math.ceil(mm / 2.54 - 1e-6) / 10).toFixed(1).replace(/\.0$/, "")} in` : `${(Math.ceil(mm - 1e-6) / 10).toFixed(1).replace(/\.0$/, "")} cm`);
export const doorSize = (mm: number, u: Units) => (u === "in" ? `${(Math.floor(mm / 2.54 + 1e-6) / 10).toFixed(1).replace(/\.0$/, "")} in` : `${(Math.floor(mm + 1e-6) / 10).toFixed(1).replace(/\.0$/, "")} cm`);
/** The difference between the two printed figures, so a reader who does the sum gets the same answer. */
const gap = (big: string, small: string) => `${(Math.max(0, Math.round((parseFloat(big) - parseFloat(small)) * 10)) / 10).toFixed(1).replace(/\.0$/, "")} ${big.split(" ")[1]}`;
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
/** One sentence for the desk: what to do with this chair on this plane. */
export function headline(sheet: Sheet, f: Fit, u: Units): string {
  const p = f.plan;
  if (!p) return f.nearest ? `Does not fit. At best it is ${stopText(f.nearest, u).replace(/^./, (c) => c.toLowerCase())}` : "This plane has no cargo door here yet.";
  const shape = p.shape ? `${sheet.shapes[p.shape].name}, ` : "", door = `the ${p.door.toLowerCase()}`;
  return `${p.verdict === "tight" ? "Tight" : "Fits"} through ${door}: ${(shape + wayName(p)).replace(/^./, (c) => c.toLowerCase()).replace(", Upright", ", upright").replace(", Tipped", ", tipped").replace(", Laid", ", laid")}. ${spare(p, u)} to spare over the top.`;
}

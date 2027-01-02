import type { Door, Sheet, Size } from "./types.ts";

/**
 * Sizes that no real chair or cargo door has. They are nearly always inches typed as centimeters, or the other way round.
 * The limits lie outside every published chair and door we know. Crossing one is a question and not a refusal: a person can say that the figures are right.
 */
export type Odd = { of: "size" | "weight"; what: "chair" | "door"; name: string; size: number[]; kg: number | null; small: boolean; key: string };

const IN = 2.54, LB = 2.20462;
/** Lengths are kept to a ten-thousandth of a millimeter, so a typed 34.125 in comes back as 34.125 in. */
export const exact = (mm: number) => Math.round(mm * 1e4) / 1e4;
const times = (mm: number, small: boolean) => exact(small ? mm * IN : mm / IN);
const dims = ({ l, w, h }: Size) => [l, w, h];

/** -1 for too small, 1 for too large, 0 for a size that a real chair has. */
function chairSide(s: Sheet, i: number): number {
  const z = s.shapes[i].size, all = dims(z);
  if (z.l > 1800 || z.w > 1100 || z.h > 1600) return 1;
  if (i) return Math.max(...all) < 500 || Math.min(...all) < 150 ? -1 : 0;
  return z.h < (s.kind.startsWith("manual") ? 550 : 600) || z.l < 500 || z.w < 350 ? -1 : 0;
}
const weights: Record<Sheet["kind"], [number, number]> = { power: [10, 280], "folding-power": [10, 120], scooter: [10, 250], manual: [4, 100], "manual-folding": [4, 100] };
function doorSide(d: Door): number {
  const inner = [d.deep, d.room].filter((x) => x !== null);
  if (d.w > 2000 || d.h > 2000 || (d.room ?? 0) > 2000) return 1;
  // The smallest cargo door we know opens more than half a square meter.
  return d.w < 500 || d.h < 500 || d.w * d.h < 450_000 || inner.some((x) => x < 500) ? -1 : 0;
}
const open = (sure: string[] | undefined, list: Odd[]) => list.filter((o) => !sure?.includes(o.key));

export function sheetOdds(s: Sheet): Odd[] {
  const out: Odd[] = [];
  s.shapes.forEach((x, i) => { const side = dims(x.size).every(Boolean) ? chairSide(s, i) : 0; if (side) out.push({ of: "size", what: "chair", name: x.name, size: dims(x.size), kg: null, small: side < 0, key: dims(x.size).join("x") }); });
  const [low, top] = weights[s.kind];
  if (s.kg !== null && (s.kg < low || s.kg > top)) out.push({ of: "weight", what: "chair", name: s.name, size: [], kg: s.kg, small: s.kg < low, key: `${s.kg} kg` });
  return open(s.sure, out);
}
export function doorOdds(d: Door): Odd[] {
  const out: Odd[] = [], side = d.w && d.h ? doorSide(d) : 0;
  if (side) out.push({ of: "size", what: "door", name: d.name, size: [d.w, d.h, d.deep, d.room].filter((x) => x !== null), kg: null, small: side < 0, key: [d.w, d.h, d.deep ?? "", d.room ?? ""].join("x") });
  if (d.kg !== null && (d.kg < 45 || d.kg > 2000)) out.push({ of: "weight", what: "door", name: d.name, size: [], kg: d.kg, small: d.kg < 45, key: `${d.kg} kg` });
  return open(d.sure, out);
}
/** A person said that these figures are right. Other figures are asked about again. */
export const settled = (sure: string[] | undefined, odds: Odd[]) => [...new Set([...(sure ?? []), ...odds.map((o) => o.key)])].slice(-12);

/** The same figures read in the other unit, or null when that does not make a real chair either. */
export function swapped(s: Sheet, o: Odd): Sheet | null {
  const next: Sheet = o.of === "weight" ? { ...s, kg: Math.round((o.small ? s.kg! * LB : s.kg! / LB) * 10) / 10 }
    : { ...s, shapes: s.shapes.map((x) => ({ ...x, size: { l: times(x.size.l, o.small), w: times(x.size.w, o.small), h: times(x.size.h, o.small) } })) };
  if (!sheetOdds(next).some((x) => x.of === o.of)) return next;
  // Perhaps only one shape was typed in the other unit.
  const one = { ...s, shapes: s.shapes.map((x, i) => (dims(x.size).join("x") === o.key ? next.shapes[i] : x)) };
  return o.of === "weight" || sheetOdds(one).some((x) => x.of === "size" && x.key === dims(next.shapes[s.shapes.findIndex((y) => dims(y.size).join("x") === o.key)].size).join("x")) ? null : one;
}
export function swappedDoor(d: Door): Door | null {
  const o = doorOdds(d).find((x) => x.of === "size"); if (!o) return null;
  const t = (x: number | null) => (x === null ? null : times(x, o.small)), next = { ...d, w: times(d.w, o.small), h: times(d.h, o.small), deep: t(d.deep), room: t(d.room) };
  return doorOdds(next).some((x) => x.of === "size") ? null : next;
}
export const bare = (doors: Door[]) => doors.map(({ sure: _, ...d }) => d);

/** Prints the figures in the README. Run: npm run measure */
import { chairs } from "../src/engine/chairs.ts";
import { planeTypes } from "../src/engine/doors.ts";
import { fit } from "../src/engine/fit.ts";

const free = planeTypes.map((p) => ({ ...p, doors: p.doors.map((d) => ({ ...d, kg: null })) }));
let pairs = 0, ride = 0, ours = 0, wrongNo = 0, wrongYes = 0, tight = 0, more = 0;
const by: Record<string, { ride: number; ours: number; tight: number }> = {}, lost: string[] = [];
for (const p of free) {
  by[p.short] = { ride: 0, ours: 0, tight: 0 };
  for (const { sheet: s } of chairs) {
    pairs++;
    // The simple way: the size on the brochure's first line, on its wheels, against the largest door.
    const a = s.shapes[0].size, big = p.doors.reduce((x, y) => (y.h > x.h ? y : x)), simple = a.h <= big.h && Math.min(a.w, a.l) <= big.w;
    const f = fit(s, p.doors), yes = f.verdict !== "no";
    if (simple) { ride++; by[p.short].ride++; } if (yes) { ours++; by[p.short].ours++; } if (f.verdict === "tight") { tight++; by[p.short].tight++; }
    if (!simple && yes) wrongNo++; if (simple && !yes) wrongYes++;
    if (simple && f.plan && f.plan.shape > 0) more++;
    if (!yes) lost.push(`${s.name} on ${p.short}: ${f.nearest!.why} by ${f.nearest!.short} mm`);
  }
}
console.log({ chairs: chairs.length, planes: free.length, pairs, simpleSaysYes: ride, weSayYes: ours, refusedThoughItFolds: wrongNo, simpleYesWeNo: wrongYes, tight, simpleYesButTight: more });
console.table(by);
console.log(lost.join("\n"));
// Doors where two public sources print different heights: how many answers change with the source you happen to open.
const other: Record<string, number> = { e175: 1000, e190: 1000, crj200: 1090, "737": 838, a319: 1240, a320: 1240, a321: 1240 };
let flip = 0, seen = 0;
for (const [k, h] of Object.entries(other)) { const p = free.find((x) => x.key === k)!; for (const { sheet } of chairs) { seen++; const d = [p.doors[0]], a = fit(sheet, d).plan?.shape ?? -1, b = fit(sheet, d.map((x) => ({ ...x, h }))).plan?.shape ?? -1; if (a !== b) flip++; } }
console.log({ pairsWithTwoSources: seen, answerDependsOnSource: flip });

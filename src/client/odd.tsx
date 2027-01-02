"use client";
import { doorOdds, type Odd, settled, sheetOdds, swapped, swappedDoor } from "@/engine/odd";
import { oddText, type Units } from "@/engine/say";
import type { Door, Sheet } from "@/engine/types";

const other = (o: Odd) => (o.of === "weight" ? (o.small ? "kilograms" : "pounds") : o.small ? "inches" : "centimeters");
type One = { text: string; unit: string; change: (() => void) | null; keep: () => void };
/** A size that no chair or door has: read it in the other unit, or say that it is right. Shown once somebody tried to save it. */
function Question({ list }: { list: One[] }) {
  return list.length ? <div className="asks" role="group" aria-label="Check these figures"><h3>Check these figures</h3>{list.slice(0, 1).map((x) => <div key={x.text}><p>{x.text}</p><p className="acts">{x.change && <button type="button" onClick={x.change}>Yes, read it as {x.unit}</button>}<button type="button" className="quiet" onClick={x.keep}>No, it is right as it is</button></p></div>)}</div> : null;
}
export const SheetQuestion = ({ sheet, set, units }: { sheet: Sheet; set: (s: Sheet) => void; units: Units }) =>
  <Question list={sheetOdds(sheet).map((o) => { const next = swapped(sheet, o); return { text: oddText(o, units), unit: other(o), change: next && (() => set(next)), keep: () => set({ ...sheet, sure: settled(sheet.sure, [o]) }) }; })} />;
export const DoorQuestion = ({ doors, set, units }: { doors: Door[]; set: (d: Door[]) => void; units: Units }) =>
  <Question list={doors.flatMap((d, i) => doorOdds(d).map((o) => { const next = o.of === "size" ? swappedDoor(d) : null, put = (x: Door) => set(doors.map((y, k) => (k === i ? x : y))); return { text: oddText(o, units), unit: other(o), change: next && (() => put(next)), keep: () => put({ ...d, sure: settled(d.sure, [o]) }) }; }))} />;
/** What stops the form until the question above its button is answered. */
export const oddStop = (odds: Odd[]) => { if (odds.length) throw new Error("Answer the question about the figures first, then send it again."); };

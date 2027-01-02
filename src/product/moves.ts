import { oddText } from "../engine/say.ts";
import { Oops } from "../server/errors.ts";
import { type ChairRow, closed, live, type Marks, type Open, openFirst } from "./book.ts";
import type { ChairMove, LoaderMove } from "./input.ts";

type Done = { set: Partial<ChairRow>; what: string; subject?: string };
const j = JSON.stringify;

/** Works out what one step changes. Throws a sentence the person can act on when it isn't possible now. */
export function act(c: Open, m: LoaderMove | Exclude<ChairMove, { do: "about" | "sheet" | "flight" | "answers" }>, by: string, at = new Date().toISOString()): Done {
  const { row, marks } = c, stamp = { at, by }, put = (x: Partial<Marks>) => j({ ...marks, ...x });
  const from = (ok: boolean, say: string) => { if (!ok) throw new Oops(409, say, "order"); };
  switch (m.do) {
    case "confirm": {
      from(live(row.state), "This chair has already come off the plane.");
      from(row.state !== "loaded", "It is already marked as on board.");
      from(!c.flight.off, "This flight is cancelled. Move the chair to another flight first.");
      if (c.fit.odd.length) throw new Oops(409, oddText(c.fit.odd[0], c.station.units), "size");
      if (!c.fit.plan) throw new Oops(409, "The chair does not fit this plane, so there is no plan to confirm.", "no_fit");
      if (c.battery.stop) throw new Oops(409, c.battery.stop, "battery");
      // A tight fit is confirmed by the person who held the tape. Everything else has to be answered first.
      const left = c.asks.find((a) => a.key !== "tape" && a.key !== "weight"); if (left) throw new Oops(409, left.say, left.key);
      const load = c.asks.find((a) => a.key === "weight"); if (load && !m.weight) throw new Oops(409, `${load.say} Look the limit up, then tick that the door takes it.`, load.key);
      return { set: { state: "ready", confirm: j({ ...stamp, mark: c.mark, plane: c.plane.name, plan: c.fit.plan }), was: null, ticks: "[]" }, what: "plan.confirmed", subject: `${c.plane.name}${load ? ". Weight checked by hand, no limit is stored" : ""}` };
    }
    case "loaded":
      from(row.state === "ready", row.state === "loaded" ? "It is already marked as on board." : "Wait. Nobody has confirmed a plan for this plane yet.");
      return { set: { state: "loaded", marks: put({ loaded: stamp, left: undefined }), ...("ticks" in m ? { ticks: j(m.ticks) } : {}) }, what: "chair.loaded", subject: c.plane.name };
    case "left":
      from(live(row.state), "This chair has already come off the plane.");
      return { set: { state: "left", marks: put({ left: { ...stamp, why: m.why }, loaded: undefined, told: undefined }) }, what: "chair.left", subject: m.why };
    case "unloaded": from(row.state === "loaded", "Mark it as on board first."); return { set: { state: "unloaded", marks: put({ unloaded: stamp }) }, what: "chair.unloaded" };
    case "back": from(row.state === "unloaded" && !marks.harm, marks.harm ? "It came back in another condition. Settle that first." : "Mark it as off the plane first."); return { set: { state: "back", marks: put({ back: stamp }) }, what: "chair.back" };
    case "harm":
      from(row.state !== "planned" && row.state !== "ready" && row.state !== "left", "The chair has not been on a plane yet.");
      // The passenger holds a notice about these words.
      if (marks.harm && closed(c)) throw new Oops(409, openFirst, "closed");
      return { set: { marks: put({ harm: { ...stamp, kind: m.kind, what: m.what }, claim: undefined }) }, what: "chair.harm", subject: `${m.kind}: ${m.what}` };
    case "notice": return { set: { marks: put({ notice: stamp }) }, what: "notice.given" };
    case "told": from(row.state === "loaded" || row.state === "left", "First mark whether the chair is on board."); return { set: { marks: put({ told: stamp }) }, what: "passenger.told", subject: row.state === "loaded" ? "The chair is on board" : "The chair is not on board" };
    case "offered": from(row.state === "left" || (!c.fit.plan && !c.fit.odd.length), "The chair is not left behind."); return { set: { marks: put({ offered: stamp }) }, what: "rebooking.offered" };
    case "off-told": from(row.state === "unloaded" || row.state === "back", "Mark it as off the plane first."); return { set: { marks: put({ offTold: stamp }) }, what: "passenger.told", subject: "The chair is off the plane" };
    case "claim": from(!!marks.harm, "Nothing is wrong with this chair on the record."); return { set: { marks: put({ claim: stamp }) }, what: "claim.notice" };
    case "open":
      from(closed(c), "This record is open.");
      return marks.harm ? { set: { marks: put({ claim: undefined }) }, what: "chair.opened", subject: "Notice after mishandling given" } : { set: { state: "unloaded", marks: put({ back: undefined }) }, what: "chair.opened", subject: "Back with the passenger" };
    case "undo": {
      if (closed(c)) throw new Oops(409, openFirst, "closed");
      if (marks.harm) return { set: { marks: put({ harm: undefined, claim: undefined }) }, what: "step.undone", subject: "What went wrong" };
      if (row.state === "unloaded") return { set: { state: "loaded", marks: put({ unloaded: undefined, offTold: undefined }) }, what: "step.undone", subject: "Off the plane" };
      if (row.state === "loaded" || row.state === "left") { const ok = c.confirm?.mark === c.mark; return { set: { state: ok ? "ready" : "planned", marks: put({ loaded: undefined, left: undefined, told: undefined, offered: undefined }) }, what: "step.undone", subject: row.state === "loaded" ? "On board" : "Did not go" }; }
      if (row.state === "ready") return { set: { state: "planned", confirm: null }, what: "step.undone", subject: "Plan confirmed" };
      throw new Oops(409, "There is no step to undo.");
    }
    default: throw new Oops(400, "We don't know that step.");
  }
}

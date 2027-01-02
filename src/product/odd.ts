import { doorOdds, sheetOdds } from "../engine/odd.ts";
import { oddText, type Units } from "../engine/say.ts";
import type { Door, Sheet } from "../engine/types.ts";
import { Oops } from "../server/errors.ts";

/** Every way in asks the same question: figures that no chair or door has are kept only after a person said that they are right. */
export function assertReal({ sheet, doors = [], units }: { sheet?: Sheet; doors?: Door[]; units: Units }) {
  const o = [...(sheet ? sheetOdds(sheet) : []), ...doors.flatMap(doorOdds)][0];
  if (o) throw new Oops(409, `${oddText(o, units)} Change it, or say that it is right.`, "size");
}

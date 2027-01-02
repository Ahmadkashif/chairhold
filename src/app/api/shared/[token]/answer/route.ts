import { type AskRow, type ChairRow, stationOf } from "@/product/book";
import { Answer } from "@/product/input";
import { assertReal } from "@/product/odd";
import { visitor } from "@/server/api";
import { Oops } from "@/server/errors";
import { scoped } from "@/server/scoped";

/** The passenger's own words and sizes. The desk decides whether to take them over. */
export const POST = visitor<AskRow>("ask", async ({ visit, body }) => {
  if (visit.row.used_at) throw new Oops(409, "The airline has already used your answers. Call them to change something.", "closed");
  const a = await body(Answer), c = scoped(visit.workspaceId).get<ChairRow>("chair", visit.row.chair_id), old = visit.row; assertReal({ sheet: a.sheet, units: stationOf(scoped(visit.workspaceId)).units });
  visit.update({ answer: JSON.stringify({ ...a, sheet: { ...a.sheet, turnBy: a.sheet.turn === "no" ? "" : "The passenger, by link", from: "The passenger", link: "" } }), answered_at: new Date().toISOString() }); visit.record("Passenger", "answers.given", c.tag, old.answer ? { answer: JSON.parse(old.answer), answered_at: old.answered_at } : undefined);
});

import { type ChairRow, openChair } from "@/product/book";
import { replaced } from "@/product/earlier";
import { LoaderMove } from "@/product/input";
import { act } from "@/product/moves";
import { visitor } from "@/server/api";
import { scoped } from "@/server/scoped";

/** What the crew does from the card on the chair's tag. */
export const POST = visitor<ChairRow>("chair", async ({ visit, body }) => {
  const m = await body(LoaderMove), row = visit.row;
  const c = openChair(scoped(visit.workspaceId), row), d = act(c, m, m.by); visit.update(d.set); visit.record(m.by, d.what, `${row.tag}${d.subject ? `: ${d.subject}` : ""}`, replaced(c, d.set));
  return { ok: true };
});

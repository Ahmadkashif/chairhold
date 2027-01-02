import { z } from "zod";
import { type SheetRow, stationOf } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { SheetIn } from "@/product/input";
import { assertReal } from "@/product/odd";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const m = await body(z.union([z.object({ do: z.literal("confirm") }), z.object({ do: z.literal("change"), sheet: SheetIn })])), old = ws.data.get<SheetRow>("sheet", params.id, "That sheet"); assertReal({ sheet: m.do === "change" ? m.sheet : JSON.parse(old.data), units: stationOf(ws.data).units });
  if (m.do === "confirm") { const sheet = ws.data.update<SheetRow>("sheet", old.id, { confirmed_by: ws.userName, confirmed_at: new Date().toISOString() }); ws.record("sheet.confirmed", old.name, old.confirmed_by ? { confirmed_by: old.confirmed_by, confirmed_at: old.confirmed_at } : undefined); return { sheet }; }
  const sheet = ws.data.update<SheetRow>("sheet", old.id, { name: m.sheet.name, code: m.sheet.code, data: m.sheet, confirmed_by: null, confirmed_at: null });
  ws.record("sheet.changed", sheet.name, { ...JSON.parse(old.data), id: old.id, confirmed_by: old.confirmed_by, confirmed_at: old.confirmed_at }, m.sheet); return { sheet };
});
export const DELETE = api(({ ws, params }) => {
  const s = ws.data.get<SheetRow>("sheet", params.id, "That sheet"); assertCanDelete(ws, s, "Somebody checked this sheet.");
  ws.data.remove("sheet", s.id); ws.record("sheet.deleted", s.name, { ...JSON.parse(s.data), confirmed_by: s.confirmed_by, confirmed_at: s.confirmed_at });
});

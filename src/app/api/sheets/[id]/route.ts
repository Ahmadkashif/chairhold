import { z } from "zod";
import type { SheetRow } from "@/product/book";
import { SheetIn } from "@/product/input";
import { api } from "@/server/api";

export const PATCH = api(async ({ ws, params, body }) => {
  const m = await body(z.union([z.object({ do: z.literal("confirm") }), z.object({ do: z.literal("change"), sheet: SheetIn })])), old = ws.data.get<SheetRow>("sheet", params.id, "That sheet");
  if (m.do === "confirm") { const sheet = ws.data.update<SheetRow>("sheet", old.id, { confirmed_by: ws.userName, confirmed_at: new Date().toISOString() }); ws.record("sheet.confirmed", old.name); return { sheet }; }
  const sheet = ws.data.update<SheetRow>("sheet", old.id, { name: m.sheet.name, code: m.sheet.code, data: m.sheet, confirmed_by: null, confirmed_at: null });
  ws.record("sheet.changed", sheet.name, JSON.parse(old.data), m.sheet); return { sheet };
});
export const DELETE = api(({ ws, params }) => { ws.record("sheet.deleted", ws.data.remove<SheetRow>("sheet", params.id, "That sheet").name); });

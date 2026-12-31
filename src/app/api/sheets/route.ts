import type { SheetRow } from "@/product/book";
import { SheetIn } from "@/product/input";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ sheets: ws.data.list<SheetRow>("sheet", { order: "name" }) }));
export const POST = api(async ({ ws, body }) => {
  const s = await body(SheetIn), sheet = ws.data.insert<SheetRow>("sheet", { name: s.name, code: s.code, data: s });
  ws.record("sheet.added", s.name); return { sheet };
});

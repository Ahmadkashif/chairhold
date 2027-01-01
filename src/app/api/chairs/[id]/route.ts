import type { ChairRow } from "@/product/book";
import { moveChair, photosOf } from "@/product/desk";
import { askOwner } from "@/product/finished";
import { ChairMove } from "@/product/input";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { deleteFile, fileInUse } from "@/server/files";

export const GET = api(({ ws, params }) => ({ chair: ws.data.get<ChairRow>("chair", params.id, "That chair") }));
export const PATCH = api(async ({ ws, params, body }) => ({ chair: (await moveChair(ws, params.id, await body(ChairMove), ws.userName)).row }));
export const DELETE = api(({ ws, params }) => {
  ws.data.get("chair", params.id, "That chair"); if (ws.role !== "owner") throw new Oops(403, askOwner(ws, "delete a chair"), "owner_only");
  const c = ws.data.remove<ChairRow>("chair", params.id, "That chair");
  // Another chair may hold the same photo.
  for (const p of photosOf(c)) if (!fileInUse(ws.id, p.id)) try { deleteFile(ws.id, p.id); } catch { /* already gone */ }
  ws.record("chair.deleted", c.tag);
});

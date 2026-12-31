import type { ChairRow } from "@/product/book";
import { moveChair, photosOf } from "@/product/desk";
import { ChairMove } from "@/product/input";
import { api } from "@/server/api";
import { deleteFile, fileInUse } from "@/server/files";

export const GET = api(({ ws, params }) => ({ chair: ws.data.get<ChairRow>("chair", params.id, "That chair") }));
export const PATCH = api(async ({ ws, params, body }) => ({ chair: (await moveChair(ws, params.id, await body(ChairMove), ws.userName)).row }));
export const DELETE = api(({ ws, params }) => {
  const c = ws.data.remove<ChairRow>("chair", params.id, "That chair");
  // Another chair may hold the same photo.
  for (const p of photosOf(c)) if (!fileInUse(ws.id, p.id)) try { deleteFile(ws.id, p.id); } catch { /* already gone */ }
  ws.record("chair.deleted", c.tag);
}, { owner: true });

import type { ChairRow, Photo } from "@/product/book";
import { addPhoto } from "@/product/photos";
import { download, form, visitor } from "@/server/api";
import { Oops } from "@/server/errors";
import { readFile } from "@/server/files";
import { scoped } from "@/server/scoped";

/** Shows a photo of this chair, and only of this one. */
export const GET = visitor<ChairRow>("chair", ({ visit, req }) => {
  const id = new URL(req.url).searchParams.get("id"), p = (JSON.parse(visit.row.photos) as Photo[]).find((x) => x.id === id);
  if (!p) throw new Oops(404, "That photo is gone."); const f = readFile(visit.workspaceId, p.id);
  return download(new Uint8Array(f.data), f.name, f.type, { inline: true });
});
export const POST = visitor<ChairRow>("chair", async ({ visit, req }) => {
  const f = await form(req), by = String(f.get("by") ?? "").trim().slice(0, 60) || "Crew", photo = await addPhoto(visit.workspaceId, scoped(visit.workspaceId), visit.row, f, by, null);
  visit.record(by, "photo.added", `${visit.row.tag}: ${photo.when}`); return { photo };
});

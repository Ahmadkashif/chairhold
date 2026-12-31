import type { ChairRow } from "@/product/book";
import { addPhoto } from "@/product/photos";
import { api, form } from "@/server/api";

export const POST = api(async ({ ws, params, req }) => {
  const row = ws.data.get<ChairRow>("chair", params.id, "That chair"), photo = await addPhoto(ws.id, ws.data, row, await form(req), ws.userName, ws.userId);
  ws.record("photo.added", `${row.tag}: ${photo.when}`); return { photo };
});

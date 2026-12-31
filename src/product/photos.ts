import { Oops } from "../server/errors.ts";
import { saveFile } from "../server/files.ts";
import type { Scoped } from "../server/scoped.ts";
import type { ChairRow, Photo } from "./book.ts";

const kinds = ["image/jpeg", "image/png", "image/webp"];
export async function addPhoto(workspaceId: string, data: Scoped, row: ChairRow, f: FormData, by: string, userId: string | null): Promise<Photo> {
  const file = f.get("file"), when = String(f.get("when")), all = JSON.parse(row.photos) as Photo[];
  if (!(file instanceof File)) throw new Oops(400, "Pick a photo."); if (!["before", "loaded", "after", "label"].includes(when)) throw new Oops(400, "Say when the photo was taken.");
  if (all.length >= 20) throw new Oops(409, "Twenty photos is the most for one chair.");
  const saved = await saveFile(workspaceId, userId, file, kinds), photo: Photo = { id: saved.id, when: when as Photo["when"], at: new Date().toISOString(), by };
  data.update("chair", row.id, { photos: [...(JSON.parse(data.get<ChairRow>("chair", row.id).photos) as Photo[]), photo] }); return photo;
}

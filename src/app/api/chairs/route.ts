import { type ChairRow, type Photo, stationOf } from "@/product/book";
import { keepSheet } from "@/product/desk";
import { ChairIn } from "@/product/input";
import { assertReal } from "@/product/odd";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { getFile } from "@/server/files";
import { assertRoom } from "@/server/plans";

export const GET = api(({ ws }) => ({ chairs: ws.data.list<ChairRow>("chair", { desc: true }) }));
export const POST = api(async ({ ws, body }) => {
  const g = await body(ChairIn); assertRoom(ws.id, "chairs"); ws.data.get("flight", g.flight_id, "That flight"); assertReal({ sheet: g.sheet, units: stationOf(ws.data).units });
  if (ws.data.list("chair", { where: { tag: g.tag }, limit: 1 }).length) throw new Oops(409, `Tag ${g.tag} is already in use.`, "twice");
  const photos: Photo[] = g.photo ? [{ id: getFile(ws.id, g.photo).id, when: "label", at: new Date().toISOString(), by: ws.userName }] : [];
  const chair = ws.data.insert<ChairRow>("chair", { tag: g.tag, flight_id: g.flight_id, booking: g.booking, note: g.note, sheet: g.sheet, photos });
  keepSheet(ws, g.sheet, g.sheet_id); ws.record("chair.added", `${g.tag}: ${g.sheet.name}`); return { chair };
});

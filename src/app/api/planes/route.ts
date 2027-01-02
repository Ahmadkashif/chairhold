import { z } from "zod";
import { type PlaneRow, stationOf } from "@/product/book";
import { planeFrom } from "@/product/flights";
import { PlaneIn } from "@/product/input";
import { assertReal } from "@/product/odd";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ planes: ws.data.list<PlaneRow>("plane", { order: "name" }) }));
/** Either a type from our list, or one's own with its doors. */
export const POST = api(async ({ ws, body }) => {
  const given = await body(z.union([z.object({ type_key: z.string().min(1).max(20), doors: z.undefined().optional() }).strict(), PlaneIn]));
  if (!given.doors) return { plane: planeFrom(ws, given.type_key!) };
  assertReal({ doors: given.doors, units: stationOf(ws.data).units }); const plane = ws.data.insert<PlaneRow>("plane", given); ws.record("plane.added", plane.name);
  return { plane };
});

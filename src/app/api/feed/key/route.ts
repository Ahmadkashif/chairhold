import { z } from "zod";
import { stationOf } from "@/product/book";
import { hashKey, newKey } from "@/product/flights";
import { api } from "@/server/api";

/** A new key replaces the old one at once. It is shown a single time. */
export const POST = api(async ({ ws, body }) => {
  const { on } = await body(z.object({ on: z.boolean() })), st = stationOf(ws.data), key = on ? newKey() : null;
  ws.data.update("station", st.id, { feed_hash: key ? hashKey(key) : null, feed_at: null }); ws.record(on ? "feed.key" : "feed.off");
  return { key };
}, { owner: true });

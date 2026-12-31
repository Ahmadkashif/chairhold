import { ZodError } from "zod";
import { hashKey, takeFlights } from "@/product/flights";
import { Feed } from "@/product/input";
import { addressOf, json } from "@/server/api";
import { record } from "@/server/audit";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { limit } from "@/server/limit";
import { assertCanWrite } from "@/server/plans";
import { scoped } from "@/server/scoped";

/** For the airline's own flight system: POST the flights with the station's key. A changed plane is a swap. */
export const POST = async (req: Request) => {
  const say = (status: number, body: object) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  try {
    limit(`feed-address:${addressOf(req.headers)}`, 120, 60);
    const key = /^Bearer (ch_[\w-]{32})$/.exec(req.headers.get("authorization") ?? "")?.[1];
    const st = key ? (db().prepare("select id, workspace_id from station where feed_hash = ?").get(hashKey(key)) as { id: string; workspace_id: string } | undefined) : undefined;
    if (!st) throw new Oops(401, "Send the station's key as: Authorization: Bearer ch_...", "bad_key");
    assertCanWrite(st.workspace_id);
    const { flights } = await json(req, Feed), who = { workspaceId: st.workspace_id, userId: null, userName: "Flight feed" }, data = scoped(st.workspace_id);
    const out = await takeFlights({ id: st.workspace_id, data, record: (a, ...rest) => record(who, a, ...rest) }, flights);
    data.update("station", st.id, { feed_at: new Date().toISOString() });
    return say(200, out);
  } catch (e) {
    if (e instanceof Oops) return say(e.status, { error: e.message, code: e.code });
    if (e instanceof ZodError) return say(400, { error: e.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join(". "), code: "invalid" });
    console.error("POST /api/feed", e); return say(500, { error: "Something went wrong on our side. Send it again.", code: "server" });
  }
};

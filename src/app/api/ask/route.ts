import { z } from "zod";
import type { AskRow, ChairRow } from "@/product/book";
import { api } from "@/server/api";
import { makeShare } from "@/server/share";

/** Makes the link a passenger answers from. Asking again clears the old answer. The history keeps it. */
export const POST = api(async ({ ws, body }) => {
  const { chair_id } = await body(z.object({ chair_id: z.string().max(64) })), c = ws.data.get<ChairRow>("chair", chair_id, "That chair"), old = ws.data.list<AskRow>("ask", { where: { chair_id }, limit: 1 })[0];
  const ask = old ? ws.data.update<AskRow>("ask", old.id, { answer: null, answered_at: null, used_at: null }) : ws.data.insert<AskRow>("ask", { chair_id });
  ws.record("answers.asked", c.tag, old?.answer ? { answer: JSON.parse(old.answer), answered_at: old.answered_at, used_at: old.used_at } : undefined); return { url: makeShare(ws, "ask", ask.id, { days: 60 }).url };
});

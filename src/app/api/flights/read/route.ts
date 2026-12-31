import { z } from "zod";
import { readRows, takeFlights } from "@/product/flights";
import { FeedFlight } from "@/product/input";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

/** The day's flights, pasted or from a CSV file. Send it again after a change and it finds the swaps. */
export const POST = api(async ({ ws, body }) => {
  const { text } = await body(z.object({ text: z.string().max(200_000) })), { rows, problem } = readRows(text);
  if (problem) throw new Oops(400, problem); if (rows.length > 500) throw new Oops(400, "Send 500 flights at most at a time.");
  const good: z.infer<typeof FeedFlight>[] = [], bad: string[] = [];
  rows.forEach((r, i) => { const p = FeedFlight.safeParse(r); if (p.success) good.push(p.data); else bad.push(`Row ${i + 2}: ${p.error.issues[0].message} (${r.number || "no flight"}).`); });
  const out = good.length ? await takeFlights(ws, good) : { added: 0, swapped: 0, moved: 0, same: 0, chairs: 0, problems: [] };
  return { ...out, problems: [...bad, ...out.problems].slice(0, 20) };
});

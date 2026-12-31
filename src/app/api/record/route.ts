import { chairsBetween } from "@/product/desk";
import { status } from "@/product/book";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";
import { csv } from "@/server/export";

export const GET = api(({ ws, req }) => {
  const q = new URL(req.url).searchParams, from = q.get("from") ?? "", to = q.get("to") ?? "", ok = /^\d{4}-\d{2}-\d{2}$/;
  if (!ok.test(from) || !ok.test(to)) throw new Oops(400, "Pick the first and the last day.");
  const names = ["tag", "flight", "day", "from", "to", "plane", "tail", "chair", "weight_kg", "battery", "state", "notice_given", "loaded", "passenger_told", "unloaded", "back", "mishandled", "what_happened", "claim_notice"];
  const rows = chairsBetween(ws, from, to).map((c) => ({ tag: c.row.tag, flight: c.flight.number, day: c.flight.day, from: c.flight.origin, to: c.flight.dest, plane: c.plane.name, tail: c.flight.tail, chair: c.sheet.name, weight_kg: c.sheet.kg, battery: c.sheet.battery, state: status(c).say, notice_given: c.marks.notice?.at, loaded: c.marks.loaded?.at, passenger_told: c.marks.told?.at, unloaded: c.marks.unloaded?.at, back: c.marks.back?.at, mishandled: c.marks.harm?.kind, what_happened: c.marks.harm?.what ?? c.marks.left?.why, claim_notice: c.marks.claim?.at }));
  return download(csv(names, rows), `chairs-${from}-to-${to}.csv`, "text/csv; charset=utf-8");
});

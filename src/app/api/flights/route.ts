import type { FlightRow } from "@/product/book";
import { FlightIn } from "@/product/input";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(({ ws }) => ({ flights: ws.data.list<FlightRow>("flight", { order: "day", desc: true }) }));
export const POST = api(async ({ ws, body }) => {
  const f = await body(FlightIn); ws.data.get("plane", f.plane_id, "That plane");
  if (ws.data.list("flight", { where: { number: f.number, day: f.day, origin: f.origin }, limit: 1 }).length) throw new Oops(409, `${f.number} from ${f.origin} on ${f.day} is already here.`, "twice");
  const flight = ws.data.insert<FlightRow>("flight", f); ws.record("flight.added", `${f.number}, ${f.day}`); return { flight };
});

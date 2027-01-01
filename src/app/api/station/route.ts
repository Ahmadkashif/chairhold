import { type FlightRow, stationOf } from "@/product/book";
import { settle } from "@/product/flights";
import { StationIn } from "@/product/input";
import { api } from "@/server/api";
import { today } from "@/server/zone";

export const PATCH = api(async ({ ws, body }) => {
  const s = await body(StationIn), old = stationOf(ws.data); ws.data.update("station", old.id, s);
  ws.record("station.changed", undefined, { spare: old.spare, airline: old.airline, cro: old.cro, claim: old.claim }, s);
  if (s.spare !== old.spare) await settle(ws, ws.data.list<FlightRow>("flight", { order: "day", desc: true, limit: 2000 }).filter((f) => f.day >= today(ws)), "doors");
}, { owner: true });

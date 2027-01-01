import type { FlightRow, PlaneRow } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { changePlane } from "@/product/flights";
import { FlightMove } from "@/product/input";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const m = await body(FlightMove), old = ws.data.get<FlightRow>("flight", params.id, "That flight");
  if (m.do === "plane") { const { flight, changed } = await changePlane(ws, old, ws.data.get<PlaneRow>("plane", m.plane_id, "That plane"), m.tail.toUpperCase()); return { flight, chairs: changed.length }; }
  if (m.do === "time") {
    if (m.day !== old.day && ws.data.list("flight", { where: { number: old.number, day: m.day, origin: old.origin }, limit: 1 }).length) throw new Oops(409, `${old.number} on ${m.day} is already here.`, "twice");
    const flight = ws.data.update<FlightRow>("flight", old.id, { day: m.day, departs: m.departs }); ws.record("flight.moved", old.number, `${old.day} ${old.departs}`, `${m.day} ${m.departs}`); return { flight, chairs: 0 };
  }
  const flight = ws.data.update<FlightRow>("flight", old.id, { off: m.do === "off" }); ws.record(m.do === "off" ? "flight.cancelled" : "flight.back-on", `${old.number}, ${old.day}`); return { flight, chairs: 0 };
});
export const DELETE = api(({ ws, params }) => {
  const f = ws.data.get<FlightRow>("flight", params.id, "That flight");
  if (ws.data.list("chair", { where: { flight_id: f.id }, limit: 1 }).length) throw new Oops(409, "There are chairs on this flight. Move or delete them first.");
  assertCanDelete(ws, f, "A chair went on this flight or was left behind from it.");
  ws.data.remove("flight", f.id); ws.record("flight.deleted", `${f.number}, ${f.day}`);
});

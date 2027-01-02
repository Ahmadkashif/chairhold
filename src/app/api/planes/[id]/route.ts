import { bare } from "@/engine/odd";
import { type FlightRow, planeDoors, type PlaneRow, stationOf } from "@/product/book";
import { assertCanDelete } from "@/product/finished";
import { settle } from "@/product/flights";
import { PlaneMove } from "@/product/input";
import { assertReal } from "@/product/odd";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const m = await body(PlaneMove), old = ws.data.get<PlaneRow>("plane", params.id, "That plane"); assertReal({ doors: m.do === "change" ? m.plane.doors : planeDoors(old), units: stationOf(ws.data).units });
  if (m.do === "confirm") { const plane = ws.data.update<PlaneRow>("plane", old.id, { confirmed_by: ws.userName, confirmed_at: new Date().toISOString() }); ws.record("plane.confirmed", old.name, old.confirmed_by ? { confirmed_by: old.confirmed_by, confirmed_at: old.confirmed_at } : undefined, JSON.parse(old.doors)); return { plane, chairs: 0 }; }
  // New figures wait for a person again, and so does every chair planned on the old ones.
  const same = JSON.stringify(bare(m.plane.doors)) === JSON.stringify(bare(planeDoors(old))), plane = ws.data.update<PlaneRow>("plane", old.id, { ...m.plane, type_key: old.type_key, ...(same ? {} : { confirmed_by: null, confirmed_at: null }) });
  ws.record("plane.changed", plane.name, { doors: JSON.parse(old.doors), tails: old.tails, ...(same ? {} : { id: old.id, name: old.name, confirmed_by: old.confirmed_by, confirmed_at: old.confirmed_at }) }, { doors: m.plane.doors, tails: m.plane.tails });
  const hit = same ? [] : await settle(ws, ws.data.list<FlightRow>("flight", { where: { plane_id: old.id }, order: "day", desc: true, limit: 1000 }), "doors");
  return { plane, chairs: hit.length };
});
export const DELETE = api(({ ws, params }) => {
  const p = ws.data.get<PlaneRow>("plane", params.id, "That plane"), n = ws.data.list("flight", { where: { plane_id: p.id }, limit: 1 }).length;
  if (n) throw new Oops(409, "Flights still use this plane. Put them on another plane or delete them first.");
  assertCanDelete(ws, p, "Somebody checked the doors of this plane.");
  ws.data.remove("plane", p.id); ws.record("plane.deleted", p.name, { doors: JSON.parse(p.doors), tails: p.tails, confirmed_by: p.confirmed_by, confirmed_at: p.confirmed_at });
});

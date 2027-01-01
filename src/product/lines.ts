import { dayOf, zoneOf } from "../server/zone.ts";
import type { Open } from "./book.ts";

type In = { id: string };
/** A moment on the station's own clock, such as "20:00 EST". The other end of the flight may be in another zone, so the zone is always named. */
export function clock(ws: In, at: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zoneOf(ws).zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short" }).formatToParts(new Date(at)).map((x) => [x.type, x.value]));
  return `${p.hour}:${p.minute} ${p.timeZoneName}`;
}
export const when = (ws: In, at: string) => `${dayOf(ws, at)} ${clock(ws, at)}`;
export const flightLine = (c: Open) => `${c.flight.number}, ${c.flight.origin} to ${c.flight.dest}, ${c.flight.day} ${c.flight.departs}`;

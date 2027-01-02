import { chairs } from "@/engine/chairs";
import type { Sheet } from "@/engine/types";
import type { ChairRow, FlightRow, PlaneRow } from "@/product/book";
import type { Person } from "./helpers";

export const day = (n: number) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
export const m3 = (x: Partial<Sheet> = {}): Sheet => ({ ...chairs.find((c) => c.key === "m3")!.sheet, ...x });
export const newSheet = (x: Partial<Sheet> = {}): Sheet => ({ name: "Test chair", kind: "manual", kg: 14, battery: "none", wh: null, packs: 1, code: "", turn: "no", turnBy: "", off: "", hold: "", shapes: [{ name: "As ridden", size: { l: 800, w: 600, h: 700 }, steps: [] }], from: "", link: "", ...x });
export const newPlane = (x: Record<string, unknown> = {}) => ({ name: "Test plane", doors: [{ name: "Aft door", w: 1200, h: 840, kg: null, deep: null, room: null }], ...x });
export async function plane(p: Person, key = "737", confirm = true): Promise<PlaneRow> {
  const { plane: a } = await p.ok("POST", "/api/planes", { type_key: key }); return confirm ? (await p.ok("PATCH", `/api/planes/${a.id}`, { do: "confirm" })).plane : a;
}
export const flight = async (p: Person, plane_id: string, x: Record<string, unknown> = {}): Promise<FlightRow> => (await p.ok("POST", "/api/flights", { number: "ZZ 412", day: day(1), origin: "PIT", dest: "ORD", departs: "14:35", plane_id, tail: "", ...x })).flight;
let n = 0, no = 1000;
export const chair = async (p: Person, flight_id: string, sheet: Sheet = newSheet(), x: Record<string, unknown> = {}): Promise<ChairRow> => (await p.ok("POST", "/api/chairs", { flight_id, tag: `T-${++n}`, sheet, ...x })).chair;
export const move = async (p: Person, id: string, body: unknown): Promise<ChairRow> => (await p.ok("PATCH", `/api/chairs/${id}`, typeof body === "string" ? { do: body, ...(body === "confirm" ? { weight: true } : {}) } : body)).chair;
export async function ready(p: Person, sheet: Sheet = newSheet(), key = "737") { const a = await plane(p, key), f = await flight(p, a.id, { number: `ZZ ${no++}` }), c = await chair(p, f.id, sheet); return { plane: a, flight: f, chair: await move(p, c.id, "confirm") }; }
export const json = <T,>(s: string | null) => JSON.parse(s!) as T;

import { expect, test } from "vitest";
import { chair, flight, json, move, newPlane, newSheet, plane } from "./chairs";
import { Browser, signUp } from "./helpers";
import { pdfText } from "./pdf-text";
import type { Confirm } from "@/product/book";
import type { Sheet } from "@/engine/types";

// 42 x 25 x 46 in, typed as centimeters.
const bad = (x: Partial<Sheet> = {}) => newSheet({ kind: "power", battery: "sealed", kg: 90, shapes: [{ name: "As ridden", size: { l: 420, w: 250, h: 460 }, steps: [] }], ...x }), key = "420x250x460";
const say = async (r: Response) => [r.status, (await r.json()).error as string] as const, asked = [409, expect.stringMatching(/\?.*say that it is right/)];

test("every way in asks about a chair no one makes, and takes it after a person says it is right", async () => {
  const p = await signUp(); await p.ok("PATCH", "/api/station", { units: "cm", spare: 20, airline: "", cro: "", claim: "", mail: false });
  const f = await flight(p, (await plane(p, "e175")).id), c = await chair(p, f.id), s = new Browser(), { url } = await p.ok("POST", "/api/ask", { chair_id: c.id }), link = `/api/shared/${url.split("/s/")[1]}/answer`;
  const sheet = (await p.ok("POST", "/api/sheets", newSheet({ name: "Kept" }))).sheet;
  const ways: [string, (x: Sheet) => Promise<Response>][] = [["new chair", (x) => p.post("/api/chairs", { flight_id: f.id, tag: "ODD-1", sheet: x })], ["new sheet", (x) => p.post("/api/sheets", x)], ["changed sheet", (x) => p.call("PATCH", `/api/sheets/${sheet.id}`, { do: "change", sheet: x })], ["the passenger", (x) => s.post(link, { sheet: x, words: "" })], ["corrected chair", (x) => p.call("PATCH", `/api/chairs/${c.id}`, { do: "sheet", sheet: x })]];
  for (const [name, go] of ways) { const r = await say(await go(bad())); expect([name, ...r]).toEqual([name, ...asked]); expect(r[1]).toContain("inches?"); expect([name, (await go(bad({ sure: [key] }))).status]).toEqual([name, 200]); }
});
test("every way in asks about a door no plane has", async () => {
  const p = await signUp(), low = (h: number, x = {}) => newPlane({ name: `P${Math.random()}`, doors: [{ name: "Aft door", w: 480, h, kg: 300, deep: null, room: null, ...x }] }), a = await plane(p);
  expect(await say(await p.post("/api/planes", low(350)))).toEqual(asked); expect(await say(await p.call("PATCH", `/api/planes/${a.id}`, { do: "change", plane: low(350) }))).toEqual(asked);
  const b = (await p.ok("POST", "/api/planes", low(350, { sure: ["480x350xx"] }))).plane; expect((await p.ok("PATCH", `/api/planes/${b.id}`, { do: "confirm" })).plane.confirmed_by).toBeTruthy();
  expect((await p.post("/api/planes", low(22580))).status).toBe(400);
});
test("a chair or a door stored before the question existed gets no Fits and no plan", async () => {
  const { db } = await import("@/server/db"), p = await signUp(), a = await plane(p), f = await flight(p, a.id), c = await chair(p, f.id, newSheet({ kind: "power", battery: "sealed" }));
  db().prepare("update chair set sheet = ? where id = ?").run(JSON.stringify(bad()), c.id);
  expect(await say(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true }))).toEqual([409, expect.stringContaining("we know no chair of its kind that small")]);
  db().prepare("update chair set sheet = ? where id = ?").run(JSON.stringify(newSheet()), c.id); db().prepare("update plane set doors = ? where id = ?").run(JSON.stringify([{ name: "Aft door", w: 480, h: 350, kg: null, deep: null, room: null }]), a.id);
  expect(await say(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true }))).toEqual([409, expect.stringContaining("The aft door")]); expect((await p.call("PATCH", `/api/planes/${a.id}`, { do: "confirm" })).status).toBe(409);
});
test("without a limit at the door the confirm needs a tick, and the papers and the history say so", async () => {
  const p = await signUp(), f = await flight(p, (await plane(p)).id), c = await chair(p, f.id, newSheet({ kind: "power", battery: "sealed", kg: 176 })), paper = async (k: string) => pdfText(await (await p.get(`/api/chairs/${c.id}/paper?kind=${k}`)).arrayBuffer());
  expect(await say(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm" }))).toEqual([409, expect.stringMatching(/388 lb.*not compared/)]);
  const n = await move(p, c.id, { do: "confirm", weight: true }); expect(json<Confirm>(n.confirm).plan.unweighed).toBe("limit");
  expect((await paper("tag")).replace(/\s+/g, " ")).toContain("No weight limit is stored for this door."); expect((await paper("record")).replace(/\s+/g, " ")).toContain("Weight checked by hand, no limit is stored");
});
test("with a limit no tick is asked, at the limit too, and just over it nothing is confirmed", async () => {
  const p = await signUp(), a = (await p.ok("POST", "/api/planes", newPlane({ doors: [{ name: "Aft door", w: 1200, h: 840, kg: 136.1, deep: null, room: null }] }))).plane; await p.ok("PATCH", `/api/planes/${a.id}`, { do: "confirm" });
  const f = await flight(p, a.id); for (const [kg, code] of [[136, 200], [136.1, 200], [136.2, 409]] as const) expect([kg, (await p.call("PATCH", `/api/chairs/${(await chair(p, f.id, newSheet({ kind: "power", battery: "sealed", kg }))).id}`, { do: "confirm" })).status]).toEqual([kg, code]);
});

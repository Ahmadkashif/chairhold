import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { usage } from "@/server/plans";
import { clock, when } from "@/product/lines";
import { seedSample } from "@/product/seed";
import { scoped } from "@/server/scoped";
import { chair, flight, move, plane, ready } from "./chairs";
import { type Person, signUp } from "./helpers";
import { pdfText } from "./pdf-text";

afterEach(() => { vi.useRealTimers(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const zone = (p: Person, name: string) => p.ok("PUT", "/api/workspace/zone", { zone: name });
const paper = async (p: Person, id: string, kind: string) => (await pdfText(new Uint8Array(await (await p.get(`/api/chairs/${id}/paper?kind=${kind}`)).arrayBuffer()))).replace(/\s+/g, " ");

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "2027-01-14 20:00 EST"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "2027-01-14 17:00 PST"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "2027-01-15 05:00 GMT+9"]])("%s: the papers and the sample flights go by the station's own day", async (name, now, here) => {
  at(now); const p = await signUp(); await zone(p, name); const { chair: c } = await ready(p), day = here.slice(0, 10);
  expect(when({ id: p.ws }, now.replace("Z", ".000Z"))).toBe(here); expect(clock({ id: p.ws }, now)).toBe(here.slice(11));
  const tag = await paper(p, c.id, "tag"); expect(tag).toContain(`Printed ${here}`); expect(tag).toMatch(new RegExp(`Plan confirmed by .+, ${here.replace("+", "\\+")}`)); expect(tag).not.toContain("UTC");
  await move(p, c.id, "notice"); const record = await paper(p, c.id, "record"); expect(record).toContain(here); expect(record).not.toContain("UTC");

  const q = await signUp(); await zone(q, name); await seedSample({ id: q.ws, data: scoped(q.ws) });
  expect((db().prepare("select day from flight where workspace_id = ? and number = 'ZZ 412' order by day").all(q.ws) as { day: string }[])[0].day).toBe(day);
});

test("a flight of this evening is checked again when the space to keep changes, although it is already tomorrow in UTC", async () => {
  at("2027-01-15T01:00:00Z"); const p = await signUp(); await zone(p, "America/New_York"); const a = await plane(p), f = await flight(p, a.id, { day: "2027-01-14", departs: "21:30" }), c = await chair(p, f.id); await move(p, c.id, "confirm");
  const st = { units: "in", airline: "", cro: "", claim: "", mail: false }; await p.ok("PATCH", "/api/station", { ...st, spare: 60 });
  expect((await p.ok("GET", `/api/chairs/${c.id}`)).chair.state).toBe("planned");
});

test("the chairs of a month start again at midnight there, not in UTC", async () => {
  at("2027-02-01T02:00:00Z"); const p = await signUp(), used = () => usage(p.ws).find((u) => u.name === "chairs")!.used; await zone(p, "America/New_York"); const a = await plane(p), f = await flight(p, a.id, { day: "2027-02-02" }), c = await chair(p, f.id), old = await chair(p, f.id);
  db().prepare("update chair set created_at = '2027-01-01T03:00:00.000Z' where id = ?").run(old.id); db().prepare("update chair set created_at = '2027-01-20T12:00:00.000Z' where id = ?").run(c.id);
  expect(used(), "the evening of January 31 in New York").toBe(1); await zone(p, "Asia/Tokyo"); expect(used(), "February 1 in Tokyo").toBe(0);
});

test("a link says its last day in the station's zone", async () => {
  at("2027-01-15T01:00:00Z"); const p = await signUp(); await zone(p, "America/New_York"); const { chair: c } = await ready(p), link = async () => (await p.ok("POST", "/api/shares", { kind: "chair", id: c.id, do: "make", days: 10 })).link;
  expect((await link()).until).toBe("2027-01-24"); await zone(p, "Asia/Tokyo"); expect((await link()).until).toBe("2027-01-25");
});

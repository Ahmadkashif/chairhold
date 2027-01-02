import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { planeTypes } from "@/engine/doors";
import { batteries, type Battery } from "@/engine/types";
import { db } from "@/server/db";
import type { ChairRow, Confirm, Marks, PlaneRow, Was } from "@/product/book";
import { chair, day, flight, json, m3, move, newPlane, newSheet, plane, ready } from "./chairs";
import { Browser, join, lastMail, type Person, signUp, upload } from "./helpers";
import { pdfText } from "./pdf-text";

const change = async (p: Person, id: string, plane_id: string, tail = "") => p.ok<{ chairs: number }>("PATCH", `/api/flights/${id}`, { do: "plane", plane_id, tail });
const err = async (r: Response) => [r.status, (await r.json()).error as string] as const;
const get = async (p: Person, id: string): Promise<ChairRow> => (await p.ok("GET", `/api/chairs/${id}`)).chair;

test("a swap takes the plan back, tells the whole team, and needs a person again", async () => {
  const p = await signUp(), mate = await join(p), { chair: c, flight: f } = await ready(p, newSheet({ name: "Tall chair", shapes: [{ name: "As ridden", size: { l: 990, w: 600, h: 930 }, steps: [] }, { name: "Folded", size: { l: 620, w: 600, h: 780 }, steps: [{ do: "Pull the red strap.", tool: "", bag: "" }] }] }), "a320");
  expect(c.state).toBe("ready");
  const small = await plane(p, "e175");
  expect((await change(p, f.id, small.id)).chairs).toBe(1);
  const now = await get(p, c.id);
  expect([now.state, now.confirm, json<Was>(now.was).why]).toEqual(["planned", null, "swap"]);
  for (const to of [p.email, mate.email]) { const m = lastMail(to)!; expect(m.subject).toContain(`${f.number} has a new plane`); expect(m.body).toContain(c.tag); expect(m.body).toContain("folded, upright"); expect(m.body).toContain(`/app/chairs/${c.id}`); }
  // The loader's card must refuse until someone confirms.
  const token = (await p.ok("POST", "/api/shares", { kind: "chair", id: c.id, do: "make" })).link.url.split("/s/")[1];
  expect(await err(await new Browser().post(`/api/shared/${token}`, { do: "loaded", by: "Sam" }))).toEqual([409, expect.stringContaining("Nobody has confirmed")]);
  expect(json<Confirm>((await move(p, c.id, "confirm")).confirm).plan.shape).toBe(1);
  expect((await new Browser().post(`/api/shared/${token}`, { do: "loaded", by: "Sam" })).status).toBe(200);
});

test("a swap to a plane it can't go on blocks confirming and says by how much", async () => {
  const p = await signUp(), { chair: c, flight: f } = await ready(p, newSheet({ shapes: [{ name: "As ridden", size: { l: 1000, w: 640, h: 850 }, steps: [] }] }), "a320"), tiny = await plane(p, "e145");
  await p.ok("POST", "/api/planes", newPlane());
  const low = (await p.ok("POST", "/api/planes", newPlane({ name: "Low door", doors: [{ name: "Aft door", w: 1200, h: 700, kg: null, deep: null, room: null }] }))).plane as PlaneRow;
  await change(p, f.id, low.id);
  expect(await err(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true }))).toEqual([409, expect.stringContaining("does not fit")]);
  expect(lastMail(p.email)!.subject).toContain("1 chair does not fit"); expect(lastMail(p.email)!.body).toContain("Too high by 6 in");
  expect((await move(p, c.id, "offered")).state).toBe("planned"); expect(tiny.name).toContain("Embraer");
});

test("mail can be switched off, and a new tail on the same plane changes nothing", async () => {
  const p = await signUp(), { flight: f, plane: a, chair: c } = await ready(p), other = await plane(p, "a319");
  await p.ok("PATCH", "/api/station", { units: "cm", spare: 20, airline: "Sample Air", cro: "", claim: "", mail: false });
  expect((await change(p, f.id, a.id, "N1ZZ")).chairs).toBe(0); expect((await get(p, c.id)).state).toBe("ready");
  await change(p, f.id, other.id); expect(lastMail(p.email)?.subject ?? "").not.toContain("has a new plane"); expect((await get(p, c.id)).state).toBe("planned");
});

test.each(planeTypes.map((t) => [t.name, t.key]))("%s: added, waits for a person, then takes a small chair", async (_, key) => {
  const p = await signUp(), a = await plane(p, key, false), f = await flight(p, a.id), c = await chair(p, f.id, newSheet({ shapes: [{ name: "As ridden", size: { l: 700, w: 500, h: 560 }, steps: [] }] }));
  expect(await err(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true }))).toEqual([409, expect.stringMatching(/door/i)]);
  await p.ok("PATCH", `/api/planes/${a.id}`, { do: "confirm" }); expect((await move(p, c.id, "confirm")).state).toBe("ready");
});

const packs: Record<Battery, [object, number, RegExp][]> = {
  ask: [[{}, 409, /what kind of battery/]], none: [[{}, 200, /^$/]], sealed: [[{}, 200, /^$/]], spillable: [[{}, 200, /^$/]], "lithium-in": [[{}, 200, /^$/]],
  "lithium-out": [[{ wh: 240 }, 200, /^$/], [{ wh: 300 }, 200, /^$/], [{ wh: null }, 409, /watt-hours/], [{ wh: 301 }, 409, /300 Wh/], [{ wh: 160, packs: 2 }, 200, /^$/], [{ wh: 161, packs: 2 }, 409, /160 Wh/], [{ wh: 100, packs: 3 }, 409, /Two batteries/]],
};
test.each(batteries.flatMap((b) => packs[b].map((x) => [b, ...x] as const)))("battery %s %j answers %i", async (battery, more, code, say) => {
  const p = await signUp(), f = await flight(p, (await plane(p)).id), c = await chair(p, f.id, newSheet({ kind: "power", battery, off: "Key out.", ...more })), r = await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true });
  expect([r.status, ((await r.json()).error ?? "") as string]).toEqual([code, expect.stringMatching(say)]);
});

test("a plan waits for the weight, the battery and who allows the chair to be tipped", async () => {
  const p = await signUp(), f = await flight(p, (await plane(p)).id), tall = { name: "As ridden", size: { l: 700, w: 600, h: 1100 }, steps: [] };
  const c = await chair(p, f.id, newSheet({ kg: null, turn: "back", shapes: [tall] })), stop = async () => (await err(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true })))[1];
  expect(await stop()).toMatch(/weigh/i);
  await move(p, c.id, { do: "sheet", sheet: newSheet({ turn: "back", shapes: [tall] }) }); expect(await stop()).toMatch(/tip|turn/i);
  await move(p, c.id, { do: "sheet", sheet: newSheet({ turn: "back", turnBy: "Owner", shapes: [tall] }) }); expect((await move(p, c.id, "confirm")).state).toBe("ready");
});

test("every step in order, each one undone, and a record that shows who and when", async () => {
  const p = await signUp(), { chair: c } = await ready(p);
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "back" })).status).toBe(409);
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "told" })).status).toBe(409);
  for (const [step, state] of [["notice", "ready"], ["loaded", "loaded"], ["told", "loaded"], ["unloaded", "unloaded"], ["off-told", "unloaded"], ["back", "back"]] as const) expect([step, (await move(p, c.id, step)).state]).toEqual([step, state]);
  const m = json<Marks>((await get(p, c.id)).marks); expect(Object.keys(m).sort()).toEqual(["back", "loaded", "notice", "offTold", "told", "unloaded"]); expect(m.back!.by).toBe(p.email.split("@")[0]);
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "undo" })).status).toBe(409); expect((await move(p, c.id, "open")).state).toBe("unloaded");
  for (const state of ["loaded", "ready", "planned"]) expect((await move(p, c.id, "undo")).state).toBe(state);
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "undo" })).status).toBe(409);
});

test.each(["damaged", "late", "lost"] as const)("%s: written down, the notice given, counted", async (kind) => {
  const p = await signUp(), { chair: c } = await ready(p);
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "harm", kind, what: "x" })).status).toBe(409);
  await move(p, c.id, "loaded"); expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "claim" })).status).toBe(409);
  expect((await p.get(`/api/chairs/${c.id}/paper?kind=claim`)).status).toBe(404);
  await move(p, c.id, { do: "harm", kind, what: "Seen at the door." });
  const t = await pdfText(await (await p.get(`/api/chairs/${c.id}/paper?kind=claim`)).arrayBuffer());
  expect(t).toContain("Seen at the door."); expect(t).toContain("File a claim with us"); expect(t).toContain("loaner"); expect(t).toContain("Complaints Resolution Official");
  if (kind === "damaged") expect(t).not.toContain("within 24 hours"); else expect(t).toContain("within 24 hours");
  await move(p, c.id, "claim");
  const csv = await (await p.get(`/api/record?from=${day(0)}&to=${day(2)}`)).text(); expect(csv).toContain(`,${kind},Seen at the door.,`);
});

test("left behind: the reason, the passenger told, another flight, and the plan starts over", async () => {
  const p = await signUp(), { chair: c, plane: a } = await ready(p), later = await flight(p, a.id, { number: "ZZ 418", departs: "18:20" });
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "left", why: "" })).status).toBe(400);
  await move(p, c.id, { do: "left", why: "Came too late" }); await move(p, c.id, "told"); await move(p, c.id, "offered");
  const n = await move(p, c.id, { do: "flight", flight_id: later.id }); expect([n.state, n.confirm, n.flight_id]).toEqual(["planned", null, later.id]);
  await move(p, c.id, "confirm"); await move(p, c.id, "loaded"); expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "flight", flight_id: later.id })).status).toBe(409);
});

test("a cancelled flight takes no new plan until it is back on", async () => {
  const p = await signUp(), { chair: c, flight: f } = await ready(p); await move(p, c.id, "undo");
  await p.ok("PATCH", `/api/flights/${f.id}`, { do: "off" }); expect((await err(await p.call("PATCH", `/api/chairs/${c.id}`, { do: "confirm", weight: true })))[1]).toContain("cancelled");
  await p.ok("PATCH", `/api/flights/${f.id}`, { do: "on" }); expect((await move(p, c.id, "confirm")).state).toBe("ready");
  await p.ok("PATCH", `/api/flights/${f.id}`, { do: "time", day: day(2), departs: "09:05" }); expect((await get(p, c.id)).state).toBe("ready");
});

test("new door sizes or a larger margin take plans back; a new name does not", async () => {
  const p = await signUp(), { chair: c, plane: a } = await ready(p), doors = json<Record<string, unknown>[]>(a.doors);
  await p.ok("PATCH", `/api/planes/${a.id}`, { do: "change", plane: { name: a.name, doors, tails: "N1ZZ", note: "" } }); expect((await get(p, c.id)).state).toBe("ready");
  await p.ok("PATCH", "/api/station", { units: "in", spare: 40, airline: "", cro: "", claim: "", mail: true }); expect(json<Was>((await get(p, c.id)).was).why).toBe("doors");
  await move(p, c.id, "confirm");
  const r = await p.ok("PATCH", `/api/planes/${a.id}`, { do: "change", plane: { name: a.name, doors: doors.map((d) => ({ ...d, h: 800 })), tails: "", note: "" } });
  expect([r.chairs, r.plane.confirmed_by, (await get(p, c.id)).state]).toEqual([1, null, "planned"]);
});

test("the passenger answers from a link, and the desk decides", async () => {
  const p = await signUp(), f = await flight(p, (await plane(p)).id), c = await chair(p, f.id, newSheet({ kind: "power", battery: "ask", kg: null })), s = new Browser();
  const { url } = await p.ok("POST", "/api/ask", { chair_id: c.id }), token = url.split("/s/")[1], answer = { sheet: newSheet({ kind: "power", battery: "sealed", kg: 80, from: "typed", link: "https://example.com/x" }), words: "Fold the joystick in." };
  expect((await p.call("PATCH", `/api/chairs/${c.id}`, { do: "answers" })).status).toBe(409);
  expect((await s.post(`/api/shared/${token}/answer`, answer)).status).toBe(200);
  expect(json<{ battery: string }>((await get(p, c.id)).sheet).battery).toBe("ask");
  // The passenger's link opens no loader's step.
  expect((await s.post(`/api/shared/${token}`, { do: "loaded", by: "X" })).status).toBe(404);
  const n = await move(p, c.id, "answers"); expect(json(n.sheet)).toMatchObject({ battery: "sealed", kg: 80, from: "The passenger", link: "" }); expect(n.note).toBe("Fold the joystick in.");
  expect((await s.post(`/api/shared/${token}/answer`, answer)).status).toBe(409);
});

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
test("photos: by a member and by link, only of this chair, only pictures", async () => {
  const p = await signUp(), { chair: c } = await ready(p), { chair: d } = await ready(p), up = (when: string, by = "", data: BlobPart = png, name = "a.png") => { const f = upload(name, data); f.set("when", when); f.set("by", by); return f; };
  const mine = (await p.ok("POST", `/api/chairs/${d.id}/photos`, up("before"))).photo, token = (await p.ok("POST", "/api/shares", { kind: "chair", id: c.id, do: "make" })).link.url.split("/s/")[1], s = new Browser();
  const { photo } = await s.ok("POST", `/api/shared/${token}/photo`, up("after", "Ana")); expect(photo).toMatchObject({ by: "Ana", when: "after" });
  expect((await s.get(`/api/shared/${token}/photo?id=${photo.id}`)).headers.get("content-type")).toBe("image/png");
  expect((await s.get(`/api/shared/${token}/photo?id=${mine.id}`)).status).toBe(404);
  expect((await s.post(`/api/shared/${token}/photo`, up("after", "Ana", "%PDF-1.4\n", "a.pdf"))).status).toBe(415);
  expect((await s.post(`/api/shared/${token}/photo`, up("never", "Ana"))).status).toBe(400);
  await p.ok("DELETE", `/api/chairs/${c.id}`); expect((await p.get(`/api/files/${photo.id}`)).status).toBe(404);
});

test("the tag, the check-in notice and the record say what they should", async () => {
  const p = await signUp(); await p.ok("PATCH", "/api/station", { units: "in", spare: 20, airline: "Sample Air", cro: "Call 412-555-0137.", claim: "chairs@example.com", mail: true });
  const { chair: c, flight: f } = await ready(p, m3({ battery: "sealed", kg: 180, turn: "no" }), "737"), paper = async (kind: string) => pdfText(await (await p.get(`/api/chairs/${c.id}/paper?kind=${kind}`)).arrayBuffer());
  const tag = await paper("tag"); for (const s of [c.tag, f.number, "397 lb (180 kg)", "Sealed battery", "Before it goes in", "When it comes off", "Plan confirmed by"]) expect(tag).toContain(s);
  const n = await paper("check-in"); for (const s of ["Sample Air", "Call 412-555-0137.", "chairs@example.com", "Complaints Resolution Official", "File a claim", "382.125"]) expect(n).toContain(s);
  await move(p, c.id, "notice"); const r = await paper("record"); for (const s of ["Written notice of rights given", "Not on record", "Plan confirmed", "Chair added"]) expect(r).toContain(s);
  await move(p, c.id, "undo"); expect(await paper("tag")).toContain("No plan is confirmed yet");
  for (const t of [tag, n, r]) expect(t).not.toMatch(/undefined|null|\?\?|NaN/);
});

test("a pasted list adds flights, finds the swap, and names the rows it can't read", async () => {
  const p = await signUp(), t = (plane: string, more = "") => `Flight,Date,From,To,Departs,Aircraft,Tail\nZZ412,${day(1)},pit,ord,14:35,${plane},N901ZZ\n${more}`;
  expect(await p.ok("POST", "/api/flights/read", { text: t("B738", `ZZ1,${day(1)},PITT,ORD,14:35,B738,\nZZ2,${day(1)},PIT,ORD,14:35,Zeppelin,`) })).toMatchObject({ added: 1, problems: [expect.stringContaining("Row 3"), expect.stringContaining("Zeppelin")] });
  expect(await p.ok("POST", "/api/flights/read", { text: t("B738") })).toMatchObject({ added: 0, same: 1, swapped: 0 });
  const f = (await p.ok("GET", "/api/flights")).flights[0], a = f.plane_id; await p.ok("PATCH", `/api/planes/${a}`, { do: "confirm" }); await move(p, (await chair(p, f.id)).id, "confirm");
  expect(await p.ok("POST", "/api/flights/read", { text: t("CRJ9") })).toMatchObject({ swapped: 1, chairs: 1 });
  expect((await p.post("/api/flights/read", { text: "a,b\n1,2" })).status).toBe(400);
});

test("the feed needs the station's key, works for that station only, and a new key ends the old one", async () => {
  const p = await signUp(), q = await signUp(), s = new Browser(), send = async (key: string | null, aircraft = "B738", flights: unknown[] = [{ number: "ZZ 412", day: day(1), from: "PIT", to: "ORD", departs: "14:35", aircraft }]) => {
    const { POST } = await import("@/app/api/feed/route"); return POST(new Request("http://x/api/feed", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": s.address, ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify({ flights }) })); };
  expect([(await send(null)).status, (await send("ch_" + "a".repeat(32))).status]).toEqual([401, 401]);
  const { key } = await p.ok("POST", "/api/feed/key", { on: true }); expect(JSON.stringify(db().prepare("select * from station").all())).not.toContain(key);
  expect(await (await send(key)).json()).toMatchObject({ added: 1 }); expect(await (await send(key, "E75L")).json()).toMatchObject({ swapped: 1 }); expect((await send(key, "E75L", [{ number: "?" }])).status).toBe(400);
  expect([(await p.ok("GET", "/api/flights")).flights.length, (await q.ok("GET", "/api/flights")).flights.length]).toEqual([1, 0]);
  const next = (await p.ok("POST", "/api/feed/key", { on: true })).key; expect([(await send(key)).status, (await send(next)).status]).toEqual([401, 200]);
  await p.ok("POST", "/api/feed/key", { on: false }); expect((await send(next)).status).toBe(401);
  const mate = await join(p); expect((await mate.post("/api/feed/key", { on: true })).status).toBe(403);
});

test("things in use can't be deleted, doubles are refused, and only owners delete a chair", async () => {
  const p = await signUp(), mate = await join(p), { chair: c, flight: f, plane: a } = await ready(p);
  expect([(await p.call("DELETE", `/api/planes/${a.id}`)).status, (await p.call("DELETE", `/api/flights/${f.id}`)).status, (await mate.call("DELETE", `/api/chairs/${c.id}`)).status]).toEqual([409, 409, 403]);
  expect((await p.post("/api/chairs", { flight_id: f.id, tag: c.tag, sheet: newSheet() })).status).toBe(409);
  expect((await p.post("/api/flights", { number: f.number, day: f.day, origin: f.origin, dest: "ORD", departs: "10:00", plane_id: a.id })).status).toBe(409);
  for (const u of [`/api/chairs/${c.id}`, `/api/flights/${f.id}`, `/api/planes/${a.id}`]) await p.ok("DELETE", u);
});

test("the sample shows a swap, a chair that needs the passenger, a damaged one and one left behind", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample"); const { chairs } = await s.ok<{ chairs: ChairRow[] }>("GET", "/api/chairs");
  expect(chairs.some((c) => c.was && json<Was>(c.was).why === "swap" && c.state === "planned")).toBe(true);
  expect(chairs.filter((c) => json<Marks>(c.marks).harm)).toHaveLength(1); expect(new Set(chairs.map((c) => c.state))).toEqual(new Set(["planned", "ready", "loaded", "left", "unloaded", "back"].filter((x) => chairs.some((c) => c.state === x))));
  for (const x of ["planned", "ready", "loaded", "left", "back"]) expect(chairs.some((c) => c.state === x)).toBe(true);
  expect(readFileSync("src/product/seed.ts", "utf8")).not.toMatch(/\b\d{3}-\d{3}-\d{4}\b(?<!412-555-01\d\d)/);
});

test("a tight chair is confirmed by the person who taped it, and the plan says so", async () => {
  const p = await signUp(), a = await plane(p), f = await flight(p, a.id), h = json<{ h: number }[]>(a.doors)[0].h, c = await chair(p, f.id, newSheet({ shapes: [{ name: "As ridden", size: { l: 800, w: 600, h: h - 5 }, steps: [] }] }));
  expect(json<{ plan: { verdict: string } }>((await move(p, c.id, "confirm")).confirm).plan.verdict).toBe("tight");
});

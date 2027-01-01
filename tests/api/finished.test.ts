import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { db } from "@/server/db";
import type { ChairRow, Marks } from "@/product/book";
import { currentWorkspace, type Workspace } from "@/server/workspace";
import { chair, day, flight, json, move, newPlane, newSheet, plane, ready } from "./chairs";
import { Browser, join, type Person, signUp } from "./helpers";
import { pdfText } from "./pdf-text";

// The pages read the person from the request. Here the test says who looks.
let seen: Workspace;
vi.mock("@/server/page", () => ({ pageWorkspace: async () => seen }));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), useRouter: () => ({ push() {}, refresh() {} }) }));
const workspace = async (p: Person) => (await currentWorkspace(new Headers({ cookie: [...p.cookies].map(([k, v]) => `${k}=${v}`).join("; ") })))!;

const no = async (r: Response) => { const b = await r.json(); return [r.status, b.error as string] as const; };
const get = async (p: Person, id: string): Promise<ChairRow> => (await p.ok("GET", `/api/chairs/${id}`)).chair;
const record = async (p: Person, id: string) => pdfText(await (await p.get(`/api/chairs/${id}/paper?kind=record`)).arrayBuffer()).replace(/\s+/g, " ");
const name = (p: Person) => p.email.split("@")[0];
const step = (p: Person, id: string, body: unknown) => p.call("PATCH", `/api/chairs/${id}`, body);
const link = async (p: Person, id: string) => (await p.ok("POST", "/api/shares", { kind: "chair", id, do: "make" })).link.url.split("/s/")[1] as string;

test("a closed record can't be undone: it is opened first, and the history keeps what stood there", async () => {
  const p = await signUp(), mate = await join(p), { chair: c } = await ready(p);
  for (const s of ["loaded", "unloaded", "back"]) await move(mate, c.id, s);
  expect(await no(await step(mate, c.id, { do: "undo" }))).toEqual([409, "This record is closed. Open it again first."]);
  expect((await get(p, c.id)).state).toBe("back");
  expect((await move(mate, c.id, "open")).state).toBe("unloaded"); expect((await step(mate, c.id, { do: "open" })).status).toBe(409);
  const t = await record(p, c.id); expect(t).toContain("Record opened again. Back with the passenger"); expect(t).toContain(`Before: Back with the passenger (${name(mate)},`);
  expect((await move(mate, c.id, "undo")).state).toBe("loaded");
});

test("damage that the passenger got a notice about can't be written over or taken back, by the desk or by the crew's link", async () => {
  const p = await signUp(), { chair: c } = await ready(p), crew = new Browser(), token = await link(p, c.id), harm = (what: string) => ({ do: "harm", kind: "damaged", what });
  await move(p, c.id, "loaded"); await move(p, c.id, harm("Left armrest bent.")); await move(p, c.id, "claim");
  expect((await no(await step(p, c.id, harm("Nothing wrong."))))[0]).toBe(409); expect((await no(await step(p, c.id, { do: "undo" })))[0]).toBe(409);
  expect((await crew.post(`/api/shared/${token}`, { ...harm("Nothing wrong."), by: "Kim" })).status).toBe(409);
  expect((await step(p, c.id, { do: "sheet", sheet: newSheet({ kg: 20 }) })).status).toBe(409);
  expect(json<Marks>((await get(p, c.id)).marks).harm!.what).toBe("Left armrest bent.");
  // Opened again, the words can be corrected, and the first ones stay with their name.
  await move(p, c.id, "open"); expect((await crew.post(`/api/shared/${token}`, { ...harm("Right armrest bent."), by: "Kim" })).status).toBe(200);
  const t = await record(p, c.id); expect(t).toContain(`Something went wrong: damaged, Left armrest bent. (${name(p)},`); expect(t).toContain(`Notice after mishandling given (${name(p)},`);
  await move(p, c.id, "undo"); expect(json<Marks>((await get(p, c.id)).marks).harm).toBeUndefined(); expect(await record(p, c.id)).toContain("Something went wrong: damaged, Right armrest bent. (Kim,");
});

test("a chair left behind keeps its reason when it moves on, and a damaged one stays with its flight", async () => {
  const p = await signUp(), { chair: c, plane: a, flight: f } = await ready(p), later = await flight(p, a.id, { number: "ZZ 418", departs: "18:20" });
  await move(p, c.id, { do: "left", why: "Came too late" }); await move(p, c.id, "told"); await move(p, c.id, { do: "flight", flight_id: later.id });
  const t = await record(p, c.id); expect(t).toContain(`Flight ${f.number}, ${f.day}; Plan confirmed for the`); expect(t).toContain(`Did not go: Came too late (${name(p)},`); expect(t).toContain(`Passenger told (${name(p)},`);
  const d = (await ready(p)).chair; await move(p, d.id, "loaded"); await move(p, d.id, { do: "harm", kind: "damaged", what: "Wheel off." }); await move(p, d.id, { do: "left", why: "Taken off again" });
  expect((await step(p, d.id, { do: "flight", flight_id: later.id })).status).toBe(409); expect(json<Marks>((await get(p, d.id)).marks).harm!.what).toBe("Wheel off.");
});

test("a swap keeps who confirmed the plan and who loaded the chair, and a chair on board can't be confirmed again", async () => {
  const p = await signUp(), { chair: c, flight: f } = await ready(p), small = await plane(p, "e175");
  await move(p, c.id, "loaded"); expect((await step(p, c.id, { do: "confirm" })).status).toBe(409);
  await p.ok("PATCH", `/api/flights/${f.id}`, { do: "plane", plane_id: small.id, tail: "" });
  const t = await record(p, c.id); expect(t).toContain("Plan taken back"); expect(t).toMatch(new RegExp(`Before: Plan confirmed for the Boeing 737[^;]*; On board \\(${name(p)},`));
});

test("only an owner deletes a chair, a checked sheet, a checked plane or a flight a chair was on, and the refusal names them", async () => {
  const p = await signUp(), mate = await join(p), { chair: c, flight: f, plane: a } = await ready(p), ask = `Ask ${name(p)}.`;
  expect(await no(await mate.call("DELETE", `/api/chairs/${c.id}`))).toEqual([403, `Only an owner can delete a chair. ${ask}`]);
  const { sheet: s } = await p.ok("POST", "/api/sheets", newSheet({ name: "Checked" })); await mate.ok("PATCH", `/api/sheets/${s.id}`, { do: "confirm" });
  // A change clears the check, not the mark.
  await mate.ok("PATCH", `/api/sheets/${s.id}`, { do: "change", sheet: newSheet({ name: "Checked", kg: 15 }) });
  expect(await no(await mate.call("DELETE", `/api/sheets/${s.id}`))).toEqual([403, `Somebody checked this sheet. Only an owner can delete it. ${ask}`]);
  const spare = await plane(p, "a320"); await mate.ok("PATCH", `/api/planes/${spare.id}`, { do: "change", plane: newPlane({ name: "Spare" }) });
  expect(await no(await mate.call("DELETE", `/api/planes/${spare.id}`))).toEqual([403, `Somebody checked the doors of this plane. Only an owner can delete it. ${ask}`]);
  const later = await flight(p, a.id, { number: "ZZ 419", departs: "19:20" }); await move(mate, c.id, { do: "left", why: "Too late" }); await move(mate, c.id, { do: "flight", flight_id: later.id });
  expect(await no(await mate.call("DELETE", `/api/flights/${f.id}`))).toEqual([403, `A chair went on this flight or was left behind from it. Only an owner can delete it. ${ask}`]);
  for (const u of [`/api/flights/${f.id}`, `/api/planes/${spare.id}`, `/api/sheets/${s.id}`, `/api/chairs/${c.id}`]) await p.ok("DELETE", u);
});

test("unfinished work stays free: a member deletes an unchecked sheet and plane, and a flight a chair only waited on", async () => {
  const p = await signUp(), mate = await join(p), a = await plane(p), b = await plane(p, "a320", false), f = await flight(p, a.id), g = await flight(p, a.id, { number: "ZZ 420", departs: "20:20" }), c = await chair(p, f.id);
  await move(mate, c.id, "confirm"); await move(mate, c.id, "undo"); await move(mate, c.id, { do: "flight", flight_id: g.id });
  const { sheet: s } = await p.ok("POST", "/api/sheets", newSheet({ name: "Nobody checked" }));
  for (const u of [`/api/flights/${f.id}`, `/api/planes/${b.id}`, `/api/sheets/${s.id}`]) await mate.ok("DELETE", u);
});

test("asking a passenger again, or a second answer, keeps the first answer in the history", async () => {
  const p = await signUp(), f = await flight(p, (await plane(p)).id, { day: day(2) }), c = await chair(p, f.id, newSheet(), { note: "Owner said: by the frame." }), s = new Browser(), answer = (words: string) => ({ sheet: newSheet({ kg: 21 }), words });
  const ask = async () => (await p.ok("POST", "/api/ask", { chair_id: c.id })).url.split("/s/")[1] as string, one = await ask();
  await s.ok("POST", `/api/shared/${one}/answer`, answer("First words.")); await s.ok("POST", `/api/shared/${one}/answer`, answer("Second words.")); await move(p, c.id, "answers"); await ask();
  const t = await record(p, c.id); expect(t).toMatch(/Passenger answered\. Before: The passenger's answer: .*First words\./); expect(t).toMatch(/Passenger asked about the chair\. Before: The passenger's answer: .*Second words\./);
  const used = db().prepare("select before from audit where workspace_id = ? and action = 'answers.used'").get(p.ws) as { before: string }; expect(json(used.before)).toMatchObject({ note: "Owner said: by the frame." });
});

test("the pages show the checked version after a change, the closed record, and whom to ask", async () => {
  const p = await signUp(), mate = await join(p), { chair: c, plane: a } = await ready(p), { sheet: s } = await p.ok("POST", "/api/sheets", newSheet({ name: "Checked", kg: 14 })), ask = `Ask ${name(p)}.`;
  await mate.ok("PATCH", `/api/sheets/${s.id}`, { do: "confirm" }); await p.ok("PATCH", `/api/sheets/${s.id}`, { do: "change", sheet: newSheet({ name: "Checked", kg: 20 }) });
  await p.ok("PATCH", `/api/planes/${a.id}`, { do: "change", plane: newPlane({ name: "Renamed" }) });
  const d = (await ready(p, newSheet(), "a320")).chair; for (const x of ["loaded", "unloaded", "back"]) await move(p, d.id, x);
  seen = (await workspace(mate)); const show = async (page: Promise<{ default: (x: never) => Promise<React.ReactElement> }>, id = "") => renderToStaticMarkup(await (await page).default({ params: Promise.resolve({ id }) } as never)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const sheets = await show(import("@/app/app/sheets/[id]/page"), s.id); expect(sheets).toContain("Earlier checked versions: 1"); expect(sheets).toContain(`Checked by ${name(mate)},`); expect(sheets).toContain("31 lb (14 kg)"); expect(sheets).toContain(ask); expect(sheets).not.toContain("Delete this sheet");
  const planes = await show(import("@/app/app/planes/page")); expect(planes).toContain("Earlier checked versions: 1"); expect(planes).toContain("Boeing 737-700, 800, 900 and MAX. Checked by"); expect(planes).toContain(ask); expect(planes).not.toContain("Delete this plane");
  const over = await show(import("@/app/app/chairs/[id]/page"), d.id); expect(over).toContain("Open the record again"); expect(over).not.toContain("Take back the last step"); expect(over).toContain(`Only an owner can delete a chair. ${ask}`);
  expect(await show(import("@/app/app/chairs/[id]/page"), c.id)).toContain("Before: Plan confirmed for the");
  seen = (await workspace(p)); expect(await show(import("@/app/app/sheets/[id]/page"), s.id)).toContain("Delete this sheet");
});

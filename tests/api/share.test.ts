import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import type { ChairRow } from "@/product/book";
import { newSheet, ready } from "./chairs";
import { Browser, type Person, signUp } from "./helpers";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp();
  const { chair } = await ready(p, newSheet({ name: "Shared chair" }));
  const ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "chair", id: chair.id, do: what, ...extra });
  const token = tokenIn((await ask("make")).link.url);
  return { p, chair, ask, token };
}
const answer = (token: string, move: unknown = { do: "left", why: "Too late", by: "Sam" }, b = new Browser()) => b.post(`/api/shared/${token}`, move);
const title = (token: string) => JSON.parse(openShare<ChairRow>(token, "chair", "10.9.9.9").row.sheet).name;

test("a loader without an account works one chair and nothing else", async () => {
  const { p, chair, token } = await shared(), row = () => openShare<ChairRow>(token, "chair", "10.9.9.9").row;
  expect(token).toMatch(/^[\w-]{22}$/);
  expect(title(token)).toBe("Shared chair");
  // No name, no step.
  expect((await answer(token, { do: "loaded", by: " " })).status).toBe(400);
  expect((await answer(token, { do: "unloaded", by: "Sam" })).status).toBe(409);
  expect((await answer(token, { do: "loaded", by: "Sam", ticks: ["l0", "l1"] })).status).toBe(200);
  expect(row()).toMatchObject({ state: "loaded", ticks: '["l0","l1"]' });
  // Confirming a plan, changing the chair or giving a notice stays with the station's own people.
  for (const move of [{ do: "confirm" }, { do: "sheet", sheet: newSheet() }, { do: "notice" }, { do: "about", booking: "x", note: "" }, { do: "undo" }]) expect([move.do, (await answer(token, move)).status]).toEqual([move.do, 400]);
  expect((await answer(token, { do: "unloaded", by: "Ana" })).status).toBe(200);
  expect((await answer(token, { do: "harm", kind: "damaged", what: "Bent footrest", by: "Ana" })).status).toBe(200);
  expect(JSON.parse(row().marks).harm).toMatchObject({ by: "Ana", what: "Bent footrest" });
  expect(db().prepare("select user_name, subject from audit where workspace_id = ? and action = 'chair.harm'").get(p.ws)).toEqual({ user_name: "Ana (by link)", subject: `${chair.tag}: damaged: Bent footrest` });
});

test("a member can see the same link again, though the database can't show it", async () => {
  const { ask, token } = await shared();
  expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});

test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token } = await shared();
  const second = tokenIn((await ask("renew")).link.url);
  expect(second).not.toBe(token);
  expect([(await answer(token)).status, (await answer(second)).status]).toEqual([404, 200]);
  expect((await ask("stop")).link).toBeNull();
  expect((await answer(second)).status).toBe(404);
  const third = tokenIn((await ask("make")).link.url);
  expect([token, second]).not.toContain(third);
  db().prepare("update share set expires_at = '2020-01-01'").run();
  expect((await answer(third)).status).toBe(404);
  expect(() => title(third)).toThrow("does not work any more");
});

test("extending keeps the address", async () => {
  const { ask, token } = await shared();
  const { link } = await ask("extend", { days: 400 });
  expect(tokenIn(link.url)).toBe(token);
  expect(new Date(link.expiresAt).getTime()).toBeGreaterThan(Date.now() + 399 * 86400_000);
});

test("a link stops when its record or workspace is deleted", async () => {
  const { p, chair, token } = await shared();
  await p.ok("DELETE", `/api/chairs/${chair.id}`);
  expect((await answer(token)).status).toBe(404);
  const other = await shared();
  await other.p.ok("POST", "/api/auth/organization/delete", { organizationId: other.p.ws });
  expect((await answer(other.token)).status).toBe(404);
});

test("nobody can make, stop or see a link to another workspace's record", async () => {
  const { chair, token } = await shared();
  const b: Person = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await b.post("/api/shares", { kind: "chair", id: chair.id, do: what })).status]).toEqual([what, 404]);
  expect((await answer(token)).status).toBe(200);
});

test("only listed tables can be shared, and a link opens only its own kind", async () => {
  const { p, token } = await shared();
  for (const kind of ["file", "user", "audit"]) expect((await p.post("/api/shares", { kind, id: "x", do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});

test("after the secret changes, old links work until a member asks for the link again", async () => {
  const { ask, token } = await shared();
  process.env.AUTH_SECRET = "another secret that is long enough to use";
  try {
    expect(title(token)).toBe("Shared chair");
    const now = tokenIn((await ask("make")).link.url);
    expect(now).not.toBe(token);
    expect(title(now)).toBe("Shared chair");
    expect(() => title(token)).toThrow();
  } finally { delete process.env.AUTH_SECRET; }
});

test("answers are limited by link, guesses by address, and other sites can't answer", async () => {
  const { token } = await shared();
  const evil = new Browser();
  evil.origin = "https://evil.example.com";
  expect((await answer(token, undefined, evil)).status).toBe(403);
  const byLink: number[] = [];
  for (let i = 0; i < 31; i++) byLink.push((await answer(token)).status);
  expect([byLink[0], byLink.at(-1)]).toEqual([200, 429]);
  const one = new Browser();
  const guesses: number[] = [];
  for (let i = 0; i < 121; i++) guesses.push((await answer("A".repeat(22), undefined, one)).status);
  expect([guesses[0], guesses.at(-1)]).toEqual([404, 429]);
});

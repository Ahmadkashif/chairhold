import { expect, test } from "vitest";
import { chair, flight, newSheet, plane } from "./chairs";
import { join, signUp, upload } from "./helpers";

const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

test("the photo of a chair stays when a second chair with the same photo is deleted", async () => {
  const o = await signUp(), m = await join(o), f = await flight(o, (await plane(o)).id), picture = upload("a.png", png);
  const first = await chair(o, f.id); picture.set("when", "before");
  const photo = (await o.ok("POST", `/api/chairs/${first.id}/photos`, picture)).photo.id as string;
  const second = await chair(m, f.id, newSheet(), { photo });
  await o.ok("DELETE", `/api/chairs/${second.id}`);
  expect((await o.get(`/api/files/${photo}`)).status).toBe(200);
  await o.ok("DELETE", `/api/chairs/${first.id}`);
  expect((await o.get(`/api/files/${photo}`)).status).toBe(404);
});

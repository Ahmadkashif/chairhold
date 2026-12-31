import { json, newPlane, newSheet, ready } from "./chairs";
import { pdf, type Person, upload } from "./helpers";

const secret = newSheet({ name: "SECRET-A" }), made = (p: Person) => ready(p, secret);
/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/planes/[id]": { make: async (p) => `/api/planes/${(await p.ok("POST", "/api/planes", newPlane({ name: "SECRET-A" }))).plane.id}`, change: { do: "change", plane: newPlane({ name: "stolen" }) } },
  "/api/sheets/[id]": { make: async (p) => `/api/sheets/${(await p.ok("POST", "/api/sheets", secret)).sheet.id}`, change: { do: "change", sheet: newSheet({ name: "stolen" }) } },
  "/api/flights/[id]": { make: async (p) => { const { plane } = await p.ok("POST", "/api/planes", newPlane()); return `/api/flights/${(await p.ok("POST", "/api/flights", { number: "ZZ 900", day: "2030-01-01", origin: "PIT", dest: "ORD", departs: "10:00", plane_id: plane.id })).flight.id}`; }, change: { do: "off" } },
  "/api/chairs/[id]": { make: async (p) => `/api/chairs/${(await made(p)).chair.id}`, change: { do: "about", booking: "stolen", note: "" } },
  "/api/chairs/[id]/photos": { make: async (p) => { const c = await p.ok("GET", "/api/chairs"); return `/api/chairs/${c.chairs[0].id}/photos`; }, change: { when: "before" } },
  "/api/chairs/[id]/paper": { make: async (p) => { const c = await p.ok("GET", "/api/chairs"); return `/api/chairs/${c.chairs[0].id}/paper?kind=tag`; } },
};
export { json };

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/shared/[token]/photo", "/api/shared/[token]/answer", "/api/contact", "/api/feed"];

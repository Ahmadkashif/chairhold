import { z } from "zod";
import { exact } from "../engine/odd.ts";
import { batteries, kinds, turns } from "../engine/types.ts";

const text = (max: number) => z.string().trim().max(max), words = (max: number, say: string) => text(max).min(1, say);
const mm = (what: string, min = 100, max = 6000) => z.number(`Enter ${what}`).min(min, `${what} looks too small. Check the unit`).max(max, `${what} looks too large. Check the unit`).transform(exact);
/** Unusual figures that a person said are right. */
const sure = z.array(text(80)).max(12).optional();
const step = z.object({ do: words(300, "Write the step"), tool: text(80).default(""), bag: text(160).default("") });
export const SheetIn = z.object({
  name: words(120, "Enter the maker and model"),
  kind: z.enum(kinds), kg: z.number().min(3, "Weight looks too small").max(400, "Weight looks too large").nullable(),
  battery: z.enum(batteries), wh: z.number().int().min(10).max(5000).nullable().default(null), packs: z.number().int().min(1).max(4).default(1),
  code: text(60).default(""), turn: z.enum(turns), turnBy: text(120).default(""), off: text(300).default(""), hold: text(400).default(""),
  shapes: z.array(z.object({ name: words(60, "Name this shape"), size: z.object({ l: mm("The length"), w: mm("The width"), h: mm("The height") }), steps: z.array(step).max(12) })).min(1).max(4),
  from: text(200).default(""), link: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]).default(""), sure,
}).superRefine((s, c) => { s.shapes.forEach((x, i) => { if (i && !x.steps.length) c.addIssue({ code: "custom", path: ["shapes", i, "steps"], message: `Say how the chair gets to “${x.name}”` }); }); });
export const DoorIn = z.object({ name: words(40, "Name the door"), w: mm("The width"), h: mm("The height"), kg: z.number().min(10).max(5000).nullable(), deep: mm("The depth").nullable(), room: mm("The height inside").nullable(), sure });
export const PlaneIn = z.object({ name: words(80, "Name the plane"), type_key: text(20).nullable().default(null), tails: text(2000).default(""), note: text(400).default(""), doors: z.array(DoorIn).min(1, "Add at least one door").max(6).refine((d) => new Set(d.map((x) => x.name.toLowerCase())).size === d.length, "Give each door its own name") });
export const PlaneMove = z.union([z.object({ do: z.literal("confirm") }), z.object({ do: z.literal("change"), plane: PlaneIn })]);

const day = z.iso.date("Pick the day"), time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter the time as 14:35"), port = z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Use the airport's three letters");
const number = z.string().trim().toUpperCase().regex(/^[A-Z0-9]{2,3} ?\d{1,4}[A-Z]?$/, "Enter the flight as ZZ 412").transform((s) => s.replace(/^([A-Z0-9]{2,3}?) ?(\d{1,4}[A-Z]?)$/, "$1 $2"));
export const FlightIn = z.object({ number, day, origin: port, dest: port, departs: time, plane_id: words(64, "Pick the plane"), tail: text(12).default("") });
export const FlightMove = z.union([z.object({ do: z.literal("plane"), plane_id: words(64, "Pick the plane"), tail: text(12).default("") }), z.object({ do: z.literal("time"), day, departs: time }), z.object({ do: z.enum(["off", "on"]) })]);
export const FeedFlight = z.object({ number, day, from: port, to: port, departs: time, aircraft: text(80).default(""), tail: text(12).default("") });
export const Feed = z.object({ flights: z.array(FeedFlight).min(1).max(500) });

export const ChairIn = z.object({ flight_id: words(64, "Pick the flight"), tag: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,20}$/, "Use letters and figures for the tag number"), booking: text(40).default(""), note: text(1000).default(""), sheet: SheetIn, sheet_id: text(64).nullable().default(null), photo: text(64).nullable().default(null) });
const by = words(60, "Write your name");
const harm = z.object({ do: z.literal("harm"), kind: z.enum(["damaged", "late", "lost"]), what: words(1000, "Say what happened"), by: by.optional() });
/** What a loader can do from the link on the tag. */
export const LoaderMove = z.union([
  z.object({ do: z.literal("loaded"), by, ticks: z.array(text(20)).max(60).default([]) }), z.object({ do: z.literal("left"), why: words(500, "Say why it did not go in"), by }),
  z.object({ do: z.enum(["unloaded", "back"]), by }), harm.required({ by: true }),
]);
export const ChairMove = z.union([
  // `weight` is the tick of a person who looked the limit up, when none is stored for the door.
  z.object({ do: z.literal("confirm"), weight: z.boolean().default(false) }),
  z.object({ do: z.literal("about"), booking: text(40), note: text(1000) }),
  z.object({ do: z.literal("sheet"), sheet: SheetIn }),
  z.object({ do: z.literal("flight"), flight_id: words(64, "Pick the flight") }),
  z.object({ do: z.enum(["loaded", "unloaded", "back", "undo", "open", "notice", "told", "offered", "off-told", "claim", "answers"]) }),
  z.object({ do: z.literal("left"), why: words(500, "Say why it did not go in") }), harm,
]);
export type LoaderMove = z.infer<typeof LoaderMove>;
export type ChairMove = z.infer<typeof ChairMove>;
export const StationIn = z.object({ units: z.enum(["in", "cm"]), spare: z.number().min(0).max(100), airline: text(100), cro: text(400), claim: text(400), mail: z.boolean() });
/** A passenger may leave out what they don't know. */
export const Answer = z.object({ sheet: SheetIn, words: text(2000).default("") });

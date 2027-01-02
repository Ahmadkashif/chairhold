import { describe, expect, it } from "vitest";
import { read, show } from "@/client/units";
import { chairs } from "@/engine/chairs";
import { planeTypes } from "@/engine/doors";
import { asks, fit, judge } from "@/engine/fit";
import { doorOdds, settled, sheetOdds, swapped, swappedDoor } from "@/engine/odd";
import { chairSize, doorSize, headline, oddText, type Units } from "@/engine/say";
import type { Door, Kind, Sheet } from "@/engine/types";
import { sampleChairs } from "@/product/seed";

const size = (l: number, w: number, h: number, u: Units) => ({ l: read(String(l), u)!, w: read(String(w), u)!, h: read(String(h), u)! });
const typed = (l: number, w: number, h: number, u: Units, kind: Kind = "power", kg: number | null = 90): Sheet => ({ name: "Test chair", kind, kg, battery: "sealed", wh: null, packs: 1, code: "", turn: "no", turnBy: "", off: "", hold: "", shapes: [{ name: "As ridden", size: size(l, w, h, u), steps: [] }], from: "", link: "" });
const door = (w: number, h: number, u: Units, x: Partial<Door> = {}): Door => ({ name: "Forward door", w: read(String(w), u)!, h: read(String(h), u)!, kg: 300, deep: null, room: null, ...x });
const doorsOf = (k: string) => planeTypes.find((p) => p.key === k)!.doors;

describe("a size no real chair or door has is questioned before any Fits", () => {
  it.each<[string, Sheet, string, Units]>([
    ["a power chair in inches typed as cm", typed(42, 25, 46, "cm"), "e175", "cm"],
    ["a scooter in inches typed as cm", typed(48, 24, 40, "cm", "scooter"), "crj900", "cm"],
    ["a manual chair in inches typed as cm", typed(34, 24, 36, "cm", "manual", 14), "737", "cm"],
    ["a folding power chair in inches typed as cm", typed(41, 24, 39, "cm", "folding-power", 27), "737", "cm"],
    ["a chair in cm typed as inches", typed(107, 64, 117, "in"), "a319", "in"],
    ["a small chair in cm typed as inches", typed(80, 60, 90, "in", "manual", 12), "a319", "in"],
  ])("%s", (_, s, plane, u) => {
    const f = judge(s, doorsOf(plane)), text = headline(s, f, u);
    expect(f).toMatchObject({ verdict: "no", plan: null }); expect(text).toMatch(u === "cm" ? /in inches\?/ : /in centimeters\?/); expect(text).not.toMatch(/fits|tight/i);
    expect(asks(s, f, "Dana", u)[0]).toEqual({ key: "size", say: text });
    // Changed to the other unit, the real answer comes. Or a person says that they are right.
    const real = swapped(s, sheetOdds(s)[0])!; expect(sheetOdds(real)).toEqual([]); expect(judge(real, doorsOf(plane)).odd).toEqual([]);
    const sure = { ...s, sure: settled(s.sure, sheetOdds(s)) }; expect(judge(sure, doorsOf(plane))).toEqual({ ...fit(sure, doorsOf(plane)), odd: [] });
  });
  it("gives the E175 answer of the report after the change", () => {
    const s = swapped(typed(42, 25, 46, "cm"), sheetOdds(typed(42, 25, 46, "cm"))[0])!;
    expect(headline(s, judge(s, doorsOf("e175")), "cm")).toBe("Does not fit. At best it is 116.84 cm high, and the forward door is 88.9 cm. Too high by 27.94 cm.");
  });
  it.each([["typed in cm at a station in inches", door(48, 35, "cm"), "cm"], ["89 typed as inches", door(122, 89, "in"), "in"], ["35.0 in the wrong way round", door(1219, 889, "in"), "in"], ["a tall door in inches typed as cm", door(55, 57, "cm"), "cm"], ["a wide door in inches typed as cm", door(71, 48, "cm"), "cm"]] as [string, Door, Units][])("a door: %s", (_, d, u) => {
    const s = typed(42, 25, 30, "in"), f = judge(s, [d]); expect(f.plan).toBeNull(); expect(headline(s, f, u)).toMatch(/forward door/i); expect(headline(s, f, u)).toMatch(/\?/);
    const sure = { ...d, sure: settled(d.sure, doorOdds(d)) }; expect(judge(s, [sure]).odd).toEqual([]);
  });
  it("offers the other unit for a door, and only when that gives a real one", () => {
    expect(swappedDoor(door(48, 35, "cm"))).toMatchObject({ w: 1219.2, h: 889 }); expect(swappedDoor(door(122, 89, "in"))).toMatchObject({ w: 1220, h: 890 }); expect(swappedDoor(door(5, 89, "in"))).toBeNull();
  });
  it("asks at the limit, just under it and just over it", () => {
    const at = (h: number, w = 600, l = 1000) => sheetOdds({ ...typed(1, 1, 1, "in"), shapes: [{ name: "As ridden", size: { l, w, h }, steps: [] }] }).length;
    expect([at(599), at(600), at(601), at(1600), at(1601)]).toEqual([1, 0, 0, 0, 1]); expect([at(900, 349), at(900, 350), at(900, 1100), at(900, 1101)]).toEqual([1, 0, 0, 1]); expect([at(900, 600, 1800), at(900, 600, 1801)]).toEqual([0, 1]);
    const d = (w: number, h: number) => doorOdds({ ...door(1, 1, "in"), w, h }).length; expect([d(1200, 499), d(1200, 500), d(1200, 2000), d(1200, 2001), d(2001, 900)]).toEqual([1, 0, 0, 1, 1]);
  });
  it("looks at a smaller shape, the depth, the height inside and the weight too", () => {
    const s = typed(42, 25, 40, "in"); s.shapes.push({ name: "Folded", size: size(34, 24, 30.8, "cm"), steps: [{ do: "Fold it", tool: "", bag: "" }] }); expect(oddText(sheetOdds(s)[0], "cm")).toContain("Folded");
    expect(sheetOdds(typed(42, 25, 40, "in", "power", 388)).map((o) => oddText(o, "cm"))).toEqual([expect.stringMatching(/388 kg.*in pounds\?/)]);
    expect(doorOdds(door(48, 35, "in", { deep: 60 }))).toHaveLength(1); expect(doorOdds(door(48, 35, "in", { room: 330 }))).toHaveLength(1); expect(doorOdds(door(48, 35, "in", { kg: 30 }))).toHaveLength(1);
  });
  it("asks again when the numbers change after somebody said yes", () => {
    const s = typed(42, 25, 46, "cm"), sure = { ...s, sure: settled([], sheetOdds(s)) }; expect(sheetOdds(sure)).toEqual([]);
    expect(sheetOdds({ ...sure, shapes: [{ ...sure.shapes[0], size: size(43, 25, 46, "cm") }] })).toHaveLength(1);
  });
  it("has no question about any published chair or door, nor the sample", () => {
    for (const s of [...chairs.map((c) => c.sheet), ...Object.values(sampleChairs)]) expect([s.name, sheetOdds(s)]).toEqual([s.name, []]);
    for (const p of planeTypes) for (const d of p.doors) expect([p.name, doorOdds(d)]).toEqual([p.name, []]);
  });
});

describe("weight that was not compared is said beside the result", () => {
  const s = typed(42, 25, 30, "in", "power", 176);
  it("no limit at the door", () => { const f = judge(s, [door(48, 35, "in", { kg: null })]); expect(headline(s, f, "in")).toBe("Fits through the forward door: upright, on its wheels. 5 in to spare over the top. Weight was not compared: no limit is stored for this door."); expect(asks(s, f, "Dana", "in")).toEqual([{ key: "weight", say: expect.stringContaining("388 lb") }]); });
  it("no weight of the chair", () => { const x = { ...s, kg: null }, f = judge(x, [door(48, 35, "in")]); expect(headline(x, f, "in")).toMatch(/Weight was not compared: the chair's weight is not known\.$/); expect(asks(x, f, "Dana", "in").map((a) => a.key)).toEqual(["kg"]); });
  it("says nothing when both are there, at the limit and just under it, and stops just over it", () => {
    for (const kg of [176, 176.1]) { const f = judge(s, [door(48, 35, "in", { kg })]); expect(headline(s, f, "in")).not.toContain("Weight"); expect(asks(s, f, "Dana", "in")).toEqual([]); }
    expect(headline(s, judge(s, [door(48, 35, "in", { kg: 175.9 })]), "in")).toMatch(/^Does not fit\. At best it is too heavy/);
  });
});

describe("length", () => {
  it("is tight when nothing or less than 2 cm is left, and says so", () => {
    const s = typed(100, 60, 70, "cm"), at = (deep: number) => judge(s, [{ ...door(60, 90, "cm"), w: 700, deep }]);
    expect([at(999).verdict, at(1000).verdict, at(1019).verdict, at(1020).verdict]).toEqual(["no", "tight", "tight", "fits"]);
    expect(headline(s, at(1000), "cm")).toMatch(/^Tight .*0 cm to spare over the length\.$/); expect(headline(s, at(1020), "cm")).not.toContain("length"); expect(asks(s, at(1000), "Dana", "cm").map((a) => a.key)).toEqual(["tape"]);
  });
});

describe("a shown length is the length that was typed", () => {
  it("in inches and in centimeters, for chairs, doors and in the form", () => {
    for (let n = 100; n < 2000; n++) for (const u of ["in", "cm"] as const) { const t = String(n / 10), mm = read(t, u)!; expect([chairSize(mm, u), doorSize(mm, u), show(mm, u)]).toEqual([`${t} ${u}`, `${t} ${u}`, t]); }
    for (const t of ["42", "39", "44", "34.25", "34.125", "0.5"]) expect([chairSize(read(t, "in")!, "in"), doorSize(read(t, "in")!, "in"), show(read(t, "in"), "in")]).toEqual([`${t} in`, `${t} in`, t]);
  });
  it("still rounds a maker's millimeters against the risky side", () => { expect([chairSize(823, "in"), doorSize(812, "in")]).toEqual(["32.5 in", "31.9 in"]); });
  it("keeps every figure of the three finished videos", () => {
    const one = typed(42, 25, 45, "in"); one.shapes.push({ name: "Backrest folded", size: size(42, 25, 30, "in"), steps: [{ do: "Fold the backrest", tool: "", bag: "" }] });
    const d = (h: number) => [door(48, h, "in", { kg: 136.1 })], flat = { ...one, shapes: [one.shapes[0]] };
    expect(headline(flat, judge(flat, d(35)), "in")).toBe("Does not fit. At best it is 45 in high, and the forward door is 35 in. Too high by 10 in.");
    expect(headline(one, judge(one, d(35)), "in")).toBe("Fits through the forward door: backrest folded, upright, on its wheels. 5 in to spare over the top.");
    const ruth = typed(40, 25, 34.5, "in"), f = judge(ruth, d(35)); expect(headline(ruth, f, "in")).toBe("Tight through the forward door: upright, on its wheels. 0.5 in to spare over the top."); expect(asks(ruth, f, "Dana", "in")).toEqual([{ key: "tape", say: "It is tight. Put a tape on the chair and on the door, then confirm." }]);
  });
});

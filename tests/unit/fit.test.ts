import { describe, expect, it } from "vitest";
import { batteryPlan } from "@/engine/battery";
import { chairs } from "@/engine/chairs";
import { planeTypes, typeFrom } from "@/engine/doors";
import { asks, fit, judge, mark, turned } from "@/engine/fit";
import { goodGtin, readLabel } from "@/engine/label";
import { chairSize, doorSize, headline, stopText, weight } from "@/engine/say";
import { batteries, type Door, kinds, type Sheet, type Size, turns } from "@/engine/types";

const door = (h: number, w: number, x: Partial<Door> = {}): Door => ({ name: "Aft door", h, w, kg: null, deep: null, room: null, ...x });
const sheet = (size: Size, x: Partial<Sheet> = {}): Sheet => ({ name: "Test chair", kind: "power", kg: 150, battery: "sealed", wh: null, packs: 1, code: "", turn: "no", turnBy: "", off: "", hold: "", shapes: [{ name: "As ridden", size, steps: [] }], from: "", link: "", ...x });
const folded = (a: Size, b: Size, x: Partial<Sheet> = {}, tool = "") => sheet(a, { shapes: [{ name: "As ridden", size: a, steps: [] }, { name: "Folded", size: b, steps: [{ do: "Fold it", tool, bag: "" }] }], ...x });
const m3 = chairs.find((c) => c.key === "m3")!.sheet;

describe("the fit", () => {
  it("leaves a chair alone when it goes in as ridden", () => {
    const f = fit(folded({ l: 1000, w: 600, h: 800 }, { l: 1000, w: 600, h: 500 }), [door(900, 1200)]);
    expect(f).toMatchObject({ verdict: "fits", plan: { shape: 0, way: "upright", heading: "straight", over: 100 } });
  });
  it("folds before it turns, whatever the owner allows", () => {
    const f = fit(folded({ l: 700, w: 600, h: 1000 }, { l: 900, w: 600, h: 800 }, { turn: "side" }), [door(900, 1200)]);
    expect(f.plan).toMatchObject({ shape: 1, way: "upright" });
  });
  it("prefers a shape without tools", () => {
    const s = folded({ l: 1000, w: 600, h: 1100 }, { l: 1000, w: 600, h: 700 }, {}, "5 mm hex key"); s.shapes.push({ name: "Backrest down", size: { l: 1000, w: 600, h: 750 }, steps: [{ do: "a", tool: "", bag: "" }, { do: "b", tool: "", bag: "" }] });
    expect(fit(s, [door(900, 1200)]).plan!.shape).toBe(2);
  });
  it("never offers to tip a chair unless someone allowed it, and says what it would take", () => {
    const s = sheet({ l: 700, w: 600, h: 1000 }), f = fit(s, [door(900, 1200)]);
    expect(f).toMatchObject({ verdict: "no", plan: null, nearest: { why: "high", short: 100 }, ifTurned: { way: "back", high: 700 } });
    expect(fit({ ...s, turn: "back" }, [door(900, 1200)]).plan).toMatchObject({ way: "back", high: 700, long: 1000 });
  });
  it("lays it on its side only when that is allowed too", () => {
    const s = sheet({ l: 1000, w: 600, h: 1000 }, { turn: "back" });
    expect(fit(s, [door(700, 1200)]).verdict).toBe("no");
    expect(fit({ ...s, turn: "side" }, [door(700, 1200)]).plan).toMatchObject({ way: "side", high: 600 });
  });
  it("goes sideways through a door that is narrow, and straight when both work", () => {
    expect(fit(sheet({ l: 600, w: 800, h: 700 }), [door(900, 700)]).plan!.heading).toBe("sideways");
    expect(fit(sheet({ l: 600, w: 800, h: 700 }), [door(900, 1200)]).plan!.heading).toBe("straight");
  });
  it("picks the door that needs the least work, then the roomier one", () => {
    const s = folded({ l: 1000, w: 600, h: 860 }, { l: 1000, w: 600, h: 500 });
    expect(fit(s, [door(840, 1200), door(890, 1200, { name: "Forward door" })]).plan).toMatchObject({ door: "Forward door", shape: 0 });
    expect(fit(sheet({ l: 1000, w: 600, h: 700 }), [door(840, 1200), door(890, 1200, { name: "Forward door" })]).plan!.door).toBe("Forward door");
  });
  it("calls less than 2 cm tight, and exactly nothing left tight too", () => {
    expect(fit(sheet({ l: 900, w: 600, h: 881 }), [door(900, 1200)]).verdict).toBe("tight");
    expect(fit(sheet({ l: 900, w: 600, h: 880 }), [door(900, 1200)]).verdict).toBe("fits");
    expect(fit(sheet({ l: 900, w: 600, h: 900 }), [door(900, 1200)]).verdict).toBe("tight");
    expect(fit(sheet({ l: 900, w: 600, h: 901 }), [door(900, 1200)]).verdict).toBe("no");
    expect(fit(sheet({ l: 900, w: 662, h: 500 }), [door(900, 700)]).verdict).toBe("tight");
  });
  it("counts weight, depth and the height inside the hold", () => {
    const s = sheet({ l: 1000, w: 600, h: 700 });
    expect(fit(s, [door(900, 1200, { kg: 136 })])).toMatchObject({ verdict: "no", nearest: { why: "heavy", short: 14 } });
    expect(fit({ ...s, kg: null }, [door(900, 1200, { kg: 136 })]).verdict).toBe("fits");
    expect(fit(s, [door(900, 1200, { deep: 900 })]).plan!.heading).toBe("sideways");
    expect(fit(s, [door(900, 700, { deep: 900 })])).toMatchObject({ verdict: "no", nearest: { why: "deep", short: 100 } });
    expect(fit(s, [door(900, 1200, { room: 690 })])).toMatchObject({ verdict: "no", nearest: { why: "room", short: 10 } });
  });
  it("has no plan for a plane without doors", () => expect(fit(m3, [])).toMatchObject({ verdict: "no", plan: null, nearest: null, ifTurned: null }));
  it("agrees with a slow second method that turns the box one degree at a time", () => {
    // Shadow of a box turned about one axis, on the plane of the door. Any angle, not only the square ones.
    const shadow = (a: number, b: number, t: number) => a * Math.abs(Math.cos(t)) + b * Math.abs(Math.sin(t));
    const can = ({ l, w, h }: Size, d: Door, turn: Sheet["turn"]) => {
      for (const [x, y, z] of turn === "no" ? [[l, w, h]] : turn === "back" ? [[l, w, h], [h, w, l]] : [[l, w, h], [h, w, l], [l, h, w]])
        for (let deg = 0; deg <= 90; deg++) if (shadow(y, x, deg * Math.PI / 180) <= d.w + 1e-6 && z <= d.h) return true;
      return false;
    };
    let n = 0, seed = 7; const r = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + (seed % (b - a)); };
    for (let i = 0; i < 4000; i++) {
      const size = { l: r(400, 1300), w: r(400, 900), h: r(400, 1300) }, d = door(r(500, 1300), r(500, 1400)), turn = turns[i % 3];
      expect(fit(sheet(size, { turn }), [d]).verdict !== "no", JSON.stringify([size, d, turn])).toBe(can(size, d, turn)); n++;
    }
    expect(n).toBe(4000);
  });
  it("turns a box the way hands do", () => {
    expect(turned({ l: 3, w: 2, h: 5 }, "back")).toEqual({ l: 5, w: 2, h: 3 });
    expect(turned({ l: 3, w: 2, h: 5 }, "side")).toEqual({ l: 3, w: 5, h: 2 });
  });
  it("changes its mark when anything a loader relies on changes", () => {
    const d = [door(900, 1200)], a = mark(m3, d, 20);
    for (const b of [mark({ ...m3, kg: 177 }, d, 20), mark({ ...m3, turn: "back" }, d, 20), mark(m3, [door(899, 1200)], 20), mark(m3, d, 25), mark({ ...m3, battery: "spillable" }, d, 20)]) expect(b).not.toBe(a);
    expect(mark({ ...m3, from: "x" }, d, 20)).toBe(a);
  });
});

describe("every plane and every chair on the lists", () => {
  it.each(planeTypes.map((p) => [p.short, p] as const))("%s: its own codes find it, and a small folded chair goes in", (_, p) => {
    for (const c of [...p.codes, p.short, p.name]) expect(typeFrom(c)?.key, c).toBe(p.key);
    expect(p.sources.length).toBeGreaterThan(0);
    expect(fit(chairs.find((c) => c.key === "f309")!.sheet, p.doors).verdict).toBe("fits");
  });
  it.each(chairs.map((c) => [c.sheet.name, c] as const))("%s: its small shape is smaller, and it starts as not to be tipped", (_, { sheet: s }) => {
    const box = (z: Size) => z.l * z.w * z.h;
    expect(box(s.shapes[1].size)).toBeLessThan(box(s.shapes[0].size));
    expect(s.turn).toBe("no"); expect(s.link).toMatch(/^https:/);
    expect(fit(s, planeTypes.find((p) => p.key === "a320")!.doors.map((d) => ({ ...d, kg: null }))).verdict).toBe("fits");
    expect(readLabel(`Model: ${s.name}\nSN 12`, chairs.map((c) => c.sheet.name)).model).toBe(s.name);
  });
  it("has no code twice", () => { const all = planeTypes.flatMap((p) => p.codes); expect(new Set(all).size).toBe(all.length); });
  it("a big power chair: in through the 737's doors, not through the A220's", () => {
    const at = (k: string) => fit(m3, planeTypes.find((p) => p.key === k)!.doors);
    expect(at("737")).toMatchObject({ verdict: "fits", plan: { door: "Forward door", shape: 1 } });
    expect(at("737").doors[1].plan!.verdict).toBe("tight");
    expect(at("a220")).toMatchObject({ verdict: "no", nearest: { why: "high", short: 11 } });
    expect(at("a320").nearest).toMatchObject({ why: "heavy", short: 40 });
  });
});

describe("batteries", () => {
  const s = (battery: Sheet["battery"], x: Partial<Sheet> = {}) => sheet({ l: 1, w: 1, h: 1 }, { battery, ...x }), up = { way: "upright", batteryOut: false } as const, back = { way: "back", batteryOut: true } as const;
  it("says nothing about a chair without one", () => expect(batteryPlan(s("none"), up)).toEqual({ steps: [], captain: "", stop: "" }));
  it("stops when nobody knows", () => expect(batteryPlan(s("ask"), up).stop).toContain("what kind"));
  it("leaves a sealed one in, and nobody has to tell the captain", () => { const b = batteryPlan(s("sealed"), up); expect(b.steps.map((x) => x.do).join()).toContain("Leave the battery in the chair"); expect(b.captain).toBe(""); });
  it("keeps a wet one upright, or takes it out to tip the chair", () => {
    expect(batteryPlan(s("spillable"), up).steps.map((x) => x.do).join()).toContain("Keep the chair upright the whole time");
    const b = batteryPlan(s("spillable"), back); expect(b.steps.some((x) => x.bag.includes("leak-tight"))).toBe(true); expect(b.steps.map((x) => x.do).join()).not.toContain("Keep the chair upright"); expect(b.captain).toContain("wet battery");
    expect(fit(sheet({ l: 700, w: 600, h: 1000 }, { battery: "spillable", turn: "back" }), [door(900, 1200)]).plan!.batteryOut).toBe(true);
  });
  it("leaves a fixed lithium one in and tells the captain", () => { const b = batteryPlan(s("lithium-in"), up); expect(b.steps.at(-1)!.do).toContain("start by itself"); expect(b.captain).toContain("lithium"); });
  it.each([[null, 1, "Find the watt-hours"], [300, 1, ""], [301, 1, "300 Wh at most"], [160, 2, ""], [161, 2, "160 Wh each"], [100, 3, "Two batteries at most"]] as const)("one that comes out: %s Wh, %s packs", (wh, packs, stop) => {
    const b = batteryPlan(s("lithium-out", { wh, packs }), up); if (stop) expect(b.stop).toContain(stop); else expect(b.stop).toBe(""); expect(b.steps.at(-1)!.bag).toContain("cabin");
  });
  it("uses the chair's own switch-off words", () => { for (const b of batteries.filter((x) => x !== "none" && x !== "ask")) expect(batteryPlan(s(b, { off: "Red key out" }), up).steps[0].do).toBe("Red key out"); });
});

describe("questions before a person may confirm", () => {
  const f = (s: Sheet) => judge(s, [door(900, 1200, { kg: 300 })]);
  it("asks nothing when all is known", () => { const s = sheet({ l: 900, w: 600, h: 700 }); expect(asks(s, f(s), "Dana", "in")).toEqual([]); });
  it("asks for each thing that is missing", () => {
    const s = sheet({ l: 700, w: 600, h: 890 }, { kg: null, battery: "ask" }); expect(asks(s, f(s), null, "in").map((x) => x.key)).toEqual(["doors", "kg", "battery", "tape"]);
    const t = sheet({ l: 700, w: 600, h: 1000 }, { turn: "back", battery: "lithium-out" }); expect(asks(t, f(t), "Dana", "in").map((x) => x.key)).toEqual(["wh", "turn"]);
  });
});

describe("words and figures", () => {
  it("rounds the chair up and the door down", () => { expect(chairSize(823, "in")).toBe("32.5 in"); expect(doorSize(812, "in")).toBe("31.9 in"); expect(chairSize(823, "cm")).toBe("82.3 cm"); expect(doorSize(840, "cm")).toBe("84 cm"); expect(chairSize(254, "in")).toBe("10 in"); expect(weight(176, "in")).toBe("388 lb"); expect(weight(57.9, "cm")).toBe("57.9 kg"); });
  it("says what stops a chair", () => {
    const f = judge(m3, planeTypes.find((p) => p.key === "a220")!.doors); expect(stopText(f.nearest!, "cm")).toBe("82.3 cm high, and the forward door is 81.2 cm. Too high by 1.1 cm."); expect(headline(m3, f, "cm")).toMatch(/^Does not fit\. At best/);
    expect(headline(m3, judge(m3, planeTypes[0].doors.map((d) => ({ ...d, kg: 300 }))), "cm")).toBe("Fits through the forward door: smallest for transport, upright, on its wheels. 6.7 cm to spare over the top.");
    for (const [x, words] of [[{ kg: 100 }, "Too heavy"], [{ deep: 100 }, "deep there"], [{ room: 100 }, "inside the hold"]] as const) expect(stopText(fit(m3, [door(900, 1200, x)]).nearest!, "in")).toContain(words);
    expect(stopText(fit(m3, [door(900, 500)]).nearest!, "in")).toContain("Too wide");
  });
  it("names all kinds", async () => { const { kindName, batteryName, turnName } = await import("@/engine/say"); for (const k of kinds) expect(kindName[k]).toBeTruthy(); for (const k of batteries) expect(batteryName[k]).toBeTruthy(); for (const k of turns) expect(turnName[k]).toBeTruthy(); });
});

describe("the label", () => {
  const names = chairs.map((c) => c.sheet.name);
  it("reads the code, the weight and the battery, and not the user's weight", () => {
    const l = readLabel("WHILL Model F\nMax user weight 115 kg\nDevice weight: 26.7 kg\nLi-ion 25.3V 10Ah\n(01)00850012345670 (21)A77", names);
    expect(l).toMatchObject({ model: "WHILL Model F", kg: 26.7, battery: "ask", wh: 253, code: goodGtin("00850012345670") ? "00850012345670" : null });
  });
  it("checks the figure at the end of the code", () => { expect(goodGtin("00614141123452")).toBe(true); expect(goodGtin("00614141123453")).toBe(false); expect(readLabel("[01}00614141123452").code).toBe("00614141123452"); expect(readLabel("(01)00614141123453").code).toBeNull(); });
  it("turns pounds into kilograms and knows sealed and wet batteries", () => { expect(readLabel("Weight 388 lbs").kg).toBe(176); expect(readLabel("NON-SPILLABLE GEL 12V 73Ah")).toMatchObject({ battery: "sealed", wh: null }); expect(readLabel("Wet cell").battery).toBe("spillable"); expect(readLabel("Capacity 300 lbs").kg).toBeNull(); });
  it("never takes loose words for a model", () => { const n = ["Sample Glide 12", "Sample Glide 3", "WHILL Model F"]; expect(readLabel("SAMPLE MOBILITY\nModel: Sample Glide 3\nBattery 12 V", n).model).toBe("Sample Glide 3"); expect(readLabel("SAMPLE\nGlide 9\n12 V", n).model).toBeNull(); expect(readLabel("Model F\nWHILL Inc.", n).model).toBe("WHILL Model F"); });
  it("offers nothing from a blurred photo", () => expect(readLabel("~ .. 1 ;'")).toMatchObject({ code: null, kg: null, battery: null, wh: null, model: null }));
});

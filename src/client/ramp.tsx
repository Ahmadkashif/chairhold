"use client";
import { useEffect, useState } from "react";
import { batteryPlan } from "@/engine/battery";
import { chairs } from "@/engine/chairs";
import { planeType } from "@/engine/doors";
import { fit } from "@/engine/fit";
import { both, spare, stopText, wayName } from "@/engine/say";
import type { Sheet } from "@/engine/types";
import { Doorway } from "@/product/pic";

const real = (key: string) => chairs.find((c) => c.key === key)!.sheet;
const manual: Sheet = { name: "Manual chair", kind: "manual", kg: 12, battery: "none", wh: null, packs: 1, code: "", turn: "no", turnBy: "", off: "", hold: "", from: "", link: "", shapes: [{ name: "As ridden", size: { l: 860, w: 620, h: 860 }, steps: [] }, { name: "Wheels off", size: { l: 760, w: 480, h: 420 }, steps: [{ do: "Fold the backrest down and pull both wheels off.", tool: "", bag: "Two wheels" }] }] };
const list: [string, string, Sheet][] = [["m3", "Large power chair", real("m3")], ["ryley", "Small power chair", { ...real("ryley"), battery: "sealed" }], ["whillf", "Folding power chair", { ...real("whillf"), wh: 250 }], ["manual", "Manual chair", manual]];
const planes = [["a319", "Airbus A319"], ["737", "Boeing 737"], ["e175", "Embraer 175"], ["crj900", "CRJ 900"], ["a220", "Airbus A220"]] as const;

/** The plane's side with its cargo door open. Change the plane or the chair and the real sum runs again. */
export function Ramp() {
  const [p, setP] = useState<string>("a319"), [c, setC] = useState("m3"), [touched, setTouched] = useState(false), [was, setWas] = useState("");
  // One swap by itself, the thing this is for. Not for people who asked for less motion, and never after a click.
  useEffect(() => { if (touched || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const t = setTimeout(() => { setP("e175"); setWas("Airbus A319"); setTouched(true); }, 2600); return () => clearTimeout(t); }, [touched]);
  const type = planeType(p)!, [, name, sheet] = list.find((x) => x[0] === c)!, doors = type.doors.map((d) => ({ ...d, kg: null })), f = fit(sheet, doors), plan = f.plan ?? f.nearest!.plan, door = doors.find((d) => d.name === plan.door)!, shape = sheet.shapes[plan.shape], b = batteryPlan(sheet, f.plan);
  const planeName = planes.find((x) => x[0] === p)![1], pick = (next: string) => { setTouched(true); if (next !== p) setWas(planeName); setP(next); };
  const say = !f.plan ? "Do not load" : f.plan.verdict === "tight" ? "Tight. Tape it first" : plan.shape ? `${shape.steps[0].do.replace(/\. Ask the owner how\.$|\.$/, "").replace("Seat to its lowest and backrest down, to the maker's smallest size", "Lower the seat and fold the backrest").replace("Fold the backrest down onto the seat", "Fold the backrest down")} first` : "Roll it in as it is";
  return (
    <div className="ramp">
      <div className="ramp-door"><Doorway sheet={sheet} door={door} plan={plan} fits={!!f.plan} units="in" high={1380} title={`${name} at the ${door.name.toLowerCase()} of the ${planeName}, drawn to scale. ${say}.`} /></div>
      <div className={`ramp-card${f.plan ? "" : " stop"}`} aria-live="polite">
        <p className="ramp-say">{say}</p>
        <p>{f.plan ? `${wayName(plan)}, ${door.name.toLowerCase()}, ${spare(plan, "in")} to spare over the top.` : stopText(f.nearest!, "in")}</p>
        <p>{both(sheet.kg)}, not compared with a door limit here. {sheet.battery === "none" ? "No battery." : sheet.battery === "lithium-out" ? "Battery comes out and flies in the cabin." : `${b.steps.length ? "Sealed battery stays in, switched off." : ""}`}</p>
      </div>
      <div className="ramp-desk">
        <fieldset><legend>{was ? `The plane changed. It was the ${was}` : "Today's plane"}</legend><div className="picks">{planes.map(([k, n]) => <label key={k}><input type="radio" name="plane" checked={p === k} onChange={() => pick(k)} /><span>{n}</span></label>)}</div></fieldset>
        <fieldset><legend>The passenger&apos;s chair</legend><div className="picks">{list.map(([k, n]) => <label key={k}><input type="radio" name="chair" checked={c === k} onChange={() => { setTouched(true); setC(k); }} /><span>{n}</span></label>)}</div></fieldset>
      </div>
    </div>
  );
}

"use client";
import { useId, useState } from "react";
import { chairs } from "@/engine/chairs";
import { type Label, readLabel } from "@/engine/label";
import { batteryName, both, kindName, turnName, type Units } from "@/engine/say";
import { batteries, type Battery, type Kind, kinds, type Shape, type Sheet, type Turn, turns } from "@/engine/types";
import { wordsOn } from "./scan";
import { heavy, read, readKg, show, showKg } from "./units";

export const blank: Sheet = { name: "", kind: "power", kg: null, battery: "ask", wh: null, packs: 1, code: "", turn: "no", turnBy: "", off: "", hold: "", shapes: [{ name: "As ridden", size: { l: 0, w: 0, h: 0 }, steps: [] }], from: "", link: "" };

/** A number box that keeps the exact figure until someone types another. */
export function Num({ label, value, text, parse, set, unit, required, name }: { label: string; value: number | null; text: (v: number | null) => string; parse: (s: string) => number | null; set: (v: number | null) => void; unit?: string; required?: boolean; name?: string }) {
  const id = useId(), [typed, setTyped] = useState<{ s: string; v: number | null } | null>(null), s = typed && typed.v === value ? typed.s : text(value || null);
  return <p data-part="field"><label htmlFor={id}>{label}{unit && `, ${unit}`}</label><input id={id} name={name} inputMode="decimal" autoComplete="off" required={required} value={s} onChange={(e) => { const v = parse(e.target.value); setTyped({ s: e.target.value, v: v ?? (value === 0 ? 0 : null) }); set(v); }} /></p>;
}
export function Text({ label, value, set, hint, area, required, max = 300 }: { label: string; value: string; set: (s: string) => void; hint?: string; area?: boolean; required?: boolean; max?: number }) {
  const id = useId(), p = { id, value, required, maxLength: max, "aria-describedby": hint ? `${id}h` : undefined, onChange: (e: { target: { value: string } }) => set(e.target.value) };
  return <p data-part="field"><label htmlFor={id}>{label}</label>{area ? <textarea rows={3} {...p} /> : <input type="text" autoComplete="off" {...p} />}{hint && <small id={`${id}h`}>{hint}</small>}</p>;
}
export function Pick<T extends string>({ label, value, set, options, hint }: { label: string; value: T; set: (v: T) => void; options: readonly (readonly [T, string])[]; hint?: string }) {
  const id = useId(); return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} value={value} aria-describedby={hint ? `${id}h` : undefined} onChange={(e) => set(e.target.value as T)}>{options.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>{hint && <small id={`${id}h`}>{hint}</small>}</p>;
}

/** What to tell the server: sizes nobody typed are missing, not zero. */
export const problem = (s: Sheet) => (!s.name.trim() ? "Enter the maker and model." : s.shapes.some((x) => !x.size.l || !x.size.w || !x.size.h) ? "Enter length, width and height for every shape." : "");

export function SheetFields({ value: s, set, units: u, own = false }: { value: Sheet; set: (s: Sheet) => void; units: Units; own?: boolean }) {
  const put = (x: Partial<Sheet>) => set({ ...s, ...x }), shape = (i: number, x: Partial<Shape>) => put({ shapes: s.shapes.map((y, k) => (k === i ? { ...y, ...x } : y)) });
  const mine = own ? "your" : "the";
  return (
    <div className="sheet-fields">
      <fieldset><legend>The chair</legend><div className="cols">
        <Text label="Maker and model" value={s.name} set={(name) => put({ name })} required max={120} />
        <Pick<Kind> label="Kind" value={s.kind} set={(kind) => put({ kind, ...(kind.startsWith("manual") && s.battery === "ask" ? { battery: "none" as const } : {}) })} options={kinds.map((k) => [k, kindName[k]])} />
        <Num label="Weight with batteries" unit={heavy(u)} value={s.kg} text={(v) => showKg(v, u)} parse={(x) => readKg(x, u)} set={(kg) => put({ kg })} />
        <Text label="Number under the barcode" value={s.code} set={(code) => put({ code })} max={60} />
      </div></fieldset>
      <fieldset><legend>The battery</legend><div className="cols">
        <Pick<Battery> label="Kind of battery" value={s.battery} set={(battery) => put({ battery })} options={batteries.map((b) => [b, batteryName[b]])} />
        {s.battery === "lithium-out" && <><Num label="Watt-hours on one battery" unit="Wh" value={s.wh} text={(v) => (v === null ? "" : String(v))} parse={(x) => (/^\d+$/.test(x.trim()) ? Number(x) : null)} set={(wh) => put({ wh })} /><Pick label="How many come out" value={String(s.packs)} set={(v) => put({ packs: Number(v) })} options={[["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"]]} /></>}
        {s.battery !== "none" && <Text label="How to switch it off" value={s.off} set={(off) => put({ off })} hint="Which button, lever or key, and where." />}
      </div></fieldset>
      {s.shapes.map((x, i) => (
        <fieldset key={i}><legend>{i ? `Smaller shape ${i}` : "Size as ridden"}</legend>
          {i > 0 && <Text label="What to call it" value={x.name} set={(name) => shape(i, { name })} required max={60} hint="Folded, backrest down, wheels off" />}
          <div className="cols three">{(["l", "w", "h"] as const).map((k) => <Num key={k} label={{ l: "Length", w: "Width", h: "Height" }[k]} unit={u} required value={x.size[k]} text={(v) => show(v, u)} parse={(t) => read(t, u)} set={(v) => shape(i, { size: { ...x.size, [k]: v ?? 0 } })} />)}</div>
          {i > 0 && <>{x.steps.map((st, k) => { const step = (y: object) => shape(i, { steps: x.steps.map((z, m) => (m === k ? { ...z, ...y } : z)) }); return (
            <div className="step-edit" key={k} role="group" aria-label={`Step ${k + 1}`}><Text label={`Step ${k + 1}`} value={st.do} set={(d) => step({ do: d })} required /><div className="cols"><Text label="Tool, if any" value={st.tool} set={(tool) => step({ tool })} max={80} /><Text label="Loose part to bag, if any" value={st.bag} set={(bag) => step({ bag })} max={160} /></div><button type="button" className="quiet" onClick={() => shape(i, { steps: x.steps.filter((_, m) => m !== k) })}>Take out step {k + 1}</button></div>); })}
            <p className="acts"><button type="button" className="quiet" disabled={x.steps.length > 11} onClick={() => shape(i, { steps: [...x.steps, { do: "", tool: "", bag: "" }] })}>Add a step</button><button type="button" className="quiet" onClick={() => put({ shapes: s.shapes.filter((_, k) => k !== i) })}>Take out this shape</button></p></>}
        </fieldset>
      ))}
      {s.shapes.length < 4 && <p><button type="button" className="quiet" onClick={() => put({ shapes: [...s.shapes, { name: "Folded", size: { l: 0, w: 0, h: 0 }, steps: [{ do: "", tool: "", bag: "" }] }] })}>It can be made smaller</button></p>}
      <fieldset><legend>Handling</legend><div className="cols">
        <Pick<Turn> label={own ? "May we tip your chair?" : "May it be tipped?"} value={s.turn} set={(turn) => put({ turn })} options={turns.map((t) => [t, turnName[t]])} hint={`Only ${mine === "your" ? "you or the maker" : "the owner or the maker"} can say yes.`} />
        {s.turn !== "no" && !own && <Text label="Who said so" value={s.turnBy} set={(turnBy) => put({ turnBy })} hint="Owner, by phone. Or the manual and page." max={120} />}
        <Text label="Where to hold it, and where never to" value={s.hold} set={(hold) => put({ hold })} area max={400} />
      </div></fieldset>
      {!own && <fieldset><legend>Where the figures come from</legend><div className="cols"><Text label="Source" value={s.from} set={(from) => put({ from })} hint="The manual, the label, or who measured it" max={200} /><Text label="Link to the maker's sheet" value={s.link} set={(link) => put({ link })} max={500} /></div></fieldset>}
    </div>
  );
}

/** Start from a chair we or the station already know. */
export function Models({ own, set }: { own: { id: string; sheet: Sheet; checked: boolean }[]; set: (s: Sheet, id: string | null) => void }) {
  const id = useId(), [v, setV] = useState("");
  return <p data-part="field"><label htmlFor={id}>Start from a chair we know</label><select id={id} value={v} onChange={(e) => { const x = e.target.value; setV(x); if (!x) return set(blank, null); const [k, key] = x.split(":"); if (k === "own") { const o = own.find((y) => y.id === key)!; set(o.sheet, o.id); } else set(chairs.find((c) => c.key === key)!.sheet, null); }}>
    <option value="">Not in the list, I will type it</option>
    {own.length > 0 && <optgroup label="This station's sheets">{own.map((o) => <option key={o.id} value={`own:${o.id}`}>{o.sheet.name}{o.checked ? "" : " (not checked)"}</option>)}</optgroup>}
    <optgroup label="From the makers' own papers">{chairs.map((c) => <option key={c.key} value={`all:${c.key}`}>{c.sheet.name}</option>)}</optgroup>
  </select></p>;
}

/** A photo of the maker's label fills in what it can. The person keeps or drops each value. */
export function LabelPhoto({ own, use, keep, first, demo }: { first?: boolean; demo?: boolean; own: { id: string; sheet: Sheet }[]; use: (l: Label, model: { sheet: Sheet; id: string | null } | null) => void; keep?: (f: File) => void }) {
  const id = useId(), [say, setSay] = useState(""), [bad, setBad] = useState(""), [got, setGot] = useState<Label | null>(null), [pic, setPic] = useState("");
  const all = [...own.map((o) => ({ sheet: o.sheet, id: o.id as string | null })), ...chairs.map((c) => ({ sheet: c.sheet, id: null }))];
  async function go(f: File) {
    setBad(""); setGot(null); setPic((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(f); }); keep?.(f);
    try { setGot(readLabel(await wordsOn(f, setSay), all.map((x) => x.sheet.name))); } catch (e) { setBad((e as Error).message); } setSay("");
  }
  const found: [string, string][] = got ? ([["Model", got.model], ["Weight", got.kg === null ? null : both(got.kg)], ["Battery", got.battery === null ? null : got.battery === "ask" ? "Lithium. Ask if it comes out" : batteryName[got.battery]], ["Watt-hours", got.wh === null ? null : `${got.wh} Wh`], ["Number", got.code]] as [string, string | null][]).filter((x): x is [string, string] => x[1] !== null) : [];
  return (
    <div className="label-photo">
      <p data-part="field"><label htmlFor={id}>{first ? "Take a photo of the label" : "Or take a photo of the label"}</label><input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) void go(f); }} /><small>It is read here in your browser.</small></p>
      {demo && <p><button type="button" className="quiet" onClick={async () => go(new File([await (await fetch("/sample-label.jpg")).blob()], "sample-label.jpg", { type: "image/jpeg" }))}>Use our made-up label</button></p>}
      <p role="status">{say}</p><p role="alert">{bad}</p>
      {pic && <div className="label-got">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pic} alt="Your photo of the label" />
        {got && (found.length ? <div><p><strong>Compare with the photo:</strong></p><dl className="facts">{found.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><button type="button" onClick={() => { use(got, all.find((x) => x.sheet.name === got.model) ?? null); setGot(null); }}>These are right, use them</button> <button type="button" className="quiet" onClick={() => setGot(null)}>No, I will type them</button></div> : <p>We could not read anything useful. Try closer and straighter, with more light, or type it.</p>)}
      </div>}
    </div>
  );
}
/** Puts what the label said on top of what we had. */
export const withLabel = (s: Sheet, l: Label, model: Sheet | null): Sheet => { const b = model ?? s; return { ...b, kg: l.kg ?? b.kg, code: l.code ?? b.code, wh: l.wh ?? b.wh, battery: l.battery && l.battery !== "ask" ? l.battery : b.battery }; };

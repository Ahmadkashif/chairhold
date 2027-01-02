"use client";
import { useState } from "react";
import type { Units } from "@/engine/say";
import { doorOdds } from "@/engine/odd";
import type { Door } from "@/engine/types";
import { Field, Form } from "./form";
import { DoorQuestion, oddStop } from "./odd";
import { send } from "./send";
import { Num, Text } from "./sheet-fields";
import { heavy, read, readKg, show, showKg } from "./units";

const again = () => window.location.reload();
type P = { id: string; name: string };
const Planes = ({ planes, value }: { planes: P[]; value?: string }) => <p data-part="field"><label htmlFor="plane_id">Plane</label><select id="plane_id" name="plane_id" required defaultValue={value}>{planes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></p>;

export function FlightForm({ planes, day }: { planes: P[]; day: string }) {
  return <Form button="Add flight" action={async (v) => { await send("/api/flights", v); again(); }}><div className="cols three">
    <Field label="Flight" name="number" placeholder="ZZ 412" maxLength={8} /><Field label="Day" name="day" type="date" defaultValue={day} /><Field label="Departs" name="departs" type="time" /><Field label="From" name="origin" placeholder="PIT" maxLength={3} /><Field label="To" name="dest" placeholder="ORD" maxLength={3} /><Planes planes={planes} /><Field label="Tail number, if known" name="tail" required={false} maxLength={12} />
  </div></Form>;
}
type Got = { added: number; swapped: number; moved: number; same: number; chairs: number; problems: string[] };
export function ListForm({ example }: { example: string }) {
  const [text, setText] = useState(""), [got, setGot] = useState<Got | null>(null);
  return <><Form button="Read the list" action={async () => { setGot(await send<Got>("/api/flights/read", { text })); }}>
    <p data-part="field"><label htmlFor="rows">Paste the list</label><textarea id="rows" rows={7} required value={text} onChange={(e) => setText(e.target.value)} placeholder={example} /><small>First row: flight, date, from, to, departs, aircraft, tail. Paste it again after a change and we find the swaps.</small></p>
    <p data-part="field"><label htmlFor="file">Or open a CSV file</label><input id="file" type="file" accept=".csv,.txt,text/csv" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} /></p>
  </Form>{got && <div className="note" role="status"><p><strong>{got.added} new, {got.swapped} with another plane, {got.moved} at another time, {got.same} unchanged.</strong> {got.chairs > 0 && `${got.chairs} ${got.chairs === 1 ? "chair needs" : "chairs need"} a new plan.`}</p>{got.problems.length > 0 && <ul>{got.problems.map((p) => <li key={p}>{p}</li>)}</ul>}<p><a href="/app">Go to today</a></p></div>}</>;
}
export function SwapForm({ id, planes, now, tail }: { id: string; planes: P[]; now: string; tail: string }) {
  return <Form button="Change the plane" action={async (v) => { await send(`/api/flights/${id}`, { do: "plane", plane_id: v.plane_id, tail: v.tail }, "PATCH"); again(); }}><div className="cols"><Planes planes={planes} value={now} /><Field label="Tail number, if known" name="tail" defaultValue={tail} required={false} maxLength={12} /></div></Form>;
}
export function TimeForm({ id, day, departs }: { id: string; day: string; departs: string }) {
  return <Form button="Save the time" action={async (v) => { await send(`/api/flights/${id}`, { do: "time", ...v }, "PATCH"); again(); }}><div className="cols"><Field label="Day" name="day" type="date" defaultValue={day} /><Field label="Departs" name="departs" type="time" defaultValue={departs} /></div></Form>;
}
export function TypeForm({ types }: { types: [string, string][] }) {
  return <Form button="Add this plane" action={async (v) => { await send("/api/planes", { type_key: v.type_key }); again(); }}><p data-part="field"><label htmlFor="type_key">Type</label><select id="type_key" name="type_key">{types.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></p></Form>;
}
const nodoor: Door = { name: "Cargo door", w: 0, h: 0, kg: null, deep: null, room: null };
export function PlaneForm({ plane, units: u }: { plane?: { id: string; name: string; tails: string; note: string; doors: Door[] }; units: Units }) {
  const [name, setName] = useState(plane?.name ?? ""), [tails, setTails] = useState(plane?.tails ?? ""), [doors, setDoors] = useState<Door[]>(plane?.doors ?? [nodoor]), [tried, setTried] = useState(false);
  const door = (i: number, x: Partial<Door>) => setDoors(doors.map((d, k) => (k === i ? { ...d, ...x } : d))), len = (label: string, d: Door, i: number, k: "w" | "h" | "deep" | "room", required = false) => <Num label={label} unit={u} required={required} value={d[k]} text={(v) => show(v, u)} parse={(s) => read(s, u)} set={(v) => door(i, { [k]: required ? v ?? 0 : v })} />;
  return <Form button={plane ? "Save the plane" : "Add plane"} action={async () => { const body = { name, tails, note: plane?.note ?? "", doors }; if (doors.some((d) => !d.w || !d.h)) throw new Error("Enter the width and height of every door."); setTried(true); oddStop(doors.flatMap(doorOdds)); if (plane) await send(`/api/planes/${plane.id}`, { do: "change", plane: body }, "PATCH"); else await send("/api/planes", body); again(); }}>
    <div className="cols"><Text label="Name" value={name} set={setName} required max={80} /><Text label="Tail numbers" value={tails} set={setTails} hint="With spaces between them. The flight list finds the plane by its tail first." max={2000} /></div>
    {doors.map((d, i) => <fieldset key={i}><legend>{d.name || `Door ${i + 1}`}</legend><div className="cols three"><Text label="Door name" value={d.name} set={(n) => door(i, { name: n })} required max={40} />{len("Clear width", d, i, "w", true)}{len("Clear height", d, i, "h", true)}<Num label="Most one piece may weigh" unit={heavy(u)} value={d.kg} text={(v) => showKg(v, u)} parse={(s) => readKg(s, u)} set={(kg) => door(i, { kg })} />{len("Depth inside, if short", d, i, "deep")}{len("Height inside, if lower", d, i, "room")}</div>{doors.length > 1 && <button type="button" className="quiet" onClick={() => setDoors(doors.filter((_, k) => k !== i))}>Take out this door</button>}</fieldset>)}
    {doors.length < 6 && <p><button type="button" className="quiet" onClick={() => setDoors([...doors, { ...nodoor, name: `Door ${doors.length + 1}` }])}>Add a door</button></p>}
    {tried && <DoorQuestion doors={doors} set={setDoors} units={u} />}
  </Form>;
}
/** No limit is stored for this door, so the person who confirms says that they looked it up. */
export function ConfirmForm({ path, button, tick }: { path: string; button: string; tick: string }) {
  return <Form button={button} action={async () => { await send(path, { do: "confirm", weight: true }, "PATCH"); again(); }}><p className="check"><label><input type="checkbox" required /> {tick}</label></p></Form>;
}
export function WhyForm({ path, body, button, label, name }: { path: string; body: object; button: string; label: string; name: string }) {
  return <Form button={button} action={async (v) => { await send(path, { ...body, [name]: v[name] }, "PATCH"); again(); }}><p data-part="field"><label htmlFor={`f-${name}`}>{label}</label><textarea id={`f-${name}`} name={name} required rows={2} maxLength={name === "why" ? 500 : 1000} /></p></Form>;
}
export function HarmForm({ path, by }: { path: string; by?: boolean }) {
  return <Form button="Write it down" action={async (v) => { await send(path, { do: "harm", ...v }, by ? "POST" : "PATCH"); again(); }}><p data-part="field"><label htmlFor="kind">What happened?</label><select id="kind" name="kind"><option value="damaged">It is damaged or a part is missing</option><option value="late">It came late</option><option value="lost">It has not been found</option></select></p><p data-part="field"><label htmlFor="what">Say what you see</label><textarea id="what" name="what" required rows={3} maxLength={1000} /></p>{by && <NameField />}</Form>;
}
export const NameField = () => <Field label="Your name" name="by" autoComplete="name" maxLength={60} defaultValue={typeof window === "undefined" ? "" : localStorage.getItem("chairhold-name") ?? ""} />;
export function AboutForm({ id, booking, note }: { id: string; booking: string; note: string }) {
  return <Form button="Save" action={async (v) => { await send(`/api/chairs/${id}`, { do: "about", ...v }, "PATCH"); again(); }}><Field label="Booking code or initials" name="booking" defaultValue={booking} required={false} maxLength={40} /><p data-part="field"><label htmlFor="note">The owner&apos;s own directions</label><textarea id="note" name="note" rows={4} maxLength={1000} defaultValue={note} /></p></Form>;
}
export function PhotoForm({ path, by }: { path: string; by?: boolean }) {
  return <Form button="Save photo" action={async (_, f) => { await send(path, new FormData(f)); again(); }}><div className="cols"><Field label="Photo" name="file" type="file" accept="image/jpeg,image/png,image/webp" /><p data-part="field"><label htmlFor="when">Taken</label><select id="when" name="when"><option value="before">Before loading</option><option value="loaded">In the hold</option><option value="after">After the flight</option></select></p>{by && <NameField />}</div></Form>;
}
export function AskLink({ id, open }: { id: string; open: boolean }) {
  const [url, setUrl] = useState(""), [say, setSay] = useState("");
  return <div data-part="share">{url ? <><p><code>{url}</code></p><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setSay("Copied."); } catch { setSay("Select the link and copy it."); } }}>Copy link</button></> : <button type="button" className="quiet" onClick={async () => { try { setUrl((await send<{ url: string }>("/api/ask", { chair_id: id })).url); } catch (e) { setSay((e as Error).message); } }}>{open ? "Ask again and clear the answer" : "Make a link for the passenger"}</button>}<p role="status">{say}</p></div>;
}
export function StationForm({ s }: { s: { units: Units; spare: number; airline: string; cro: string; claim: string; mail: number } }) {
  return <Form button="Save settings" action={async (v) => { const units = v.units as Units; await send("/api/station", { units, spare: v.spare === (show(s.spare, s.units) || "0") ? s.spare : read(v.spare, s.units) ?? 0, airline: v.airline, cro: v.cro, claim: v.claim, mail: v.mail === "on" }, "PATCH"); window.location.assign("/app/settings?saved=1"); }}>
    <div className="cols"><p data-part="field"><label htmlFor="units">Show sizes in</label><select id="units" name="units" defaultValue={s.units}><option value="in">Inches and pounds</option><option value="cm">Centimetres and kilograms</option></select></p><Field label={`Space to keep over the top and each side, ${s.units}`} name="spare" inputMode="decimal" defaultValue={show(s.spare, s.units) || "0"} hint="With less than this we call it tight and ask for a tape measure." /></div>
    <Field label="Airline or station name on the notices" name="airline" defaultValue={s.airline} required={false} maxLength={100} />
    <p data-part="field"><label htmlFor="cro">How a passenger reaches your Complaints Resolution Official</label><textarea id="cro" name="cro" rows={2} maxLength={400} defaultValue={s.cro} /></p><p data-part="field"><label htmlFor="claim">How a passenger files a claim</label><textarea id="claim" name="claim" rows={2} maxLength={400} defaultValue={s.claim} /></p>
    <p className="check"><label><input type="checkbox" name="mail" defaultChecked={!!s.mail} /> Email everyone here when a plan is taken back</label></p>
  </Form>;
}
export function KeyBox({ on, at, address }: { on: boolean; at: string | null; address: string }) {
  const [key, setKey] = useState(""), [say, setSay] = useState("");
  const go = async (x: boolean) => { setSay(""); try { const r = await send<{ key: string | null }>("/api/feed/key", { on: x }); if (r.key) setKey(r.key); else again(); } catch (e) { setSay((e as Error).message); } };
  return <div>{key ? <p className="note">Copy this key now. We don&apos;t show it again.<br /><code>{key}</code></p> : <p>{on ? `A key is in use. ${at ? `Last flights ${at}.` : "Nothing has been sent yet."}` : "Your flight system can send the day's flights here. A changed plane is then found without anyone typing."}</p>}
    <p className="acts"><button type="button" className="quiet" onClick={() => go(true)}>{on || key ? "Replace the key" : "Make a key"}</button>{(on || key) && <button type="button" className="quiet" onClick={() => go(false)}>Switch the feed off</button>}</p><p role="alert">{say}</p>
    <details><summary>What to send</summary><pre tabIndex={0}>{`POST ${address}/api/feed\nAuthorization: Bearer ch_...\nContent-Type: application/json\n\n{"flights":[{"number":"ZZ 412","day":"2027-02-03",\n  "from":"PIT","to":"ORD","departs":"14:35",\n  "aircraft":"E75L","tail":"N175ZZ"}]}`}</pre></details></div>;
}

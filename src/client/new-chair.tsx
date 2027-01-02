"use client";
import { useState } from "react";
import type { Units } from "@/engine/say";
import { sheetOdds } from "@/engine/odd";
import type { Sheet } from "@/engine/types";
import { Form } from "./form";
import { oddStop, SheetQuestion } from "./odd";
import { send } from "./send";
import { blank, LabelPhoto, Models, problem, SheetFields, Text, withLabel } from "./sheet-fields";

type Own = { id: string; sheet: Sheet; checked: boolean };
export function NewChair({ flights, own, units, tag: first, flight: chosen, demo }: { flights: { id: string; name: string }[]; own: Own[]; units: Units; tag: string; flight: string; demo: boolean }) {
  const [sheet, setSheet] = useState<Sheet>(blank), [from, setFrom] = useState<string | null>(null), [flight, setFlight] = useState(chosen || flights[0]?.id || ""), [tag, setTag] = useState(first), [booking, setBooking] = useState(""), [note, setNote] = useState(""), [photo, setPhoto] = useState<File | null>(null), [round, setRound] = useState(0), [tried, setTried] = useState(false);
  const start = (s: Sheet, id: string | null) => { setSheet(s); setFrom(id); setRound((n) => n + 1); };
  return (
    <Form button="Add chair" action={async () => {
      const bad = problem(sheet); if (bad) throw new Error(bad); setTried(true); oddStop(sheetOdds(sheet));
      let id: string | null = null; if (photo) { const f = new FormData(); f.set("file", photo); id = (await send<{ file: { id: string } }>("/api/files", f)).file.id; }
      const { chair } = await send<{ chair: { id: string } }>("/api/chairs", { flight_id: flight, tag, booking, note, sheet, sheet_id: from, photo: id }); window.location.assign(`/app/chairs/${chair.id}`);
    }}>
      <fieldset><legend>The trip</legend><div className="cols three">
        <p data-part="field"><label htmlFor="flight">Flight</label><select id="flight" required value={flight} onChange={(e) => setFlight(e.target.value)}>{flights.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></p>
        <Text label="Tag number" value={tag} set={setTag} required max={20} /><Text label="Booking code or initials" value={booking} set={setBooking} max={40} hint="No full name needed." />
      </div></fieldset>
      <fieldset className="start"><legend>Which chair is it?</legend><div className="cols"><Models own={own} set={start} /><LabelPhoto demo={demo} own={own} keep={setPhoto} use={(l, m) => start(withLabel(sheet, l, m?.sheet ?? null), m ? m.id : from)} /></div></fieldset>
      <SheetFields key={round} value={sheet} set={setSheet} units={units} />
      <Text label="The owner's own directions" value={note} set={setNote} area max={1000} hint="Write them as the owner says them. They go on the loader's card." />
      {tried && <SheetQuestion sheet={sheet} set={setSheet} units={units} />}
    </Form>
  );
}
export function EditSheet({ sheet: first, units, path, make, button = "Save", then = "" }: { sheet: Sheet | null; units: Units; path: string; make: "chair" | "sheet" | "new"; button?: string; then?: string }) {
  const [sheet, setSheet] = useState(first ?? blank), [round, setRound] = useState(0), [tried, setTried] = useState(false);
  return <Form button={button} action={async () => { const bad = problem(sheet); if (bad) throw new Error(bad); setTried(true); oddStop(sheetOdds(sheet)); if (make === "new") await send(path, sheet); else await send(path, { do: make === "chair" ? "sheet" : "change", sheet }, "PATCH"); if (then) window.location.assign(then); else window.location.reload(); }}>
    {!first && <Models own={[]} set={(s) => { setSheet(s); setRound((n) => n + 1); }} />}<SheetFields key={round} value={sheet} set={setSheet} units={units} />{tried && <SheetQuestion sheet={sheet} set={setSheet} units={units} />}</Form>;
}

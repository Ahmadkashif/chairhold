"use client";
import { useState } from "react";
import type { Units } from "@/engine/say";
import { sheetOdds } from "@/engine/odd";
import type { Sheet } from "@/engine/types";
import { Form } from "./form";
import { oddStop, SheetQuestion } from "./odd";
import { send } from "./send";
import { LabelPhoto, problem, SheetFields, Text, withLabel } from "./sheet-fields";

export function AnswerForm({ path, sheet: first, words: was, units: u0 }: { path: string; sheet: Sheet; words: string; units: Units }) {
  const [sheet, setSheet] = useState(first), [words, setWords] = useState(was), [units, setUnits] = useState(u0), [round, setRound] = useState(0), [tried, setTried] = useState(false);
  return <Form button="Send to the airline" action={async () => { const bad = problem(sheet); if (bad) throw new Error(bad); setTried(true); oddStop(sheetOdds(sheet)); await send(path, { sheet, words }); scrollTo(0, 0); window.location.reload(); }}>
    <fieldset className="picks-line"><legend>I measure in</legend><div className="picks">{([["in", "Inches, pounds"], ["cm", "Centimetres, kilograms"]] as const).map(([k, n]) => <label key={k}><input type="radio" name="u" checked={units === k} onChange={() => { setUnits(k); setRound((x) => x + 1); }} /><span>{n}</span></label>)}</div></fieldset>
    <LabelPhoto first own={[]} use={(l, m) => { setSheet(withLabel(sheet, l, m?.sheet ?? null)); setRound((x) => x + 1); }} />
    <SheetFields key={round} value={sheet} set={setSheet} units={units} own />
    <Text label="Your directions for the people who load it" value={words} set={setWords} area max={2000} hint="They have to follow them as far as safety allows." />
    {tried && <SheetQuestion sheet={sheet} set={setSheet} units={units} />}
  </Form>;
}

"use client";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import type { CardStep } from "@/product/book";
import { Field, Form } from "./form";
import { send } from "./send";

/** Asks the server again every half minute, so a card left open notices a new plane. */
export function Fresh() { const r = useRouter(); useEffect(() => { const t = setInterval(() => { if (!document.hidden) r.refresh(); }, 30_000), see = () => { if (!document.hidden) r.refresh(); }; document.addEventListener("visibilitychange", see); return () => { clearInterval(t); document.removeEventListener("visibilitychange", see); }; }, [r]); return null; }

/** The steps with a box for each, a name and one large button. */
export function Work({ path, id, groups, move, button, children }: { path: string; id: string; groups: [string, CardStep[]][]; move: "loaded" | "unloaded" | "back"; button: string; children?: ReactNode }) {
  const [on, setOn] = useState<string[]>([]), [name, setName] = useState(""), r = useRouter(), all = groups.flatMap((g) => g[1]), left = all.filter((s) => !on.includes(s.key)).length;
  useEffect(() => { try { setOn(JSON.parse(localStorage.getItem(`ticks-${id}`) ?? "[]")); setName(localStorage.getItem("chairhold-name") ?? ""); } catch { /* a private window has no store */ } }, [id]);
  const tick = (k: string) => { const next = on.includes(k) ? on.filter((x) => x !== k) : [...on, k]; setOn(next); try { localStorage.setItem(`ticks-${id}`, JSON.stringify(next)); } catch { /* fine */ } };
  return (
    <>
      {groups.filter((g) => g[1].length).map(([title, steps]) => <section key={title} className="steps"><h2>{title}</h2><ul>{steps.map((s) => <li key={s.key}><label><input type="checkbox" checked={on.includes(s.key)} onChange={() => tick(s.key)} /><span>{s.do}{s.tool && <b>Tool: {s.tool}</b>}{s.bag && <b>{/^Put back/.test(s.bag) ? s.bag : `Bag and tag: ${s.bag}`}</b>}</span></label></li>)}</ul></section>)}
      {children}
      <Form className="big" button={button} action={async (v) => { if (left) throw new Error(`${left} ${left === 1 ? "step is" : "steps are"} not ticked yet.`); try { localStorage.setItem("chairhold-name", v.by); localStorage.removeItem(`ticks-${id}`); } catch { /* fine */ } await send(path, { do: move, by: v.by, ...(move === "loaded" ? { ticks: on } : {}) }); scrollTo(0, 0); r.refresh(); }}>
        <Field label="Your name" name="by" autoComplete="name" maxLength={60} defaultValue={name} key={name} />
      </Form>
    </>
  );
}
export function LeftForm({ path }: { path: string }) {
  const r = useRouter(); return <Form button="It is not going" action={async (v) => { await send(path, { do: "left", why: v.why, by: v.by }); scrollTo(0, 0); r.refresh(); }}><Field label="Why?" name="why" maxLength={500} /><Field label="Your name" name="by" autoComplete="name" maxLength={60} /></Form>;
}

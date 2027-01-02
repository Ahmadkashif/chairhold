import { headers } from "next/headers";
import { AnswerForm } from "@/client/answer";
import { Fresh, LeftForm, Work } from "@/client/card";
import { HarmForm, PhotoForm } from "@/client/desk";
import { quiet } from "@/client/quiet";
import { batteryName, both, chairSize, headline, wayName } from "@/engine/say";
import type { Sheet } from "@/engine/types";
import { type AskRow, card, type ChairRow, closed, openChair, stationOf } from "@/product/book";
import { clock, flightLine } from "@/product/lines";
import { Chair } from "@/product/pic";
import { addressOf } from "@/server/api";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";
import { openShare, type Visit } from "@/server/share";

export const metadata = quiet("For this flight");
const photoNames = { before: "Before loading", loaded: "In the hold", after: "After the flight", label: "Label" };

export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params; let v: Visit<ChairRow> | null = null;
  try { v = openShare<ChairRow>(token, "chair", addressOf(await headers())); } catch { /* it may be a passenger's link */ }
  if (!v) return <Ask token={token} />;
  const data = scoped(v.workspaceId), c = openChair(data, v.row), photos = c.photos.filter((p) => data.find("file", p.id)), { sheet, marks, station: { units: u } } = c, path = `/api/shared/${token}`, st = v.row.state, plan = c.confirm?.plan, k = plan ? card(sheet, plan) : null, wait = st === "planned" || (!!c.flight.off && st === "ready");
  const top = c.flight.off && (st === "ready" || st === "planned") ? ["stop", "Do not load", "This flight is cancelled."] : wait ? ["stop", c.was?.loaded ? "Take it off the other plane" : "Wait. Do not load", c.was?.why === "swap" ? `The plane changed to ${c.plane.name}. The new plan is not confirmed yet.` : "Nobody has confirmed a plan yet."] : st === "ready" ? ["go", "Ready to load", c.confirm!.plane] : st === "loaded" ? ["go", "On board", `Since ${clock({ id: v.workspaceId }, marks.loaded!.at)}, ${marks.loaded!.by}`] : marks.harm ? ["stop", { damaged: "Damaged", late: "Late", lost: "Not found" }[marks.harm.kind], `Written down by ${marks.harm.by}. The passenger desk knows.`] : st === "unloaded" ? ["go", "Off the plane", "Take it to the passenger now."] : st === "left" ? ["stop", "Not going", marks.left!.why] : ["done", "Back with the passenger", "Nothing left to do."];
  return (
    <main className="card" id="main"><Fresh />
      <header className={`card-top ${top[0]}`} aria-live="polite"><h1>{top[1]}</h1><p>{top[2]}</p></header>
      <p className="card-flight">{flightLine(c)}. Tag <strong>{v.row.tag}</strong></p>
      <div className="card-main"><div><p className="card-kg">{sheet.kg === null ? "Weight not known" : both(sheet.kg).split(" (")[0]}</p><p>{sheet.kg !== null && `${both(sheet.kg).split("(")[1].replace(")", "")}${sheet.battery === "none" ? "" : " with batteries"}. `}{sheet.name}</p></div>
        {plan && !wait && <svg viewBox={`-50 -50 ${plan.across + 100} ${plan.high + 60}`} role="img" aria-label={`${wayName(plan)}. ${sheet.shapes[plan.shape].name}.`}><Chair sheet={sheet} plan={plan} /></svg>}</div>
      <dl className="card-facts"><div><dt>Battery</dt><dd>{batteryName[sheet.battery]}</dd></div>{plan && !wait && <><div><dt>Way</dt><dd>{wayName(plan)}</dd></div><div><dt>Door</dt><dd>{plan.door}, {chairSize(plan.high, u)} high</dd></div></>}</dl>
      {plan?.unweighed && !wait && (st === "ready" || st === "loaded") && <p className="card-note"><strong>Weight:</strong> no limit is stored for this door. {c.confirm!.by} looked it up.</p>}
      {k?.captain && !wait && (st === "ready" || st === "loaded") && <p className="card-note"><strong>Captain:</strong> {k.captain}</p>}
      {st === "loaded" && marks.harm && <p className="card-plan"><strong>{{ damaged: "Damaged", late: "Late", lost: "Not found" }[marks.harm.kind]}.</strong> {marks.harm.what} Written down by {marks.harm.by}. The passenger desk knows.</p>}
      {v.row.note && <section className="card-owner"><h2>The owner says</h2><p>{v.row.note}</p></section>}
      {wait && <p className="card-plan">{headline(sheet, c.fit, u)}</p>}
      {st === "ready" && !wait && k && <Work path={path} id={`${v.row.id}-${c.confirm!.at}`} move="loaded" button="It is on board" groups={[["Battery", k.before], ["Fold and take off", k.apart], ["Load", k.load]]} />}
      {st === "loaded" && k && <Work path={path} id={`${v.row.id}-off`} move="unloaded" button="It is off the plane" groups={[["At the other end, first", k.back.slice(0, 1)]]} />}
      {st === "unloaded" && !marks.harm && k && <Work path={path} id={`${v.row.id}-back`} move="back" button="Back with the passenger" groups={[["Put it back together", k.back.slice(1)]]} />}
      {(st === "ready" || st === "planned" || st === "loaded") && <details><summary>{st === "loaded" ? "It had to come off before departure" : "It can't go"}</summary><LeftForm path={path} /></details>}
      {(st === "loaded" || st === "unloaded" || st === "back") && !(marks.harm && closed(c)) && <details><summary>Something is wrong with it</summary><HarmForm path={path} by /></details>}
      <details><summary>Photos ({photos.length})</summary><PhotoForm path={`${path}/photo`} by />{photos.length > 0 && <ul className="photos">{photos.map((p) => <li key={p.id}><a href={`${path}/photo?id=${p.id}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${path}/photo?id=${p.id}`} alt={`${photoNames[p.when]}, by ${p.by}`} loading="lazy" /></a><span>{photoNames[p.when]}, {p.by}</span></li>)}</ul>}</details>
      <p className="card-foot">From {c.station.airline || v.workspaceName}. Your airline&apos;s own loading and dangerous goods procedures come first.</p>
    </main>
  );
}
async function Ask({ token }: { token: string }) {
  const v = await pageShare<AskRow>("ask", token), data = scoped(v.workspaceId), c = openChair(data, data.get<ChairRow>("chair", v.row.chair_id)), a = v.row.answer ? (JSON.parse(v.row.answer) as { sheet: Sheet; words: string }) : null;
  return (
    <main className="wrap ask-page" id="main"><h1>Tell us about your chair</h1><p>{c.station.airline || v.workspaceName} asks this for {flightLine(c)}. What you write goes to the people who carry and load it.</p>
      {v.row.used_at ? <p className="note" role="status">Thank you. The airline is using your answers. Call them if something changes.</p> : <>{a && <p className="note" role="status">Thank you. Your answers are with the airline. You can still change them here.</p>}<AnswerForm path={`/api/shared/${token}/answer`} sheet={a?.sheet ?? c.sheet} words={a?.words ?? c.row.note} units={stationOf(data).units} /></>}
    </main>
  );
}

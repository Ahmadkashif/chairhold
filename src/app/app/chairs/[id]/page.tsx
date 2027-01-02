import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do, ShareLink } from "@/client/account-forms";
import { AboutForm, AskLink, ConfirmForm, HarmForm, PhotoForm, WhyForm } from "@/client/desk";
import { EditSheet } from "@/client/new-chair";
import { rules } from "@/engine/battery";
import { batteryName, both, chairSize, doorSize, headline, kindName, notWeighed, stopText, turnName, wayName, weight } from "@/engine/say";
import type { Sheet } from "@/engine/types";
import { type AskRow, card, type CardStep, type ChairRow, closed, live, openChair, planeDoors, status } from "@/product/book";
import { linesFor, others } from "@/product/desk";
import { earlier } from "@/product/earlier";
import { askOwner } from "@/product/finished";
import { clock, when } from "@/product/lines";
import { Doorway } from "@/product/pic";
import { tellAction } from "@/product/words";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";

export const metadata: Metadata = { title: "Chair" };
const Steps = ({ title, list }: { title: string; list: CardStep[] }) => list.length ? <div><h3>{title}</h3><ol className="steplist">{list.map((s) => <li key={s.key}>{s.do}{s.tool && <small>Tool: {s.tool}</small>}{s.bag && <small>{/^Put back/.test(s.bag) ? s.bag : `Bag and tag: ${s.bag}`}</small>}</li>)}</ol></div> : null;
const photoNames = { before: "Before loading", loaded: "In the hold", after: "After the flight", label: "Label" };

export default async function Page({ params }: PageProps<"/app/chairs/[id]">) {
  const ws = await pageWorkspace(), { id } = await params, row = ws.data.find<ChairRow>("chair", id); if (!row) notFound();
  const c = openChair(ws.data, row), { sheet, flight: f, plane, marks: m, station: { units: u } } = c, s = status(c), photos = c.photos.filter((p) => ws.data.find("file", p.id)), path = `/api/chairs/${id}`, st = row.state;
  // After loading, the plan a person confirmed is what happened. Before that, the sum on today's figures counts.
  const plan = (st === "planned" ? null : c.confirm?.plan) ?? c.fit.plan, shown = plan ?? c.fit.nearest?.plan ?? null, doors = planeDoors(plane), door = doors.find((d) => d.name === shown?.door) ?? doors[0], k = plan ? card(sheet, plan) : null, odd = c.fit.odd, load = c.asks.some((a) => a.key === "weight"), confirmWord = c.fit.verdict === "tight" ? "I taped it, confirm this plan" : "Confirm this plan", blocked = c.asks.filter((a) => a.key !== "tape" && a.key !== "weight" && a.key !== "size"), canConfirm = live(st) && st === "planned" && c.fit.plan && !c.battery.stop && !blocked.length && !f.off;
  const ask = ws.data.list<AskRow>("ask", { where: { chair_id: id }, limit: 1 })[0], answer = ask?.answer ? (JSON.parse(ask.answer) as { sheet: Sheet; words: string }) : null, over = closed(c), later = !m.harm && (live(st) || st === "left") ? others(ws.data, c) : [], needOther = st === "left" || f.off || (st === "planned" && !c.fit.plan && !odd.length);
  const Act = ({ move, children, plain }: { move: string; children: string; plain?: boolean }) => <span className={plain ? "plain" : ""}><Do path={path} method="PATCH" body={{ do: move }}>{children}</Do></span>;
  const duties: [string, string, { at: string; by: string } | undefined, boolean][] = [["notice", "Written notice of rights given", m.notice, st !== "back"], ["told", st === "left" ? "Told that the chair is not on board" : "Told that the chair is on board", m.told, st === "loaded" || st === "left"], ["off-told", "Told that the chair is off the plane", m.offTold, st === "unloaded" || st === "back"], ...(needOther || m.offered ? [["offered", "Offered another flight at no extra cost", m.offered, st === "left" || (!c.fit.plan && !odd.length)] as [string, string, typeof m.offered, boolean]] : []), ...(m.harm ? [["claim", "Notice after mishandling given", m.claim, true] as [string, string, typeof m.claim, boolean]] : [])];
  return (
    <>
      <p className="crumb"><Link href={`/app?day=${f.day}`}>{f.day}</Link> <Link href={`/app/flights/${f.id}`}>{f.number}, {f.origin} to {f.dest}, {f.departs}</Link></p>
      <div className={`verdict ${s.light}`}><h1>{s.say}</h1><p>{sheet.name}, tag {row.tag}{row.booking && `, ${row.booking}`}. {plane.name}{f.tail && ` ${f.tail}`}</p></div>
      {c.was && <p className="note swap-note"><strong>{{ swap: `The plane changed from ${c.was.plane} at ${clock(ws, c.was.at)}.`, doors: "The door sizes or the space to keep changed.", chair: "The chair's sheet changed.", flight: "The chair moved to this flight." }[c.was.why]}</strong> The earlier plan is taken back. {c.was.loaded && "The chair was already on board the other plane, so someone has to bring it over."}</p>}
      {answer && !ask.used_at && <div className="note"><p><strong>The passenger has answered.</strong> {batteryName[answer.sheet.battery]}. {both(answer.sheet.kg)}. {turnName[answer.sheet.turn]}. {answer.words && `They write: “${answer.words}”`}</p><Act move="answers">Use these answers</Act></div>}
      <div className="chair-grid">
        <section className="fit" aria-labelledby="h-fit"><h2 id="h-fit">{plane.name}</h2>
          <Doorway sheet={sheet} door={door} plan={shown} fits={!!plan} units={u} belt={false} high={Math.max(door.h, shown?.high ?? 0) + 90} title={`${sheet.name} at the ${door.name.toLowerCase()} of the ${plane.name}, to scale`} />
          <p className="fit-say">{st === "planned" || !plan ? headline(sheet, c.fit, u) : `${sheet.shapes[plan.shape].name}, ${wayName(plan).toLowerCase()}, through the ${plan.door.toLowerCase()}.${notWeighed(plan)}`}</p>
          {st === "planned" && odd.length > 0 && <p>{odd[0].what === "door" ? <Link href={`/app/planes#p-${plane.id}`}>Check the door sizes</Link> : <a href="#figures">Correct the chair&apos;s figures</a>} There you can also say that they are right.</p>}
          {st === "planned" && <>{[...blocked.map((a) => a.say), ...(c.battery.stop && !blocked.some((a) => a.key === "battery" || a.key === "wh") ? [c.battery.stop] : []), ...c.asks.filter((a) => a.key === "tape").map((a) => a.say)].length > 0 && <div className="asks"><h3>Before you can confirm</h3><ul>{[...blocked.map((a) => ({ k: a.key as string, say: a.say })), ...(c.battery.stop && !blocked.some((a) => a.key === "battery" || a.key === "wh") ? [{ k: "b", say: c.battery.stop }] : []), ...c.asks.filter((a) => a.key === "tape").map((a) => ({ k: "tape", say: a.say }))].map((a) => <li key={a.k}>{a.say} {a.k === "doors" && <Link href={`/app/planes#p-${plane.id}`}>Check the doors</Link>}</li>)}</ul></div>}
            {canConfirm && (load ? <ConfirmForm path={path} button={confirmWord} tick={`I looked it up: the ${c.fit.plan!.door.toLowerCase()} takes ${weight(sheet.kg!, u)}.`} /> : <p><Act move="confirm">{confirmWord}</Act></p>)}
            {!c.fit.plan && c.fit.ifTurned && <p>It would go {({ upright: "upright", back: "tipped on its back", side: "laid on its side" })[c.fit.ifTurned.way]} through the {c.fit.ifTurned.door.toLowerCase()}. Ask the owner or the maker if that is allowed, and write down who said so.</p>}</>}
          {c.confirm && st !== "planned" && <p className="by">Confirmed by {c.confirm.by}, {when(ws, c.confirm.at)}{c.confirm.plan.unweighed && ". They looked up the door's weight limit themselves."}</p>}
          <details><summary>Every door</summary><table><tbody>{doors.map((d, i) => { const r = c.fit.doors[i]; return <tr key={d.name}><th scope="row">{d.name}<small>{doorSize(d.w, u)} wide, {doorSize(d.h, u)} high</small></th><td>{r.plan ? `${r.plan.verdict === "tight" ? "Tight" : "Fits"}: ${sheet.shapes[r.plan.shape].name.toLowerCase()}, ${wayName(r.plan).toLowerCase()}.${notWeighed(r.plan)}` : r.stop ? stopText(r.stop, u) : "Not worked out yet"}</td></tr>; })}</tbody></table></details>
        </section>
        <section className="now" aria-labelledby="h-now"><h2 id="h-now">What happens next</h2>
          <p className="acts">{st === "ready" && !f.off && <Act move="loaded">It is on board</Act>}{st === "loaded" && <Act move="unloaded">It is off the plane</Act>}{st === "unloaded" && !m.harm && <Act move="back">Back with the passenger</Act>}{over ? <Act move="open" plain>Open the record again</Act> : (st !== "planned" || m.harm) && <Act move="undo" plain>Take back the last step</Act>}</p>{over && <p className="fine">{m.harm ? "The passenger has the notice about what went wrong." : "This record is closed."} To correct a step, open the record again first. The history keeps what stood there.</p>}
          <h3>The passenger</h3><ul className="duties">{duties.map(([key, name, done, can]) => <li key={key}><span>{name}{done && <small>{done.by}, {when(ws, done.at)}</small>}</span>{!done && (can ? <Act move={key} plain>Done</Act> : <small>Later</small>)}</li>)}</ul>
          {m.harm && <p className="note"><strong>{{ damaged: "Damaged", late: "Late", lost: "Not found" }[m.harm.kind]}.</strong> {m.harm.what} <small>{m.harm.by}, {when(ws, m.harm.at)}</small></p>}
          <h3>Papers</h3><ul className="papers"><li><a href={`${path}/paper?kind=tag`} target="_blank">Tag for the chair</a></li><li><a href={`${path}/paper?kind=check-in`} target="_blank">Notice of rights at check-in</a></li>{m.harm && <li><a href={`${path}/paper?kind=claim`} target="_blank">Notice after mishandling</a></li>}<li><a href={`${path}/paper?kind=record`} target="_blank">Record of this chair</a></li></ul>
          {live(st) && <details><summary>It can&apos;t go on this flight</summary><WhyForm path={path} body={{ do: "left" }} name="why" label="Why?" button="It is not going" /></details>}
          {["loaded", "unloaded", "back"].includes(st) && !(m.harm && over) && <details><summary>Something went wrong with it</summary><HarmForm path={path} /></details>}
        </section>
      </div>
      {later.length > 0 && st !== "loaded" && <details open={!!needOther} className="wide"><summary>Other flights from {f.origin} to {f.dest}</summary><ul className="flights-else">{later.map((o) => <li key={o.flight.id}><span><strong>{o.flight.number}, {o.flight.day} {o.flight.departs}</strong><small>{o.plane.name}. {o.say}</small></span>{o.ok && <span className="plain"><Do path={path} method="PATCH" body={{ do: "flight", flight_id: o.flight.id }}>Move the chair here</Do></span>}</li>)}</ul></details>}
      {k && <section className="steps-app"><h2>What the loader sees</h2><div className="three-up"><Steps title="Battery" list={k.before} /><Steps title="Fold and take off" list={k.apart} /><Steps title="Load" list={k.load} /><Steps title="At the other end" list={k.back} /></div>{k.captain && <p><strong>Captain:</strong> {k.captain}</p>}<p className="fine">Battery steps follow {Object.values(rules).slice(0, 2).map((r, i) => <span key={r.link}>{i ? " and " : ""}<a href={r.link}>{r.name}</a></span>)}. Your airline&apos;s own dangerous goods procedure comes first.</p></section>}
      <div className="two">
        <section><h2>The loader&apos;s card</h2><p>The tag carries this link as a square. Anyone who has it can work this one chair.</p><ShareLink kind="chair" id={id} link={getShare(ws, "chair", id)} /></section>
        <section><h2>Ask the passenger</h2><p>They fill in the sizes, the battery and their own directions. {ask ? (ask.used_at ? "You used their answers." : answer ? "They have answered." : "They have not answered yet.") : ""}</p><AskLink id={id} open={!!ask} /></section>
      </div>
      <section id="figures"><h2>The chair</h2><dl className="facts"><div><dt>Kind</dt><dd>{kindName[sheet.kind]}</dd></div><div><dt>Weight</dt><dd>{both(sheet.kg)}</dd></div><div><dt>Battery</dt><dd>{batteryName[sheet.battery]}{sheet.wh && sheet.battery === "lithium-out" ? `, ${sheet.packs > 1 ? `${sheet.packs} times ` : ""}${sheet.wh} Wh` : ""}</dd></div>{sheet.shapes.map((x) => <div key={x.name}><dt>{x.name}</dt><dd>{chairSize(x.size.l, u)} long, {chairSize(x.size.w, u)} wide, {chairSize(x.size.h, u)} high</dd></div>)}<div><dt>Tipping</dt><dd>{turnName[sheet.turn]}{sheet.turnBy && `. ${sheet.turnBy}`}</dd></div>{sheet.from && <div><dt>Figures from</dt><dd>{sheet.link ? <a href={sheet.link}>{sheet.from}</a> : sheet.from}</dd></div>}</dl>
        {row.note && <><h3>The owner&apos;s own directions</h3><p>{row.note}</p></>}
        <details><summary>Change booking or directions</summary><AboutForm id={id} booking={row.booking} note={row.note} /></details>
        {live(st) && !over && <details open={odd.some((o) => o.what === "chair")}><summary>Correct the chair&apos;s figures</summary><EditSheet sheet={sheet} units={u} path={path} make="chair" button="Save and check again" /></details>}</section>
      <section><h2>Photos</h2>{photos.length ? <ul className="photos">{photos.map((p) => <li key={p.id}><a href={`/api/files/${p.id}?view`} target="_blank">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/files/${p.id}?view`} alt={`${photoNames[p.when]}, by ${p.by}`} loading="lazy" /></a><span>{photoNames[p.when]}, {p.by}</span></li>)}</ul> : <p>No photos yet. One before loading and one after settles most questions.</p>}<details><summary>Add a photo</summary><PhotoForm path={`${path}/photos`} /></details></section>
      <section><h2>History of this chair</h2><ul className="log">{linesFor(ws.id, row.tag).map((l) => <li key={l.id}><time dateTime={l.at}>{when(ws, l.at)}</time><span>{tellAction(l.action)}{l.subject && l.subject !== row.tag && `. ${l.subject.replace(`${row.tag}: `, "")}`}{earlier(ws, l) && <small>{earlier(ws, l)}</small>}</span><span>{l.user_name}</span></li>)}</ul></section>
      {ws.role !== "owner" ? <p className="fine">{askOwner(ws, "delete a chair")}</p> : <p className="plain"><Do path={path} method="DELETE" confirm={`Delete ${row.tag} with its photos and steps?`} then={`/app?day=${f.day}`}>Delete this chair</Do></p>}
    </>
  );
}

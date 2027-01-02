import QRCode from "qrcode-generator";
import { batteryName, both, chairSize, kindName, wayName } from "../engine/say.ts";
import { card, type Open } from "./book.ts";
import { flightLine, when } from "./lines.ts";
import { ink, sheet as pages } from "./page.ts";


export function squares(text: string): { n: number; dark: (x: number, y: number) => boolean } {
  const q = QRCode(0, "M"); q.addData(text); q.make();
  return { n: q.getModuleCount(), dark: (x, y) => q.isDark(y, x) };
}

/** The tag that rides on the chair. The square opens the loader's card at both ends of the flight. */
export async function tagPdf(ws: { id: string }, c: Open, url: string) {
  const u = c.station.units, p = await pages(`Chair tag ${c.row.tag}`, "en", `${c.row.tag}. Printed ${when(ws, new Date().toISOString())}. The card behind the square is newer than this paper.`), page = p.page();
  p.text(c.row.tag, { size: 44, f: p.bold, gap: 0 });
  p.text(flightLine(c), { size: 15, f: p.bold, gap: 10 });
  const q = squares(url), size = 190, s = size / q.n, left = 612 - 46 - size, top = 792 - 40;
  for (let y = 0; y < q.n; y++) for (let x = 0; x < q.n; x++) if (q.dark(x, y)) page.drawRectangle({ x: left + x * s, y: top - (y + 1) * s, width: s + 0.2, height: s + 0.2, color: ink });
  p.gap(100);
  p.text("This is someone's way of moving. Scan the square before you touch it.", { size: 14, f: p.bold, gap: 10 });
  p.fields([["Chair", c.sheet.name], ["Kind", kindName[c.sheet.kind]]]);
  p.fields([["Weight with batteries", both(c.sheet.kg)], ["Battery", batteryName[c.sheet.battery]]]);
  const plan = c.confirm?.plan;
  if (plan && c.row.state !== "planned") {
    const k = card(c.sheet, plan), b = c.sheet.shapes[plan.shape];
    p.fields([["How it travels", wayName(plan)], ["Door", plan.door], ["Shape", `${b.name}, ${chairSize(b.size.h, u)} high`]]);
    p.heading(`Before it goes in (${c.confirm!.plane})`); [...k.before, ...k.apart, ...k.load].forEach((x, i) => p.text(`${i + 1}. ${x.do}${x.tool ? ` Tool: ${x.tool}.` : ""}${x.bag ? ` Bag and tag: ${x.bag}.` : ""}`, { size: 11 }));
    p.heading("When it comes off"); k.back.forEach((x, i) => p.text(`${i + 1}. ${x.do}${x.bag ? ` ${x.bag}.` : ""}`, { size: 11 }));
    p.text(`Plan confirmed by ${c.confirm!.by}, ${when(ws, c.confirm!.at)}.${plan.unweighed ? " No weight limit is stored for this door. They looked it up themselves." : ""}`, { size: 9 });
  } else p.text("No plan is confirmed yet. Don't load this chair until the card says you can.", { size: 13, f: p.bold });
  return p.save();
}

const care = "14 CFR part 382";
/** What the airline hands the passenger. The airline's own words for how to reach its complaints official come from the settings. */
export async function noticePdf(ws: { id: string }, c: Open, kind: "check-in" | "claim") {
  const st = c.station, who = st.airline || "The airline", p = await pages(kind === "claim" ? "What happens now with your chair" : "Your rights when you check your chair", "en", `${flightLine(c)}, tag ${c.row.tag}.`);
  p.text(who, { size: 11 }); p.text(kind === "claim" ? "What happens now with your chair" : "Your rights when you check your chair", { size: 19, f: p.bold, gap: 8 });
  p.fields([["Tag", c.row.tag], ["Flight", flightLine(c)], ["Chair", c.sheet.name]], [1, 2.4, 1.8]);
  p.gap(8);
  const cro = st.cro || "Ask any member of staff to call the Complaints Resolution Official.", claim = st.claim || "Ask any member of staff how to file a claim.";
  if (kind === "claim") {
    const h = c.marks.harm!;
    p.text(`We have to tell you that your chair ${h.kind === "damaged" ? "did not come back in the condition you gave it to us" : h.kind === "late" ? "did not arrive with you" : "has not been found"}. We wrote down on ${when(ws, h.at)}: ${h.what}`, { size: 12, gap: 8 });
    p.heading("You have the right to"); ["File a claim with us.", "Get a loaner chair from us, fitted to your needs as far as possible, while yours is away.", "Choose who repairs or replaces your chair.", "Speak to a Complaints Resolution Official, a person trained in these rules."].forEach((t, i) => p.text(`${i + 1}. ${t}`, { size: 12 }));
    if (h.kind !== "damaged") p.text("We bring a late chair to your final airport, or to a place you choose such as your home or hotel, within 24 hours of your arrival. On an international flight longer than 12 hours it is within 30 hours.", { size: 12, gap: 8 });
  } else {
    p.text("We carry your chair in the cargo hold and give it back in the condition you gave it to us. You have the right to", { size: 12, gap: 6 });
    ["Give us written directions for taking your chair apart and putting it together. We follow them as far as safety allows.", "Know before the cabin door closes if your chair is on board, or did not fit.", "Leave the plane and be rebooked at no extra cost if it is not on board.", "File a claim with us if your chair is mishandled while we have it.", "Speak to a Complaints Resolution Official, a person trained in these rules."].forEach((t, i) => p.text(`${i + 1}. ${t}`, { size: 12 }));
  }
  p.heading("How to reach the Complaints Resolution Official"); p.text(cro, { size: 12 });
  p.heading("How to file a claim"); p.text(claim, { size: 12 });
  p.gap(6); p.text(`The rules are in ${care}, sections 382.125 to 382.132. Ask us for this notice in large print, read aloud or by email.`, { size: 10 });
  return p.save();
}

/** Everything written down about one chair on one flight. */
export async function recordPdf(ws: { id: string }, c: Open, lines: { at: string; who: string; what: string }[]) {
  const u = c.station.units, m = c.marks, p = await pages(`Record of chair ${c.row.tag}`, "en", `Chair ${c.row.tag}. Printed ${when(ws, new Date().toISOString())}.`);
  p.text(`Record of chair ${c.row.tag}`, { size: 19, f: p.bold, gap: 6 });
  p.fields([["Flight", flightLine(c)], ["Plane", `${c.plane.name} ${c.flight.tail}`.trim()]]); p.fields([["Chair", c.sheet.name], ["Weight", both(c.sheet.kg)], ["Battery", batteryName[c.sheet.battery]]]);
  if (c.confirm) { const s = c.sheet.shapes[c.confirm.plan.shape]; p.fields([["Plan", `${s.name}. ${wayName(c.confirm.plan)}, ${c.confirm.plan.door.toLowerCase()}. ${chairSize(c.confirm.plan.high, u)} high.${c.confirm.plan.unweighed ? " No weight limit was stored for this door." : ""}`], ["Confirmed", `${c.confirm.by}, ${when(ws, c.confirm.at)}`]], [2, 1]); }
  p.heading("Steps with the passenger and the chair");
  const step: [string, { at: string; by: string } | undefined][] = [["Written notice of rights given", m.notice], ["Loaded", m.loaded], ["Did not go", m.left], ["Passenger told before the door closed", m.told], ["Another flight offered", m.offered], ["Unloaded", m.unloaded], ["Passenger told it was off the plane", m.offTold], ["Back with the passenger", m.back], ["Notice after mishandling given", m.claim]];
  p.table(["Step", "When", "Who"], [250, 140, 130], step.map(([a, b]) => [a, b ? when(ws, b.at) : "Not on record", b?.by ?? ""]));
  if (m.left) p.text(`Why it did not go: ${m.left.why}`); if (m.harm) p.text(`What went wrong (${m.harm.kind}), written by ${m.harm.by} on ${when(ws, m.harm.at)}: ${m.harm.what}`, { f: p.bold });
  if (c.row.note) { p.heading("The owner's directions"); p.text(c.row.note); }
  p.heading("History"); p.table(["When", "Who", "What"], [120, 120, 280], lines.map((l) => [when(ws, l.at), l.who, l.what]), { size: 8.5 });
  return p.save();
}

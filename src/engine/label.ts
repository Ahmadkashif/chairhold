import type { Battery } from "./types.ts";

/** What the words on a maker's label tell us. Every value is only an offer: a person looks at the photo and keeps or changes it. */
export type Label = { code: string | null; kg: number | null; battery: Battery | null; wh: number | null; model: string | null; words: string };

const num = (s: string) => Number(s.replace(",", ".").replace(/\s/g, ""));
/** A GS1 number carries its own check digit, so one misread figure is caught. */
export function goodGtin(d: string): boolean {
  if (!/^\d{14}$/.test(d)) return false;
  const sum = [...d.slice(0, 13)].reduce((n, c, i) => n + Number(c) * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === Number(d[13]);
}

export function readLabel(text: string, names: string[] = []): Label {
  const t = text.replace(/[|]/g, " ").replace(/[ \t]+/g, " "), up = t.toUpperCase();
  // OCR often turns the round brackets of "(01)" into other marks.
  const gs = [...t.matchAll(/[([{]?\s*0[1l]\s*[)\]}]\s*((?:\d\s?){14})/gi)].map((m) => m[1].replace(/\s/g, "")).find(goodGtin) ?? null;
  // The user's largest weight is also on the label. Never take that one for the weight of the chair.
  let kg: number | null = null;
  for (const line of t.split("\n")) {
    if (/max|user|occupant|capacity|load|person|patient/i.test(line)) continue;
    const k = /(\d{1,3}(?:[.,]\d)?)\s*kg\b/i.exec(line), lb = /(\d{1,3}(?:[.,]\d)?)\s*(?:lbs?|pounds)\b/i.exec(line);
    if (/weight|mass|wt\b|net|gross/i.test(line) && (k || lb)) { kg = k ? num(k[1]) : Math.round(num(lb![1]) / 0.220462) / 10; break; }
  }
  const whLine = /(\d{2,4}(?:[.,]\d+)?)\s*Wh\b/i.exec(t), v = /(\d{2}(?:[.,]\d+)?)\s*V\b/i.exec(t), ah = /(\d{1,3}(?:[.,]\d+)?)\s*Ah\b/i.exec(t);
  const lithium = /LI-?\s?ION|LITHIUM|LIFEPO|LI-?PO/.test(up);
  const wh = whLine ? Math.ceil(num(whLine[1])) : lithium && v && ah ? Math.ceil(num(v[1]) * num(ah[1])) : null;
  // The label says what is in it, not whether it comes out. That stays a question.
  const battery: Battery | null = /NON-?\s?SPILL|SEALED LEAD|\bAGM\b|\bGEL\b|\bSLA\b/.test(up) ? "sealed" : lithium ? "ask" : /WET CELL|SPILLABLE|FLOODED/.test(up) ? "spillable" : null;
  const plain = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, " ").trim(), all = ` ${plain(t)} `;
  // The name has to stand there in one piece, or the maker somewhere and the model in one piece. Loose words are not enough: "12" is also a battery.
  const has = (w: string) => all.includes(` ${w} `), byLength = [...names].sort((a, b) => b.length - a.length);
  const model = byLength.find((n) => has(plain(n))) ?? byLength.find((n) => { const [maker, ...rest] = plain(n).split(" "); return rest.length > 0 && has(maker) && has(rest.join(" ")) && !/^\d+$/.test(rest.join("")); })
    ?? names.find((n) => plain(n).split(" ").some((x) => x.length >= 4 && /\d/.test(x) && /[A-Z]/.test(x) && has(x))) ?? null;
  return { code: gs, kg, battery, wh, model, words: t.trim() };
}

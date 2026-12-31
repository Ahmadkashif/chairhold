/** Reads the labels made by labels.py and counts what came out right. Run: node measure/labels.ts <folder> */
import { readFileSync } from "node:fs";
import { createWorker } from "tesseract.js";
import { type Label, readLabel } from "../src/engine/label.ts";

const dir = process.argv[2], truth = JSON.parse(readFileSync(`${dir}/truth.json`, "utf8")) as Record<string, Label & { hard: boolean }>;
const names = Object.values(truth).map((t) => t.model!), keys = ["model", "kg", "battery", "wh", "code"] as const;
const w = await createWorker("eng", 1, { langPath: "node_modules/@tesseract.js-data/eng/4.0.0_best_int", cacheMethod: "none" });
for (const hard of [false, true]) {
  const n = Object.fromEntries(keys.map((k) => [k, { right: 0, blank: 0, wrong: 0 }])); let all = 0;
  for (const [f, t] of Object.entries(truth).filter(([, t]) => t.hard === hard)) {
    all++; const got = readLabel((await w.recognize(`${dir}/${f}`)).data.text, names);
    for (const k of keys) { const what = got[k] === t[k] ? "right" : got[k] === null ? "blank" : "wrong"; n[k][what]++; if (what === "wrong") console.log(f, k, "read", got[k], "is", t[k]); }
  }
  console.log(hard ? "Hard to read" : "Clean", all); console.table(n);
}
await w.terminate();

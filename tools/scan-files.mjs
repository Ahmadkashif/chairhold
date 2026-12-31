// Puts the files that read a label photo into public/scan, so the browser loads them from this site and nowhere else.
import { copyFileSync, mkdirSync } from "node:fs";
const to = "public/scan", from = (p) => `node_modules/${p}`;
mkdirSync(to, { recursive: true });
copyFileSync(from("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"), `${to}/eng.traineddata.gz`);
copyFileSync(from("tesseract.js/dist/worker.min.js"), `${to}/worker.min.js`);
for (const k of ["lstm", "simd-lstm", "relaxedsimd-lstm"]) copyFileSync(from(`tesseract.js-core/tesseract-core-${k}.wasm.js`), `${to}/tesseract-core-${k}.wasm.js`);

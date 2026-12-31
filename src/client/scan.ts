"use client";
/** Reads the words off a photo of a label, in this browser. The photo is not sent anywhere to be read. */
export async function wordsOn(file: File, say: (words: string) => void): Promise<string> {
  const img = await createImageBitmap(file).catch(() => { throw new Error("We could not open that picture. Use a JPEG, PNG or WebP."); }), k = Math.min(3, 1800 / img.width), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  say("Getting ready to read"); const { createWorker } = await import("tesseract.js");
  const w = await createWorker("eng", 1, { workerPath: "/scan/worker.min.js", corePath: "/scan", langPath: "/scan", workerBlobURL: false, cacheMethod: "none", logger: (m) => { if (m.status === "recognizing text") say(`Reading, ${Math.round(m.progress * 100)}%`); } });
  try { return (await w.recognize(c)).data.text; } finally { await w.terminate(); }
}

import type { Battery, Kind, Sheet, Step } from "./types.ts";

/**
 * Real chairs with the sizes their makers publish, read 31 December 2026. A range is taken at its largest.
 * The FDA summaries say lithium ion but not whether the battery comes out, so that stays a question for the owner.
 * Nothing here says how to tip a chair: only the owner or the maker can, so every one starts as "keep it on its wheels".
 */
export type Known = { key: string; maker: string; sheet: Sheet };
type XYZ = [l: number, w: number, h: number];
const size = ([l, w, h]: XYZ) => ({ l, w, h }), s = (d: string, bag = "", tool = ""): Step => ({ do: d, tool, bag });
const known = (key: string, maker: string, model: string, kind: Kind, kg: number | null, battery: Battery, open: XYZ, small: [name: string, size: XYZ, steps: Step[]], from: string, link: string, more: Partial<Sheet> = {}): Known =>
  ({ key, maker, sheet: { name: `${maker} ${model}`, kind, kg, battery, wh: null, packs: 1, code: "", turn: "no", turnBy: "", off: "", hold: "", shapes: [{ name: "As ridden", size: size(open), steps: [] }, { name: small[0], size: size(small[1]), steps: small[2] }], from, link, ...more } });
const fold = [s("Fold it the way the owner shows you, until the lock clicks.")];
const seat = [s("Fold the backrest down onto the seat."), s("Fold the footplate up.")];
const fda = (k: string) => [`FDA 510(k) summary ${k}`, `https://www.accessdata.fda.gov/cdrh_docs/pdf${k.slice(1, 3)}/${k}.pdf`] as const;

export const chairs: Known[] = [
  known("m3", "Permobil", "M3 Corpus", "power", 176, "sealed", [1016, 790, 1170], ["Smallest for transport", [855, 790, 823], [s("Seat to its lowest and backrest down, to the maker's smallest size. Ask the owner how.")]], "Permobil M3 Corpus user manual, sizes and section 4.6", "https://urgoform.com.au/wp-content/uploads/sites/2021/01/M3-Corpus-User-Manual.pdf",
    { off: "Turn off the control panel, then put the lever at the back of the chair to off (main circuit breaker).", hold: "Pad the control panel, push it toward the backrest and tape loose cables down." }),
  known("m300hd", "Permobil", "M300 Corpus HD", "power", 205, "sealed", [1190, 860, 1190], ["Smallest for transport", [860, 860, 915], [s("Seat to its lowest and backrest down, to the maker's smallest size. Ask the owner how.")]], "Permobil M300 Corpus HD user manual, section 3.2.1", "https://urgoform.com.au/wp-content/uploads/2025/06/M300-Corpus-HD-User-Manual.pdf"),
  known("tdxsp2", "Invacare", "TDX SP2", "power", null, "sealed", [1160, 745, 1170], ["Smallest for stowing", [1010, 745, 830], [s("Seat to its lowest and backrest down, to the maker's smallest size. Ask the owner how.")]], "Invacare TDX SP2 user manual, technical data (ISO 7176-15)", "https://invacaredocs.com/assets/documents/PIM/TDX%20SP2%20User%20Manual.pdf"),
  known("ryley", "Rascal", "Ryley", "power", 81.2, "ask", [1080, 610, 1165], ["Seat and footplate folded", [820, 610, 690], seat], "Rascal Ryley technical page", "https://www.electricmobility.co.uk/userfiles/downloads/350-Tech%20Page%20Owners%20Manual%20Rascal%20Ryley%20iss1%2001%202023%20FINAL%20pg%2029.pdf"),
  known("razoo", "Rascal", "Razoo", "power", 57.9, "ask", [896, 582, 1150], ["Seat and footrest folded", [656, 582, 790], seat], "Rascal Razoo technical page", "https://www.electricmobility.co.uk/userfiles/downloads/290-EME%20Owners%20Manual%20Rascal%20Razoo%20Tech%20Page%20Issue%201%2005%202021%20FINAL%20130521.pdf"),
  known("whillf", "WHILL", "Model F", "folding-power", 26.7, "lithium-out", [935, 605, 802], ["Folded", [465, 605, 907], [s("Press the lock release button and fold the chair.")]], "WHILL Model F product page", "https://whill.inc/us/model-f/"),
  known("kr8803", "Kairui", "KR8803", "folding-power", 26.7, "ask", [1050, 600, 990], ["Folded", [600, 395, 800], fold], ...fda("K241588")),
  known("w5538", "Innuovo", "W5538", "folding-power", 25, "ask", [1040, 600, 1020], ["Folded", [390, 600, 810], fold], ...fda("K242471")),
  known("efoldi", "eFOLDi", "Navigator", "folding-power", 14, "ask", [1080, 590, 890], ["Folded", [340, 590, 890], fold], ...fda("K243110")),
  known("hp206", "Hi-Fortune", "HP206", "folding-power", 22, "ask", [950, 660, 940], ["Folded", [660, 420, 720], fold], ...fda("K243961")),
  known("f309", "Pingfang", "F309", "folding-power", 26, "ask", [970, 590, 890], ["Folded", [720, 410, 600], fold], ...fda("K250758")),
  known("dh01168", "Dahao", "DH01168", "folding-power", 40, "ask", [1060, 610, 1020], ["Folded", [830, 610, 540], fold], ...fda("K251458")),
  known("kz301b", "Kangni", "KZ301B", "folding-power", 35, "ask", [1120, 590, 885], ["Folded", [520, 590, 885], fold], ...fda("K252494")),
  known("pl001", "KD Intelligent", "PL001-9001", "folding-power", null, "ask", [980, 600, 908], ["Folded", [750, 600, 350], fold], ...fda("K252829")),
  known("wa807", "Shenyu", "W-A807", "folding-power", null, "ask", [980, 660, 950], ["Folded", [780, 630, 490], fold], ...fda("K253599")),
  known("mk6012", "Maikang", "MK100W 6012A", "folding-power", 21.8, "ask", [1000, 600, 860], ["Folded", [700, 600, 700], fold], ...fda("K262329")),
  known("mk6016", "Maikang", "MK100W 6016A", "folding-power", 27.9, "ask", [1090, 650, 1010], ["Folded", [800, 650, 430], fold], ...fda("K262329")),
  known("mk9005", "Maikang", "MK100W 9005", "folding-power", 19.8, "ask", [1020, 610, 930], ["Folded", [730, 580, 330], fold], ...fda("K262329")),
  known("mk9006", "Maikang", "MK100W 9006", "folding-power", 20.7, "ask", [1100, 610, 980], ["Folded", [940, 610, 340], fold], ...fda("K262329")),
  known("d03", "Sowell", "D03", "folding-power", 35, "ask", [1120, 590, 885], ["Folded", [520, 590, 885], fold], ...fda("K261354")),
  known("hg630", "Automwheel", "HG-630", "folding-power", null, "ask", [960, 580, 890], ["Folded", [890, 600, 380], fold], ...fda("K251285")),
  known("fdb08", "JBH", "FDB08", "scooter", null, "ask", [1020, 480, 915], ["Folded", [1020, 480, 445], fold], ...fda("K261859")),
  known("fns01", "JBH", "FNS01", "scooter", null, "ask", [946, 495, 926], ["Folded", [418, 495, 693], fold], ...fda("K261078"), { packs: 2 }),
];

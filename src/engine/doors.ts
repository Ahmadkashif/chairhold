import type { Door } from "./types.ts";

/**
 * Cargo door openings published for the public, read 31 December 2026.
 * Where two sources differ we took the smaller figure, and `note` says so.
 * Doors differ between aircraft of one type, so an airline confirms each plane before the first chair is planned on it.
 */
export type PlaneType = { key: string; name: string; short: string; codes: string[]; doors: Door[]; sources: { name: string; link: string }[]; note: string };
const d = (name: string, h: number, w: number, kg: number | null = null): Door => ({ name, w, h, kg, deep: null, room: null });
const cta = { name: "Canadian Transportation Agency, carriage of mobility aids, appendix C", link: "https://otc-cta.gc.ca/sites/default/files/mobilityaids.pdf" };
const wt = { name: "Wheelchair Travel, cargo hold door sizes", link: "https://wheelchairtravel.org/air-travel-airplane-cargo-hold-dimensions/" };
const max = { name: "Boeing 737 MAX airport planning document, revision K", link: "https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737MAX_RevK.pdf" };
const b6 = { name: "JetBlue maximum dimension guide", link: "https://www.jetblue.com/magnoliaauthor/dam/ui-assets/p/Maximum_Dimension_Guide-A320-and-A321-5.pdf" };
const plain = "Published by one source. Check it against your own fleet's figures.";

export const planeTypes: PlaneType[] = [
  { key: "737", name: "Boeing 737-700, 800, 900 and MAX", short: "737", codes: ["B737", "B738", "B739", "B37M", "B38M", "B39M", "73G", "738", "739", "7M7", "7M8", "7M9", "73H", "73W"], doors: [d("Forward door", 890, 1220), d("Aft door", 840, 1220)], sources: [max, cta], note: "Boeing and the Canadian agency give the same figures." },
  { key: "717", name: "Boeing 717", short: "717", codes: ["B712", "717"], doors: [d("Cargo door", 762, 889)], sources: [wt], note: plain },
  { key: "757", name: "Boeing 757", short: "757", codes: ["B752", "B753", "752", "753", "75W"], doors: [d("Cargo door", 1117, 1397)], sources: [wt], note: plain },
  { key: "767", name: "Boeing 767, bulk door", short: "767", codes: ["B762", "B763", "B764", "763", "764", "76W"], doors: [d("Bulk door", 1190, 910)], sources: [cta], note: "The large doors take containers. Add your container's opening as another door if chairs travel in one." },
  { key: "777", name: "Boeing 777, bulk door", short: "777", codes: ["B772", "B77L", "B77W", "772", "77L", "77W"], doors: [d("Bulk door", 1140, 900)], sources: [cta], note: "The large doors take containers. Add your container's opening as another door if chairs travel in one." },
  { key: "a220", name: "Airbus A220-100 and 300", short: "A220", codes: ["BCS1", "BCS3", "221", "223"], doors: [d("Forward door", 812, 1117), d("Aft door", 812, 1117)], sources: [cta, wt], note: "Both sources give 32 by 44 inches." },
  { key: "a319", name: "Airbus A319", short: "A319", codes: ["A319", "A19N", "319", "31N"], doors: [d("Forward door", 1219, 1803), d("Aft door", 1219, 1803)], sources: [cta, wt], note: "Some A319s have one door of 117 by 142 cm. Check yours." },
  { key: "a320", name: "Airbus A320", short: "A320", codes: ["A320", "A20N", "320", "32N", "32A"], doors: [d("Forward door", 1219, 1803, 136.1), d("Aft door", 1219, 1803, 136.1), d("Bulk door", 770, 950)], sources: [cta, b6], note: "JetBlue allows 300 lb (136 kg) in one piece. Put in your own limit." },
  { key: "a321", name: "Airbus A321", short: "A321", codes: ["A321", "A21N", "321", "32Q", "32B"], doors: [d("Forward door", 1219, 1803, 136.1), d("Aft door", 1219, 1803, 136.1), d("Bulk door", 770, 950)], sources: [cta, b6], note: "JetBlue allows 300 lb (136 kg) in one piece. Put in your own limit." },
  { key: "a330", name: "Airbus A330, bulk door", short: "A330", codes: ["A332", "A333", "A339", "332", "333", "339"], doors: [d("Bulk door", 1070, 950)], sources: [cta], note: "The large doors take containers. Add your container's opening as another door if chairs travel in one." },
  { key: "e175", name: "Embraer 170 and 175", short: "E175", codes: ["E170", "E75L", "E75S", "E175", "E70", "E75", "E7W"], doors: [d("Forward door", 889, 900), d("Aft door", 780, 870)], sources: [cta, wt], note: "The sources disagree: 35 by 43 inches in one, 39.6 by 35.4 in the other. We took the smaller of each." },
  { key: "e190", name: "Embraer 190 and 195", short: "E190", codes: ["E190", "E195", "E290", "E295", "E90", "E95", "295"], doors: [d("Forward door", 889, 900), d("Aft door", 780, 870)], sources: [cta, wt], note: "The sources disagree: 35 by 43 inches in one, 39.6 by 35.4 in the other. We took the smaller of each." },
  { key: "crj200", name: "Bombardier CRJ100 and 200", short: "CRJ200", codes: ["CRJ1", "CRJ2", "CR1", "CR2"], doors: [d("Cargo door", 838, 1092)], sources: [cta, wt], note: "Both sources print 43 by 33 inches, and the door is wider than it is high. Check yours." },
  { key: "crj900", name: "Bombardier CRJ700, 705 and 900", short: "CRJ900", codes: ["CRJ7", "CRJ9", "CR7", "CR9"], doors: [d("Forward door", 838, 1090), d("Aft door", 508, 1066)], sources: [cta, wt], note: "Figures for the 705 and the 900 agree." },
  { key: "e145", name: "Embraer 135, 140 and 145", short: "E145", codes: ["E135", "E145", "E45X", "ER3", "ER4", "ERD"], doors: [d("Cargo door", 990, 990)], sources: [wt], note: plain },
  { key: "q400", name: "Dash 8-400", short: "Dash 8-400", codes: ["DH8D", "DH4"], doors: [d("Forward door", 1447, 710), d("Aft door", 1397, 1397)], sources: [cta, wt], note: "The Canadian agency prints two sets of figures. We took the smaller of each." },
  { key: "dash8", name: "Dash 8-100, 200 and 300", short: "Dash 8-300", codes: ["DH8A", "DH8B", "DH8C", "DH1", "DH2", "DH3"], doors: [d("Cargo door", 1520, 1270)], sources: [cta, wt], note: "Both sources give 60 by 50 inches." },
  { key: "sf340", name: "Saab 340", short: "Saab 340", codes: ["SF34", "SF3"], doors: [d("Cargo door", 1295, 1346)], sources: [cta, wt], note: "Both sources give 51 by 53 inches." },
];
export const planeType = (key: string) => planeTypes.find((p) => p.key === key);
/** Finds a type from an airline code such as B738, 73H or CR9, or from its name. */
export function typeFrom(text: string): PlaneType | undefined {
  const t = text.trim().toUpperCase().replace(/[\s-]+/g, "");
  return t ? planeTypes.find((p) => p.codes.includes(t) || p.short.toUpperCase().replace(/[\s-]+/g, "") === t || p.name.toUpperCase().replace(/[\s-]+/g, "") === t) : undefined;
}

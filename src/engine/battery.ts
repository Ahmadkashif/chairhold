import type { Plan } from "./fit.ts";
import type { Sheet } from "./types.ts";

/** Rules read 31 December 2026. The airline's own dangerous goods procedure always comes first. */
export const rules = {
  cfr: { name: "49 CFR 175.10(a)(15) to (17)", link: "https://www.govinfo.gov/content/pkg/CFR-2025-title49-vol2/xml/CFR-2025-title49-vol2-sec175-10.xml" },
  faa: { name: "FAA PackSafe, wheelchairs and mobility devices", link: "https://www.faa.gov/hazmat/packsafe/wheelchairs-mobility-devices" },
  care: { name: "14 CFR 382.127", link: "https://www.govinfo.gov/content/pkg/CFR-2025-title14-vol4/xml/CFR-2025-title14-vol4-part382.xml" },
};
export type BatteryPlan = {
  steps: { do: string; bag: string }[];
  /** Words for the captain, or empty when nobody has to be told. */
  captain: string;
  /** A reason this chair can't go as it is. */
  stop: string;
};

export function batteryPlan(sheet: Sheet, plan: Pick<Plan, "way" | "batteryOut"> | null): BatteryPlan {
  const out: BatteryPlan = { steps: [], captain: "", stop: "" }, add = (d: string, bag = "") => out.steps.push({ do: d, bag });
  if (sheet.battery === "none") return out;
  if (sheet.battery === "ask") { out.stop = "Find out what kind of battery it has first."; return out; }
  add(sheet.off.trim() || "Switch it off at the joystick, then at the main switch if it has one. Ask the owner where that is.");
  add("Look at the battery and its box. Cracked, leaking or loose: stop and call your supervisor.");
  if (sheet.battery === "sealed") { add("Leave the battery in the chair, fixed in place. Check that no bare terminal shows."); add("Check that the chair can't start by itself. If it can, disconnect the battery and cover the terminals."); return out; }
  if (sheet.battery === "spillable") {
    if (plan?.batteryOut || (plan && plan.way !== "upright")) {
      add("Trained staff only: disconnect the battery, cover the terminals and lift it out, always upright.", "Battery, in a strong leak-tight box with absorbent, marked “Battery, wet, with wheelchair”, with the corrosive label and arrows up");
    } else {
      add("Disconnect the battery and cover the terminals.");
      add("Keep the chair upright the whole time: loading, in the hold and coming off.");
    }
    out.captain = "Wheelchair with a wet battery on board. Tell the captain where the battery is before departure.";
    return out;
  }
  if (sheet.battery === "lithium-in") {
    add("Leave the battery in the chair. Check that it is fixed in place, boxed in, and that no bare terminal shows.");
    add("Check that the chair can't start by itself.");
    out.captain = "Wheelchair with a lithium battery on board. Tell the captain where the battery is before departure.";
    return out;
  }
  const { wh, packs } = sheet;
  if (wh === null) out.stop = "Find the watt-hours on the battery first. A battery that comes out goes in the cabin, and it may hold 300 Wh at most.";
  else if (wh > 300) out.stop = `The battery holds ${wh} Wh. One that comes out may hold 300 Wh at most.`;
  else if (packs === 2 && wh > 160) out.stop = `Two batteries may hold 160 Wh each at most. These hold ${wh} Wh each.`;
  else if (packs > 2) out.stop = `Two batteries at most may come out and go in the cabin. This chair has ${packs}.`;
  add(`Take the ${packs > 1 ? `${packs} batteries` : "battery"} out the way the owner shows you, and tape over bare terminals.`, `${packs > 1 ? `${packs} batteries` : "Battery"}, each in its own pouch. It goes in the cabin with the passenger, never in the hold`);
  out.captain = "Lithium battery from a wheelchair in the cabin. Tell the captain where it is before departure.";
  return out;
}

/** Lengths are millimetres, as exact as they were typed, and weights are kilograms everywhere inside. Screens show inches or centimetres. */
export type Size = { l: number; w: number; h: number };

/** "ask" means nobody knows yet. No chair is confirmed that way. */
export const batteries = ["ask", "none", "sealed", "spillable", "lithium-in", "lithium-out"] as const;
export type Battery = (typeof batteries)[number];

/** One thing a pair of hands does. `tool` is what it takes, `bag` is the loose part it leaves behind. */
export type Step = { do: string; tool: string; bag: string };

/** The chair in one state: as ridden, folded, backrest down, parts off. Sizes are of the whole chair in that state. */
export type Shape = { name: string; size: Size; steps: Step[] };

/** How far the owner or the maker lets the chair be turned. Nobody asked yet means no. */
export const turns = ["no", "back", "side"] as const;
export type Turn = (typeof turns)[number];

export const kinds = ["power", "scooter", "folding-power", "manual", "manual-folding"] as const;
export type Kind = (typeof kinds)[number];

export type Sheet = {
  name: string;
  kind: Kind;
  /** With batteries in. Null until someone knows. */
  kg: number | null;
  battery: Battery;
  /** Watt-hours of one lithium pack, and how many packs. */
  wh: number | null;
  packs: number;
  /** The number under the barcode on the maker's label. */
  code: string;
  turn: Turn;
  /** Who said it may be turned: "Owner, by phone" or "Maker's manual, page 38". */
  turnBy: string;
  /** How to switch it off so it can't start by itself. */
  off: string;
  /** Where to hold it, and where never to. */
  hold: string;
  /** First shape is as ridden. Each later one takes more work. */
  shapes: Shape[];
  /** Where the sizes come from. */
  from: string;
  link: string;
  /** Unusual figures that a person said are right, see odd.ts. */
  sure?: string[];
};

export type Door = {
  name: string;
  /** Clear opening. */
  w: number;
  h: number;
  /** Most one piece may weigh at this door, when the airline has a figure. */
  kg: number | null;
  /** How far a piece can go straight in before it meets the far wall. */
  deep: number | null;
  /** Height inside the hold, when it is lower than the door. */
  room: number | null;
  /** Unusual figures that a person said are right, see odd.ts. */
  sure?: string[];
};

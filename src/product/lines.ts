import type { Open } from "./book.ts";
export const when = (at: string) => `${at.slice(0, 16).replace("T", " ")} UTC`;
export const flightLine = (c: Open) => `${c.flight.number}, ${c.flight.origin} to ${c.flight.dest}, ${c.flight.day} ${c.flight.departs}`;

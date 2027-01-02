import { exact } from "@/engine/odd";
import { typed, type Units } from "@/engine/say";
export const show = (mm: number | null, u: Units) => (mm === null ? "" : String(typed(mm, u) ?? Math.round((u === "in" ? mm / 25.4 : mm / 10) * 10) / 10));
export const read = (s: string, u: Units) => { const n = Number(s.replace(",", ".")); return s.trim() && Number.isFinite(n) ? exact(u === "in" ? n * 25.4 : n * 10) : null; };
export const showKg = (kg: number | null, u: Units) => (kg === null ? "" : String(u === "in" ? Math.round(kg * 2.20462) : Math.round(kg * 10) / 10));
export const readKg = (s: string, u: Units) => { const n = Number(s.replace(",", ".")); return s.trim() && Number.isFinite(n) ? Math.round((u === "in" ? n / 2.20462 : n) * 10) / 10 : null; };
export const heavy = (u: Units) => (u === "in" ? "lb" : "kg");

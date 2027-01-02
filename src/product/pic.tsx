import type { Plan } from "../engine/fit.ts";
import { chairSize, doorSize, type Units } from "../engine/say.ts";
import type { Door, Sheet } from "../engine/types.ts";

/* Chairs and doors drawn to scale. One unit is one millimetre. */
const tire = "#071a21", metal = "#e6ecee", dark = "#7f9299", seat = "#ffcf33", pad = "#d9a800";
const R = (p: { x: number; y: number; w: number; h: number; r?: number; f: string }) => <rect x={p.x} y={p.y} width={Math.max(0, p.w)} height={Math.max(0, p.h)} rx={p.r ?? 0} fill={p.f} />;
const Wheel = ({ x, y, r, thin }: { x: number; y: number; r: number; thin?: boolean }) => <><circle cx={x} cy={y} r={r - (thin ? 9 : r * 0.15)} fill={thin ? "none" : metal} stroke={thin ? metal : tire} strokeWidth={thin ? 18 : r * 0.3} />{thin ? <circle cx={x} cy={y} r={r * 0.12} fill={metal} /> : <circle cx={x} cy={y} r={r * 0.22} fill={dark} />}</>;

type View = { w: number; h: number; kind: Sheet["kind"]; folded: boolean };
/** Seen from behind: width by height. */
function Rear({ w, h, kind, folded }: View) {
  const hand = kind.startsWith("manual"), t = w * (hand ? 0.06 : 0.14);
  if (folded) return <>
    <R x={0} y={h * 0.5} w={t} h={h * 0.5} r={t * 0.35} f={tire} /><R x={w - t} y={h * 0.5} w={t} h={h * 0.5} r={t * 0.35} f={tire} />
    <R x={w * 0.17} y={h * 0.52} w={w * 0.66} h={h * 0.32} r={22} f={dark} /><R x={w * 0.24} y={h * 0.59} w={w * 0.52} h={h * 0.05} r={10} f={metal} /><R x={w * 0.24} y={h * 0.7} w={w * 0.52} h={h * 0.05} r={10} f={metal} />
    <R x={w * 0.05} y={h * 0.2} w={24} h={h * 0.36} r={10} f={metal} /><R x={w * 0.95 - 24} y={h * 0.2} w={24} h={h * 0.36} r={10} f={metal} />
    <path d={`M${w * 0.17} ${h * 0.5}V${h * 0.38}Q${w * 0.17} ${h * 0.31} ${w * 0.27} ${h * 0.31}H${w * 0.73}Q${w * 0.83} ${h * 0.31} ${w * 0.83} ${h * 0.38}V${h * 0.5}Z`} fill={pad} />
    <path d={`M${w * 0.12} ${h * 0.29}Q${w * 0.1} ${h * 0.05} ${w * 0.26} ${h * 0.03}Q${w * 0.5} ${-h * 0.03} ${w * 0.74} ${h * 0.03}Q${w * 0.9} ${h * 0.05} ${w * 0.88} ${h * 0.29}Z`} fill={seat} /><path d={`M${w * 0.33} ${h * 0.02}V${h * 0.29}M${w * 0.67} ${h * 0.02}V${h * 0.29}`} stroke={pad} strokeWidth={12} /><circle cx={w * 0.12} cy={h * 0.3} r={w * 0.045} fill={metal} /><circle cx={w * 0.88} cy={h * 0.3} r={w * 0.045} fill={metal} />
  </>;
  if (hand) return <>
    <R x={0} y={h * 0.25} w={t} h={h * 0.75} r={t / 2} f={metal} /><R x={w - t} y={h * 0.25} w={t} h={h * 0.75} r={t / 2} f={metal} />
    <R x={w * 0.2} y={0} w={26} h={h * 0.74} f={metal} /><R x={w * 0.8 - 26} y={0} w={26} h={h * 0.74} f={metal} /><R x={w * 0.17} y={h * 0.07} w={w * 0.66} h={h * 0.4} r={24} f={seat} /><R x={w * 0.14} y={h * 0.52} w={w * 0.72} h={h * 0.07} r={16} f={pad} /><R x={w * 0.05} y={h * 0.61} w={w * 0.9} h={24} f={metal} />
  </>;
  if (kind === "scooter") return <>
    <R x={0} y={h * 0.7} w={t * 1.2} h={h * 0.3} r={18} f={tire} /><R x={w - t * 1.2} y={h * 0.7} w={t * 1.2} h={h * 0.3} r={18} f={tire} /><R x={w * 0.08} y={h * 0.62} w={w * 0.84} h={h * 0.2} r={30} f={dark} /><R x={w * 0.44} y={h * 0.44} w={w * 0.12} h={h * 0.2} f={metal} /><R x={w * 0.2} y={h * 0.42} w={w * 0.6} h={h * 0.08} r={20} f={pad} /><R x={w * 0.22} y={h * 0.04} w={w * 0.56} h={h * 0.38} r={40} f={seat} /><R x={w * 0.02} y={0} w={w * 0.96} h={h * 0.03} r={14} f={metal} />
  </>;
  return <>
    <R x={0} y={h * 0.68} w={t} h={h * 0.32} r={t * 0.35} f={tire} /><R x={w - t} y={h * 0.68} w={t} h={h * 0.32} r={t * 0.35} f={tire} />
    <R x={w * 0.13} y={h * 0.62} w={w * 0.74} h={h * 0.26} r={20} f={dark} /><R x={w * 0.43} y={h * 0.5} w={w * 0.14} h={h * 0.13} f={metal} />
    <R x={w * 0.06} y={h * 0.4} w={w * 0.12} h={h * 0.05} r={14} f={metal} /><R x={w * 0.82} y={h * 0.4} w={w * 0.12} h={h * 0.05} r={14} f={metal} /><R x={w * 0.1} y={h * 0.42} w={20} h={h * 0.12} f={metal} /><R x={w * 0.9 - 20} y={h * 0.42} w={20} h={h * 0.12} f={metal} />
    <R x={w * 0.14} y={h * 0.49} w={w * 0.72} h={h * 0.06} r={20} f={pad} /><R x={w * 0.19} y={h * 0.13} w={w * 0.62} h={h * 0.36} r={46} f={seat} /><R x={w * 0.46} y={h * 0.06} w={w * 0.08} h={h * 0.08} f={metal} /><R x={w * 0.33} y={0} w={w * 0.34} h={h * 0.09} r={26} f={seat} />
  </>;
}
/** Seen from the side, facing right: length by height. */
function Side({ w: l, h, kind, folded }: View) {
  const hand = kind.startsWith("manual");
  if (folded) { const r = Math.min(l * 0.23, h * 0.27); return <><R x={l * 0.1} y={h * 0.5} w={l * 0.7} h={h * 0.28} r={30} f={dark} /><path d={`M${l * 0.72} ${h * 0.52}L${l * 0.86} ${h * 0.86}H${l - 12}`} fill="none" stroke={metal} strokeWidth={28} strokeLinejoin="round" /><R x={l * 0.1} y={h * 0.32} w={l * 0.7} h={h * 0.16} r={34} f={pad} /><path d={`M${l * 0.06} ${h * 0.3}Q0 ${h * 0.06} ${l * 0.12} ${h * 0.04}L${l * 0.7} 0Q${l * 0.86} ${h * 0.02} ${l * 0.84} ${h * 0.2}Q${l * 0.83} ${h * 0.3} ${l * 0.72} ${h * 0.3}Z`} fill={seat} /><circle cx={l * 0.12} cy={h * 0.31} r={l * 0.045} fill={metal} /><Wheel x={r + l * 0.02} y={h - r} r={r} thin={hand} /><Wheel x={l * 0.76} y={h - r * 0.75} r={r * 0.75} /></>; }
  if (hand) { const r = Math.min(l * 0.36, h * 0.4), c = r * 0.28; return <><path d={`M0 ${h * 0.03}h${l * 0.1}V${h * 0.55}H${l * 0.68}L${l * 0.86} ${h * 0.92}H${l}`} fill="none" stroke={metal} strokeWidth={28} /><R x={l * 0.08} y={h * 0.08} w={l * 0.09} h={h * 0.42} r={18} f={seat} /><R x={l * 0.1} y={h * 0.48} w={l * 0.56} h={h * 0.07} r={16} f={pad} /><Wheel x={r + l * 0.02} y={h - r} r={r} thin /><Wheel x={l * 0.76} y={h - c} r={c} /></>; }
  if (kind === "scooter") { const r = Math.min(l * 0.13, h * 0.15); return <><path d={`M${l * 0.12} ${h * 0.78}H${l * 0.78}L${l * 0.88} ${h * 0.62}`} fill="none" stroke={dark} strokeWidth={h * 0.1} strokeLinejoin="round" /><path d={`M${l * 0.88} ${h * 0.8}L${l * 0.74} ${h * 0.03}h${-l * 0.08}`} fill="none" stroke={metal} strokeWidth={34} /><R x={l * 0.22} y={h * 0.46} w={l * 0.05} h={h * 0.26} f={metal} /><R x={l * 0.08} y={h * 0.42} w={l * 0.36} h={h * 0.08} r={20} f={pad} /><R x={l * 0.05} y={h * 0.03} w={l * 0.09} h={h * 0.42} r={26} f={seat} /><Wheel x={r} y={h - r} r={r} /><Wheel x={l - r} y={h - r} r={r} /></>; }
  const r = Math.min(l * 0.18, h * 0.17); return <>
    <R x={l * 0.08} y={h * 0.62} w={l * 0.68} h={h * 0.24} r={26} f={dark} /><R x={l * 0.36} y={h * 0.5} w={l * 0.1} h={h * 0.14} f={metal} /><path d={`M${l * 0.7} ${h * 0.54}L${l * 0.88} ${h * 0.9}H${l - 14}`} fill="none" stroke={metal} strokeWidth={30} strokeLinejoin="round" />
    <R x={l * 0.14} y={h * 0.48} w={l * 0.58} h={h * 0.08} r={24} f={pad} /><R x={l * 0.2} y={h * 0.34} w={l * 0.42} h={h * 0.045} r={14} f={metal} /><R x={l * 0.57} y={h * 0.25} w={20} h={h * 0.1} r={8} f={metal} />
    <R x={l * 0.06} y={h * 0.12} w={l * 0.13} h={h * 0.4} r={34} f={seat} /><R x={l * 0.05} y={0} w={l * 0.12} h={h * 0.09} r={22} f={seat} /><Wheel x={l * 0.1 + r * 0.6} y={h - r} r={r} /><Wheel x={l * 0.72} y={h - r * 0.8} r={r * 0.8} />
  </>;
}
/** Seen from below: width by length. */
function Under({ w, h: l, kind }: View) {
  const t = w * (kind.startsWith("manual") ? 0.06 : 0.14); return <>
    <R x={w * 0.16} y={0} w={w * 0.68} h={l * 0.96} r={40} f={seat} /><R x={w * 0.13} y={l * 0.2} w={w * 0.74} h={l * 0.62} r={26} f={dark} /><R x={w * 0.24} y={l * 0.3} w={w * 0.52} h={l * 0.26} r={16} f={metal} />
    <R x={0} y={l * 0.12} w={t} h={l * 0.32} r={t * 0.3} f={tire} /><R x={w - t} y={l * 0.12} w={t} h={l * 0.32} r={t * 0.3} f={tire} /><R x={w * 0.06} y={l * 0.66} w={t * 0.8} h={l * 0.2} r={t * 0.3} f={tire} /><R x={w * 0.94 - t * 0.8} y={l * 0.66} w={t * 0.8} h={l * 0.2} r={t * 0.3} f={tire} /><R x={w * 0.3} y={l * 0.95} w={w * 0.4} h={l * 0.05} r={10} f={metal} />
  </>;
}
/** The face of the chair that meets the door, in a box of the plan's own size. */
export function Chair({ sheet, plan }: { sheet: Sheet; plan: Plan }) {
  const { across: a, high: h, way, heading } = plan, v = (w: number, hh: number): View => ({ w, h: hh, kind: sheet.kind, folded: plan.shape > 0 });
  if (heading === "straight") return way === "upright" ? <Rear {...v(a, h)} /> : way === "back" ? <Under {...v(a, h)} /> : <g transform={`translate(${a} 0) rotate(90)`}><Rear {...v(h, a)} /></g>;
  return way === "upright" ? <Side {...v(a, h)} /> : way === "back" ? <g transform={`translate(0 ${h}) rotate(-90)`}><Side {...v(h, a)} /></g> : <g transform={`translate(${a} 0) rotate(90)`}><Under {...v(h, a)} /></g>;
}

/** The door of one plane and the chair in front of it, to the same scale. The sill is at y = 0. */
export function Doorway({ sheet, door, plan, fits, units, title, high = 1900, belt = true }: { sheet: Sheet; door: Door; plan: Plan | null; fits: boolean; units: Units; title: string; high?: number; belt?: boolean }) {
  const half = 1450, x = -door.w / 2, cx = plan ? -plan.across / 2 : 0, edge = Math.max(door.w, plan?.across ?? 0) / 2;
  return (
    <svg className="doorway" viewBox={`${-half} ${-high} ${half * 2} ${high + (belt ? 420 : 70)}`} role="img" aria-label={title}>
      {belt && <><path className="belt" d="M-470 0H470L640 420H-640Z" /><path className="belt-lines" d="M-505 85H505M-545 185H545M-590 300H590" /><path className="belt-rail" d="M-470 0L-640 420H-720L-520 0ZM470 0L640 420H720L520 0Z" /></>}
      <rect className="door-rim" style={{ x: x - 46, y: -door.h - 46, width: door.w + 92, height: door.h + 46 }} rx={110} />
      <rect className="door-hole" style={{ x, y: -door.h, width: door.w, height: door.h }} rx={70} />
      <rect className="door-sill" style={{ x: x - 46, width: door.w + 92 }} y={-14} height={30} />
      {plan && <g className="chair-at" style={{ transform: `translate(${cx}px, ${-plan.high}px)` }}><Chair sheet={sheet} plan={plan} /></g>}
      {plan && !fits && plan.high > door.h && <rect className="over" x={cx - 30} y={-plan.high} width={plan.across + 60} height={plan.high - door.h} />}
      {plan && !fits && plan.across > door.w && [-1, 1].map((s) => <rect key={s} className="over" x={s < 0 ? -plan.across / 2 : door.w / 2} y={-plan.high} width={(plan.across - door.w) / 2} height={plan.high} />)}
      <g className="dim" style={{ transform: `translate(${edge + 130}px, 0)` }}><path d={`M-40 0H40M0 0V${-door.h}M-40 ${-door.h}H40`} /><text x={46} y={-door.h / 2 - 12}>Door</text><text x={46} y={-door.h / 2 + 106}>{doorSize(door.h, units)}</text></g>
      {plan && <g className={`dim${fits ? "" : " bad"}`} style={{ transform: `translate(${-edge - 130}px, 0)` }}><path d={`M-40 0H40M0 0V${-plan.high}M-40 ${-plan.high}H40`} /><text x={-46} y={-plan.high / 2 - 12} textAnchor="end">Chair</text><text x={-46} y={-plan.high / 2 + 106} textAnchor="end">{chairSize(plan.high, units)}</text></g>}
      
    </svg>
  );
}

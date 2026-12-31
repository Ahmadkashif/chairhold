"use client";
import Link from "next/link";
import { useState } from "react";
import { product } from "@config";
const [one, many] = product.plans;
/** One belt loader: more chairs, longer line, and the plan that carries them. */
export function Price() {
  const [n, setN] = useState(120), p = n <= one.limits.chairs ? one : many, each = p.monthly / n;
  return (
    <div className="price-pick">
      <p data-part="field"><label htmlFor="n">Wheelchairs you load in a month: <output htmlFor="n">{n === 1500 ? "1,500" : n}</output></label><input id="n" type="range" min={20} max={1500} step={10} value={n} onChange={(e) => setN(Number(e.target.value))} /></p>
      <div className="price-plans" aria-live="polite">{product.plans.map((x) => <div key={x.id} className={x === p ? "on" : ""}><h2>{x.name}</h2><p className="amount">${x.monthly.toLocaleString("en-US")}<small> a month</small></p><p>{x.limits.chairs.toLocaleString("en-US")} chairs a month, {x.limits.members} people, {x.limits.storageMb / 1000} GB of photos and papers</p>{x === p && <p><strong>${each.toFixed(2)} a chair at your number.</strong></p>}</div>)}</div>
      <p className="acts"><Link className="button" href="/sign-up">Start {product.trialDays} free days</Link><span>{product.trial.limits.chairs} chairs a month, {product.trial.limits.members} people, no card.</span></p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Price } from "@/client/price";
import { product } from "@config";
import { Site } from "@/product/shell";
const [one, many] = product.plans;
export const metadata: Metadata = { title: "Pricing", description: `$${one.monthly} a month for one station and ${one.limits.chairs} chairs. $${many.monthly} for several stations. ${product.trialDays} days free, no card.` };
export default function Page() {
  return (
    <Site wide>
      <section className="pricing"><div className="wrap"><h1>What it costs</h1><Price /></div></section>
      <section className="price-notes"><div className="wrap"><div><h2>What counts as a chair</h2><p>One chair on one trip. Checking it again after a swap, moving it to another flight and reading its record later cost nothing more.</p></div><div><h2>Who has to pay for a seat</h2><p>Nobody on the ramp. Loaders open the card from the tag, with no account. Your plan counts only the people at the desk.</p></div><div><h2>If you stop</h2><p>The plan ends with the month you paid for. You can still open the record and download all of it.</p></div></div></section>
      <section className="owner"><div className="wrap"><h2>You may not need this</h2><div><p>If you load a few chairs a month on one type of plane, a measured drawing of the door on the wall and a phone call to the owner will do the job.</p><p>If your airline already has its own tool that knows the plane after a swap, use that. More than {many.limits.chairs.toLocaleString("en-US")} chairs a month? <Link href="/contact">Write to us</Link> with the number.</p></div></div></section>
    </Site>
  );
}

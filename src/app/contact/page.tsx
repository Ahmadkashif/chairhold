import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/client/contact";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Contact", description: "Write to Chairhold with a question, or tell us about a door or a chair we have wrong." };
export default function Page() {
  return (
    <Site><div className="letter"><div><h1>Write to us</h1><p className="lead">A question, a plane we don&apos;t have, or a figure that is wrong.</p><ContactForm /></div>
      <aside><h2>If a size is wrong</h2><p>Tell us the chair or the plane, the figure you measured, and where on the door or the chair you held the tape.</p><p>A link to the maker&apos;s own sheet helps most.</p><p>Leave out passengers&apos; names and booking codes.</p><p>If your own chair was damaged on a flight, the airline has to deal with it. Ask at the airport for its Complaints Resolution Official. <Link href="/help#passenger">What to ask for</Link></p></aside></div></Site>
  );
}

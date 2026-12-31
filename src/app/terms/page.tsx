// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Terms", description: "The terms for using Chairhold." };
export default function Page() {
  return (
    <Site text><h1>Terms</h1>
      <h2>What Chairhold is</h2><p>A tool that compares a wheelchair&apos;s sizes with a cargo door&apos;s sizes, lists the steps for loading it and keeps a record. It is not part of any airline, airport, regulator or chair maker.</p>
      <h2>What you check</h2><p>You check each plane&apos;s doors against your fleet&apos;s own figures. You check each chair&apos;s sizes, weight and battery. A named person confirms every plan before a chair is loaded.</p>
      <h2>Whose procedures come first</h2><p>Your airline&apos;s loading manual, its dangerous goods procedures and the captain&apos;s decision come before anything written here. Weight and balance, floor loads and tie-down are worked out in your own systems, not in Chairhold.</p>
      <h2>Passengers&apos; rights</h2><p>Using Chairhold does not by itself meet a duty under any law. You stay responsible for the notices you give and the promises you make.</p>
      <h2>Your data</h2><p>It stays yours. Tell passengers that you keep it. You can download or delete it at any time.</p>
      <h2>Paying and stopping</h2><p>Plans are paid monthly in advance. You can stop on any day, and the plan ends with the month you paid for.</p>
      <h2>Fair use</h2><p>Don&apos;t try to break in, overload the service, or write a step in the record that nobody did.</p>
      <h2>Our responsibility</h2><p>We work to keep the figures and the sums right, and we correct a mistake when you tell us. We don&apos;t see the chair or the plane, so we can&apos;t promise that a chair will fit or arrive unharmed. Nothing here limits rights that the law does not let anyone limit.</p></Site>
  );
}

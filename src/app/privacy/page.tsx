// DRAFT. A lawyer must check this page before launch. See STATUS.md.
import type { Metadata } from "next";
import Link from "next/link";
import { Site } from "@/product/shell";
export const metadata: Metadata = { title: "Privacy", description: "What Chairhold keeps about passengers' chairs and airline staff, why, and how to download or delete it." };
export default function Page() {
  return (
    <Site text><h1>Privacy</h1>
      <h2>What we keep</h2><p>For staff: name, email and a scrambled form of the password. For each trip: the flight, the chair, its battery, the booking code or initials the station typed, the owner&apos;s own directions, photos, and who did which step and when. A log of who changed what. The network address and browser type of each sign-in.</p>
      <h2>It can say something about a person&apos;s health</h2><p>That somebody uses a wheelchair is sensitive. So we ask for a booking code or initials and never for a full name, a diagnosis or a doctor&apos;s letter. Stations should not write them in the notes.</p>
      <h2>What we do with it</h2><p>We use it to run Chairhold for that station, and for nothing else. We don&apos;t sell it, show ads or train models on it.</p>
      <h2>Photos of labels</h2><p>The words on a label are read by a program inside your own browser. When staff add a chair, the photo is also saved with it. When a passenger uses the link, the photo stays on their phone.</p>
      <h2>Who else sees it</h2><p>People the station invites. Anyone with a chair&apos;s card link sees that chair, its flight, its photos and the owner&apos;s directions, but not the booking code. If the station pays, Stripe handles the card and we never see the number. Our email provider sends messages. Our hosting company stores the data.</p>
      <h2>Passengers</h2><p>The airline or handler decides what to write down and answers your questions about it. Ask them to correct or delete it. You can also <Link href="/contact">write to us</Link>.</p>
      <h2>How long</h2><p>Until the station deletes it. Sample stations go after 24 hours. Deleting a station deletes its chairs, photos, files and history at once. Copies in backups go when those backups expire.</p>
      <h2>Your choices</h2><p>Download everything from the Station page. Download or delete your own account from the Account page.</p>
      <h2>Cookies</h2><p>One cookie keeps you signed in. The loader&apos;s card remembers your name and your ticks on your own phone. There are no tracking cookies.</p></Site>
  );
}

import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Ramp } from "@/client/ramp";
import { CardPic, MailPic, RecordPic } from "@/product/home-pics";
import { Site } from "@/product/shell";

export default function Home() {
  return (
    <Site wide>
      <section className="hull"><div className="wrap hull-in">
        <div className="hull-words">
          <h1>Will this wheelchair go through that door?</h1>
          <p>Chairhold knows the chair, the plane and the cargo door. When the plane is swapped, it checks again and tells the ramp what to fold, tip or leave.</p>
          <p className="acts"><Do path="/api/sample" then="/app">Try a sample station</Do><Link className="button plain" href="/sign-up">Create account</Link></p>
        </div>
        <Ramp />
      </div></section>
      <section className="swap"><div className="wrap">
        <div><h2>The gate finds out at boarding. The ramp finds out at the door.</h2><p>A chair is measured and planned for one plane. An hour before departure the airline sends another. The chair is 46 inches tall and the new door is 35, and the person holding it has a few minutes and no manual.</p><p>Chairhold takes the old plan back the moment the plane changes and writes to everyone at the station. Nobody can mark the chair as loaded until a person has confirmed the new plan.</p></div>
        <MailPic />
      </div></section>
      <section className="loader"><div className="wrap">
        <CardPic />
        <div><h2>One card, one thumb, gloves on</h2><p>The tag on the chair carries a square. Scan it with any phone. There is no app and no password.</p>
          <dl><div><dt>Weight first</dt><dd>So nobody starts lifting a 388 lb chair with two people.</dd></div><div><dt>Then the battery</dt><dd>What to switch off, what stays in and what goes up to the cabin.</dd></div><div><dt>Then the hands</dt><dd>What folds, what comes off, which tool, and what goes in the bag.</dd></div><div><dt>At the other end</dt><dd>The same square shows how it goes back together, in the right order.</dd></div></dl></div>
      </div></section>
      <section className="owner"><div className="wrap">
        <h2>The person who uses the chair knows it best</h2>
        <div><p>Send the passenger a link. They fill in the sizes, the battery, where to hold it and whether it may ever be tipped. A photo of the label fills in what it can, inside their own browser.</p><p>If nobody has said the chair may be tipped, Chairhold will not suggest it.</p></div>
      </div></section>
      <section className="proof"><div className="wrap">
        <div><h2>A record you can hand over</h2><p>Who gave the notice, who confirmed the plan, when it was loaded, when the passenger was told, and how it came back. It is written as the work is done, with a name and a time on every line.</p><p>If a chair is damaged, the written notice for the passenger is ready to print, with your own claim desk and complaints official on it.</p><p><Link href="/how-it-works">See the whole trip of one chair</Link></p></div>
        <RecordPic />
      </div></section>
      <section className="close"><div className="wrap"><h2>Put today&apos;s flights in and see which chairs are in trouble</h2><p className="acts"><Do path="/api/sample" then="/app">Try a sample station</Do><Link href="/pricing">See what it costs</Link></p></div></section>
    </Site>
  );
}

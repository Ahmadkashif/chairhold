import { expect, type Page, test } from "@playwright/test";
import { pdfText } from "../api/pdf-text";
import { checkPage as check, lastMail, linkIn, newEmail, openMenu, password, quietLink, signIn, signUp } from "./helpers";

/** Next.js swaps the title element while a page refreshes, so wait for the title to be back. */
const checkPage = async (page: Page) => { await expect(page).toHaveTitle(page.url().includes("/s/") ? "For this flight" : page.url().endsWith("/no-such-page") ? "Page not found" : /Chairhold/); await check(page); };
const today = new Date().toLocaleDateString("en-CA"); // the day where the browser is
const list = (plane: string, tail: string) => `flight,date,from,to,departs,aircraft,tail\nZZ 412,${today},PIT,ORD,23:35,${plane},${tail}\nZZ 418,${today},PIT,ORD,23:50,B738,N902ZZ`;
const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });
async function paste(page: Page, text: string) { await page.goto("/app/flights"); await page.getByLabel("Paste the list").fill(text); await page.getByRole("button", { name: "Read the list" }).click(); }
const paper = async (page: Page, name: string) => { const r = await page.request.get((await page.getByRole("link", { name }).getAttribute("href"))!); expect(r.status()).toBe(200); return (await pdfText(await r.body())).replace(/\s+/g, " "); };
const sample = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "Try a sample station" }).first().click(); await page.waitForURL("**/app"); };
const open = async (page: Page, name: string) => { await page.goto("/app"); await page.locator(".board-chairs a", { hasText: name }).first().click(); await page.waitForURL(/\/app\/chairs\/.+/); };
/** No limit is stored for these doors, so the person who confirms ticks that they looked it up. */
async function confirm(page: Page, name = "Confirm this plan") { await expect(page.locator(".fit-say")).toContainText("Weight was not compared"); await page.getByRole("checkbox", { name: /I looked it up: the .* door takes/ }).check(); await page.getByRole("button", { name }).click(); }
async function tickAll(page: Page) { const b = page.locator(".steps input"); for (let i = 0; i < await b.count(); i++) await b.nth(i).check(); }

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

test("from sign-up to a chair that comes back, with a swap on the way, then invite, reset, export and delete", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const errors: string[] = [], outside: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1:|blob:http:\/\/127\.0\.0\.1:|data:)/.test(r.url())) outside.push(r.url()); });
  const email = await signUp(page, "Owner", "Pittsburgh ramp");
  await expect(page.getByText("No flights on this day")).toBeVisible();
  await checkPage(page);

  // The flight list brings the planes. Somebody checks the doors once.
  await paste(page, list("B738", "N901ZZ"));
  await expect(page.getByText("2 new, 0 with another plane")).toBeVisible();
  await page.goto("/app/planes"); await checkPage(page);
  await page.getByRole("button", { name: "These sizes are right for our planes" }).click();
  await expect(page.getByText(/Doors checked by Owner/)).toBeVisible();

  // A chair from a photo of its label. The words are read in the browser.
  await page.goto("/app/chairs/new"); await checkPage(page);
  await page.getByLabel("Booking code or initials").fill("Q8JDL6");
  await page.getByLabel("Or take a photo of the label").setInputFiles("public/sample-label.jpg");
  await expect(page.getByText("Compare with the photo:")).toBeVisible({ timeout: 90_000 });
  await expect(page.locator(".label-got")).toContainText("69 lb (31.5 kg)"); await expect(page.locator(".label-got")).toContainText("240 Wh");
  await checkPage(page);
  await page.getByRole("button", { name: "These are right, use them" }).click();
  await expect(page.getByLabel("Weight with batteries, lb")).toHaveValue("69");
  await expect(page.getByLabel("Watt-hours on one battery, Wh")).toHaveValue("240").catch(async () => { await page.getByLabel("Kind of battery").selectOption("Lithium battery, comes out"); await expect(page.getByLabel("Watt-hours on one battery, Wh")).toHaveValue("240"); });
  await page.getByLabel("Maker and model").fill("Glide 3");
  await page.getByLabel("Length, in").fill("36"); await page.getByLabel("Width, in").fill("24"); await page.getByLabel("Height, in").fill("36.5");
  await page.getByRole("button", { name: "It can be made smaller" }).click();
  await page.getByLabel("Length, in").nth(1).fill("34"); await page.getByLabel("Width, in").nth(1).fill("24"); await page.getByLabel("Height, in").nth(1).fill("30.8");
  await page.getByRole("textbox", { name: "Step 1" }).fill("Pull the red loop and fold the seat."); await page.getByLabel("Loose part to bag, if any").fill("Seat cushion");
  await page.getByLabel("The owner's own directions").fill("Lift it by the frame.");
  await checkPage(page);
  await page.getByRole("button", { name: "Add chair" }).click();
  await page.waitForURL(/\/app\/chairs\/(?!new)/);
  const chair = page.url();
  expect(outside).toEqual([]);
  await expect(page.locator(".fit-say")).toContainText("folded, upright, on its wheels");
  await expect(page.locator(".photos li")).toHaveCount(1);

  // A name under the plan, the notice, the tag.
  await confirm(page);
  await expect(heading(page, "Ready to load")).toBeVisible();
  await page.locator(".duties li", { hasText: "Written notice" }).getByRole("button", { name: "Done" }).click();
  await expect(page.locator(".duties li", { hasText: "Written notice" })).toContainText("Owner,");
  await checkPage(page);
  const tag = await paper(page, "Tag for the chair"); expect(tag).toContain("CH-0001"); expect(tag).toContain("69 lb");
  expect(await paper(page, "Notice of rights at check-in")).toContain("Complaints Resolution Official");
  await page.getByRole("button", { name: "Make a link", exact: true }).click();
  const card = await page.locator("[data-part=share] code").first().innerText();

  // The loader's own phone, with no account.
  const ramp = await browser.newContext({ viewport: { width: 360, height: 740 } }), loader = await ramp.newPage();
  await loader.goto(card); await quietLink(ramp.request, card);
  await expect(heading(loader, "Ready to load")).toBeVisible(); await expect(loader.getByText("Bag and tag: Seat cushion")).toBeVisible(); await expect(loader.getByText("Lift it by the frame.")).toBeVisible();
  await expect(loader.getByText("Q8JDL6")).toHaveCount(0);
  await checkPage(loader);
  await loader.locator("form.big").getByLabel("Your name").fill("Kim"); await loader.getByRole("button", { name: "It is on board" }).click();
  await expect(loader.getByText(/steps are not ticked yet/)).toBeVisible();

  // The plane is swapped: the card turns red and the plan is gone.
  await paste(page, list("E75L", "N175ZZ"));
  await expect(page.getByText("0 new, 1 with another plane")).toBeVisible();
  expect(lastMail(email)).toContain("The plane changed from Boeing 737-700, 800, 900 and MAX to Embraer 170 and 175");
  await loader.reload();
  await expect(heading(loader, "Wait. Do not load")).toBeVisible(); await expect(loader.getByRole("button", { name: "It is on board" })).toHaveCount(0);
  await checkPage(loader);
  await page.goto("/app"); await expect(page.getByText("1 chair needs someone now.")).toBeVisible(); await checkPage(page);
  await page.goto(chair); await expect(page.getByText(/The plane changed from Boeing 737/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm this plan" })).toHaveCount(0);
  await page.getByRole("link", { name: "Check the doors" }).click();
  await page.getByRole("button", { name: "These sizes are right for our planes" }).click();
  await expect(page.getByText(/Doors checked by Owner/)).toHaveCount(2);
  await page.goto(chair); await confirm(page);
  await expect(heading(page, "Ready to load")).toBeVisible();

  // On board, off, and back.
  await loader.reload(); await tickAll(loader);
  const mine = loader.locator("form.big"); await mine.getByLabel("Your name").fill("Kim"); await mine.getByRole("button", { name: "It is on board" }).click();
  await expect(heading(loader, "On board")).toBeVisible(); await checkPage(loader);
  await page.reload(); await page.locator(".duties li", { hasText: "is on board" }).getByRole("button", { name: "Done" }).click();
  await expect(heading(page, "On board, passenger told")).toBeVisible();
  await tickAll(loader); await loader.locator("form.big").getByRole("button", { name: "It is off the plane" }).click();
  await expect(heading(loader, "Off the plane")).toBeVisible(); await expect(loader.getByText("Put back: Seat cushion")).toBeVisible();
  await tickAll(loader); await loader.locator("form.big").getByRole("button", { name: "Back with the passenger" }).click();
  await expect(heading(loader, "Back with the passenger")).toBeVisible();
  await ramp.close();
  await page.reload(); await expect(page.locator(".log")).toContainText("Kim (by link)");
  // Closed: a step is corrected only after someone opens the record, and the history keeps what stood there.
  await expect(page.getByText("This record is closed.")).toBeVisible(); await expect(page.getByRole("button", { name: "Take back the last step" })).toHaveCount(0);
  await page.getByRole("button", { name: "Open the record again" }).click(); await expect(page.locator(".log")).toContainText("Before: Back with the passenger (Kim,"); await checkPage(page);
  await page.getByRole("button", { name: "Back with the passenger" }).click(); await expect(heading(page, "Back with the passenger")).toBeVisible();
  const record = await paper(page, "Record of this chair"); for (const x of ["Glide 3", "Kim", "Plan taken back", "Back with the passenger"]) expect(record).toContain(x);
  await page.goto("/app/record"); await expect(page.getByText("1 chair carried, 0 mishandled.")).toBeVisible(); await expect(page.locator("tbody tr")).toContainText("told it is off"); await checkPage(page);
  const csv = page.waitForEvent("download"); await page.getByRole("link", { name: "Download as CSV" }).click(); expect((await csv).suggestedFilename()).toMatch(/\.csv$/);

  await openMenu(page);
  await page.getByRole("link", { name: "Files" }).click();
  await page.getByLabel("File").setInputFiles({ name: "manual.csv", mimeType: "text/csv", buffer: Buffer.from("chair,height\nGlide 3,30.8\n") });
  await page.getByRole("button", { name: "Upload" }).click();
  const got = page.waitForEvent("download");
  await page.getByRole("link", { name: "manual.csv" }).click();
  expect((await got).suggestedFilename()).toBe("manual.csv");

  // Invite a colleague, who joins from the link in the message.
  const guest = newEmail("guest");
  await openMenu(page);
  await page.getByRole("link", { name: "Station", exact: true }).click(); await checkPage(page);
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Pittsburgh ramp" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(heading(theirs, "Today")).toBeVisible(); await expect(theirs.getByText("ZZ 412")).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByText("Only an owner can change these settings.")).toBeVisible(); await expect(theirs.getByText("An owner can change it.")).toBeVisible();
  await expect(theirs.getByRole("button", { name: "Delete station" })).toHaveCount(0);
  await other.close();

  // Forget the password, reset it from the message, and find the work still there.
  await openMenu(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByText("Back with the passenger")).toBeVisible();
  await page.goto("/app/history"); await expect(page.getByText("Plan taken back").first()).toBeVisible();
  // The zone came from the browser when the workspace was made.
  await page.goto("/app/settings"); const zone = page.getByRole("combobox", { name: "Time zone" }); await expect(zone).toHaveValue(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
  await zone.selectOption("America/Los_Angeles"); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(zone).toHaveValue("America/Los_Angeles");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete station" }).click();
  await page.getByRole("button", { name: "Yes, delete station" }).click();
  await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("the sample fills every screen", async ({ page }) => {
  test.setTimeout(120_000);
  await sample(page);
  await expect(page.getByText("This is a sample station.")).toBeVisible();
  const chairs = await page.locator(".board-chairs a[href^='/app/chairs/']").evaluateAll((l) => l.map((a) => a.getAttribute("href")!));
  expect(chairs.length).toBeGreaterThan(4);
  const flight = (await page.locator(".board-flight h2 a").nth(1).getAttribute("href"))!;
  for (const path of ["/app", ...chairs, flight, "/app/flights", "/app/chairs/new", "/app/planes", "/app/sheets", "/app/record", "/app/files", "/app/history", "/app/settings"]) { await page.goto(path); await checkPage(page); await expect(page.locator(".empty")).toHaveCount(0); }
  await page.goto("/app/files"); await expect(page.getByText("Photo of a chair").first()).toBeVisible();
  await page.goto("/app/sheets"); await page.getByRole("link", { name: /Rascal Ryley/ }).click(); await expect(heading(page, "Rascal Ryley")).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "I checked it" }).click(); await expect(page.getByText(/^Checked by/)).toBeVisible();
  await page.goto("/app/record"); await page.locator("tr", { hasText: "Came back damaged" }).getByRole("link").click(); await expect(heading(page, "Came back damaged")).toBeVisible(); await checkPage(page);
  expect(await paper(page, "Notice after mishandling")).toContain("Sample Air");
});

test("a chair that does not fit moves to a flight that takes it, and a tight one is taped", async ({ page }) => {
  await sample(page); await open(page, "Does not fit");
  await expect(page.locator(".fit-say")).toContainText("Too high by 0.6 in.");
  await page.locator(".flights-else li", { hasText: "ZZ 418" }).getByRole("button", { name: "Move the chair here" }).click();
  await expect(page.locator(".crumb")).toContainText("ZZ 418");
  await confirm(page);
  await expect(heading(page, "Ready to load")).toBeVisible();
  await page.getByRole("button", { name: "Take back the last step" }).click();
  await expect(page.getByRole("button", { name: "Confirm this plan" })).toBeVisible();
  // With a wider margin the same 2.5 in is tight, and someone has to say that they taped it.
  const chair = page.url();
  await page.goto("/app/settings"); await page.getByLabel(/Space to keep over the top and each side, in/).fill("3"); await page.getByRole("button", { name: "Save settings" }).click(); await expect(page.getByText(/^Saved/).first()).toBeVisible();
  await page.goto(chair); await expect(page.locator(".fit-say")).toContainText("Tight through"); await confirm(page, "I taped it, confirm this plan");
  await expect(heading(page, "Ready to load")).toBeVisible();
});

test("the owner's answers replace the guesses, and tipping needs their word", async ({ page, browser }) => {
  await sample(page); await open(page, "Find out what kind of battery");
  await page.getByRole("button", { name: "Use these answers" }).click();
  await expect(page.locator(".facts").first()).toContainText("Sealed battery");
  await page.goto("/app"); await page.locator(".board-chairs a", { hasText: "Permobil M3" }).click(); await page.waitForURL(/\/app\/chairs\/.+/);
  await page.getByRole("button", { name: "Make a link for the passenger" }).click();
  const url = await page.locator("[data-part=share] code").innerText(), at = await browser.newContext({ viewport: { width: 360, height: 740 } }), who = await at.newPage();
  await who.goto(url); await expect(heading(who, "Tell us about your chair")).toBeVisible(); await checkPage(who); await quietLink(at.request, url);
  await who.getByLabel("Centimetres, kilograms").check(); await expect(who.getByLabel("Height, cm").first()).toHaveValue(/^\d+(\.\d)?$/);
  await who.getByLabel("May we tip your chair?").selectOption("May be tipped back or laid on its side");
  await who.getByLabel("Your directions for the people who load it").fill("Lay it on the left side, never the right.");
  await who.getByRole("button", { name: "Send to the airline" }).click();
  await expect(who.getByText("Your answers are with the airline")).toBeVisible();
  await page.reload(); await expect(page.getByText(/Lay it on the left side/)).toBeVisible();
  await page.getByRole("button", { name: "Use these answers" }).click();
  await expect(page.locator(".fit-say")).toContainText("laid on its side"); await expect(page.getByRole("button", { name: /onfirm this plan/ })).toBeVisible();
  await who.reload(); await expect(who.getByText("The airline is using your answers")).toBeVisible(); await at.close();
});

test("sizes that no chair or door has are asked about, on the passenger's phone and at the desk", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await signUp(page); await page.goto("/app/settings"); await page.getByLabel("Show sizes in").selectOption("Centimetres and kilograms"); await page.getByRole("button", { name: "Save settings" }).click(); await expect(page.getByText(/^Saved/).first()).toBeVisible();
  // A door typed in inches where the station measures in centimeters.
  await page.goto("/app/planes"); await page.getByText("Type the door sizes").click(); const form = page.locator("details", { hasText: "Type the door sizes" });
  await form.getByLabel("Name", { exact: true }).fill("Embraer 175"); await form.getByLabel("Clear width, cm").fill("48"); await form.getByLabel("Clear height, cm").fill("35"); await form.getByLabel("Most one piece may weigh, kg").fill("300"); await form.getByRole("button", { name: "Add plane" }).click();
  const ask = page.getByRole("group", { name: "Check these figures" }); await expect(ask).toContainText("The cargo door is 48 x 35 cm here, and we know no cargo door that small. Is this in inches?"); await checkPage(page);
  await ask.getByRole("button", { name: "Yes, read it as inches" }).click(); await expect(form.getByLabel("Clear height, cm")).toHaveValue("88.9"); await expect(ask).toHaveCount(0); await form.getByRole("button", { name: "Add plane" }).click();
  await page.getByRole("button", { name: "These sizes are right for our planes" }).click(); await expect(page.getByText(/Doors checked by/)).toBeVisible();
  await page.goto("/app/flights"); await page.getByLabel("Flight", { exact: true }).fill("ZZ 77"); await page.getByLabel("Departs").fill("23:40"); await page.getByLabel("From", { exact: true }).fill("PIT"); await page.getByLabel("To", { exact: true }).fill("BOS"); await page.getByRole("button", { name: "Add flight" }).click(); await expect(page.getByText("ZZ 77").first()).toBeVisible();
  // The chair of the report: 42 x 25 x 46 in, typed as centimeters.
  await page.goto("/app/chairs/new"); await page.getByLabel("Maker and model").fill("Joan's chair"); await page.getByLabel("Weight with batteries, kg").fill("90"); await page.getByLabel("Kind of battery").selectOption("Sealed battery (gel or AGM)");
  for (const [k, v] of [["Length", "42"], ["Width", "25"], ["Height", "46"]]) await page.getByLabel(`${k}, cm`).fill(v);
  await page.getByRole("button", { name: "Add chair" }).click(); await expect(ask).toContainText("“As ridden” is 42 x 25 x 46 cm here"); await expect(ask).toContainText("Is this in inches?"); await checkPage(page);
  // Someone insists, and the passenger then corrects it.
  await ask.getByRole("button", { name: "No, it is right as it is" }).click(); await page.getByRole("button", { name: "Add chair" }).click(); await page.waitForURL(/\/app\/chairs\/(?!new)/); await expect(page.locator(".fit-say")).toContainText("Fits through the cargo door");
  await page.getByRole("button", { name: "Make a link for the passenger" }).click(); const url = await page.locator("[data-part=share] code").innerText(), at = await browser.newContext({ viewport: { width: 360, height: 740 } }), who = await at.newPage();
  await who.goto(url); await who.getByLabel("Height, cm").fill("45"); await who.getByRole("button", { name: "Send to the airline" }).click();
  const theirs = who.getByRole("group", { name: "Check these figures" }); await expect(theirs).toContainText("Is this in inches?"); await checkPage(who);
  await theirs.getByRole("button", { name: "Yes, read it as inches" }).click(); await expect(who.getByLabel("Height, cm")).toHaveValue("114.3"); await who.getByRole("button", { name: "Send to the airline" }).click(); await expect(who.getByText("Your answers are with the airline")).toBeVisible(); await at.close();
  await page.reload(); await page.getByRole("button", { name: "Use these answers" }).click();
  await expect(page.locator(".fit-say")).toHaveText("Does not fit. At best it is 114.3 cm high, and the cargo door is 88.9 cm. Too high by 25.4 cm."); await expect(page.getByRole("button", { name: "Confirm this plan" })).toHaveCount(0); await checkPage(page);
});

test("a loader writes down damage with a photo, and a station changes its settings", async ({ page, browser }) => {
  await sample(page); await open(page, "On board");
  await page.getByRole("button", { name: "Make a link", exact: true }).click();
  const at = await browser.newContext({ viewport: { width: 360, height: 740 } }), l = await at.newPage(); await l.goto(await page.locator("[data-part=share] code").innerText());
  await l.getByText("Something is wrong with it").click(); const f = l.locator("details", { hasText: "Something is wrong with it" });
  await f.getByLabel("Say what you see").fill("The left wheel is bent."); await f.getByLabel("Your name").fill("Kim"); await f.getByRole("button", { name: "Write it down" }).click();
  await expect(l.getByText(/The left wheel is bent\. Written down by Kim/)).toBeVisible();
  await l.getByText(/^Photos/).click(); const g = l.locator("details", { hasText: "Photos (" }); await g.getByLabel("Photo", { exact: true }).setInputFiles("public/sample-label.jpg"); await g.getByLabel("Taken").selectOption("After the flight"); await g.getByLabel("Your name").fill("Kim"); await g.getByRole("button", { name: "Save photo" }).click();
  await expect(l.getByText("Photos (2)")).toBeVisible(); await checkPage(l); await at.close();
  await page.reload(); await expect(page.getByText("The left wheel is bent.").first()).toBeVisible();
  await page.goto("/app/settings"); await page.getByLabel("Show sizes in").selectOption("Centimetres and kilograms"); await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByLabel(/Space to keep over the top and each side, cm/)).toHaveValue("2");
  await page.goto("/app/planes"); await expect(page.getByText("90 cm").first()).toBeVisible();
});

test("the door on the home page answers for each plane and chair", async ({ page }) => {
  await page.goto("/"); const card = page.locator(".ramp-card");
  await expect(card).toContainText("Embraer 175", { timeout: 10_000 }).catch(() => {});
  const planes = page.locator(".ramp-desk fieldset").nth(0).locator("label"), chairs = page.locator(".ramp-desk fieldset").nth(1).locator("label"), said = new Set<string>();
  for (let i = 0; i < await planes.count(); i++) for (let k = 0; k < await chairs.count(); k++) { await planes.nth(i).click(); await chairs.nth(k).click(); const t = await card.innerText(); expect(t).toMatch(/to spare|Too high|Too wide/); said.add(t); }
  expect(said.size).toBeGreaterThan(5);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Pricing" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/pricing");
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(120_000);
  for (const path of ["/", "/how-it-works", "/method", "/pricing", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await checkPage(page); }
  await page.goto("/pricing"); await page.getByLabel(/Wheelchairs you load/).fill("600"); await expect(page.locator(".price-plans .on")).toContainText("$2.08 a chair");
  await signUp(page);
  for (const path of ["/app", "/app/flights", "/app/chairs/new", "/app/planes", "/app/sheets", "/app/record", "/app/files", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});

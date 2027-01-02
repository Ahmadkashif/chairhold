# Status

Chairhold, first version. Checked January 2, 2027. Port 5214.

## Tests
- Unit and API: 234 passed, 17 files.
- Browser: 20 passed, 10 journeys on laptop and phone.
- `npm audit`: 0 known problems.

## Acceptance criteria
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Sign-up to a chair handed back, without help | Met | `tests/e2e/journey.spec.ts`, laptop and 360 px |
| 2 | A swap takes back the plan, tells the station, turns the card red | Met | Browser journey, with the message read from the outbox |
| 3 | The fit is right for every chair and plane | Met for published sizes | `tests/unit/fit.test.ts`, with a second method on 4,000 random boxes |
| 4 | Less than the station's own space is "tight" and has to be taped, in length too | Met | `fit.test.ts`, `odd.test.ts`, API tests |
| 5 | Tipping only with the owner's or maker's word, never with a battery that can spill | Met | `fit.test.ts`, browser test with a passenger's answer |
| 6 | Steps for every kind of battery, with the public rule | Met | Unit tests, one for each kind |
| 7 | Every plane type answers and shows its source | Met | `fit.test.ts`, Planes page |
| 8 | Labels are read in the browser and accepted by a person | Met on made-up labels | Browser journey reads one and records every address called: none outside |
| 9 | The loader's card works with no account and hides the booking code | Met | Browser journey on a 360 px phone |
| 10 | Passenger answers from a link, staff decide | Met | Browser test |
| 11 | Tag, notices and record have the right words | Met | PDF text is read in API and browser tests |
| 12 | The same day sent twice doubles nothing | Met | API tests for the pasted list and the key |
| 13 | Isolation for every address with an id | Met | `tests/api/isolation.test.ts` |
| 14 | The count beside the simple way, and its limits | Met | `npm run measure`, `README.md`, the method page |
| 15 | axe WCAG 2.1 AA at 360 and 1280 px, no outside key | Met | Browser tests visit every page. All tests run without keys |
| 16 | Sizes that no chair or door has are asked about before any plan, in every form | Met | `tests/unit/odd.test.ts`, `tests/api/odd.test.ts`, browser journey on the passenger's page, the chair form and the plane form |
| 17 | A plan says when weight was not compared, and confirming it needs a tick | Met | `odd.test.ts`, browser journey |

## Check before launch
- **A ramp lead and a wheelchair user** go through the card beside a real chair and a real door.
- **A dangerous goods trainer** reads the battery steps in `src/engine/battery.ts` against the airline's own procedure.
- **The door figures.** They come from public papers, and for seven planes two papers disagree. The app makes each station check its own.

## Not proven
- A weight typed in the wrong unit is noticed only when no chair of that kind weighs that much. 176 kg typed as 176 lb is not.
- Chairs saved before January 2, 2027 keep sizes rounded to a whole millimeter until someone types them again.
- No chair was loaded with it. The count is a sum from published sizes.
- Real labels were not tested. We made up 40.
- Doors only. A turn inside the hold, a sloping wall or bags in the way are not in the sum, unless the station types a lower height for the hold.
- No flight system was connected. The address for flights is tested with made-up lists.
- Weight and balance, floor loads and tie-down are left to the airline.
- Stripe: the tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried. A swap alert is an email, not a text message.
- No airline, handler or passenger has used it.

## Rules that change
In the United States the regulator will not enforce some newer parts of 14 CFR part 382 before April 30, 2027. The notices follow the rule as written. Look again before that date.

## Needs a lawyer
- `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` are drafts and say so in the code.
- The two printed notices of rights.
- Responsibility when a chair is damaged after a plan was confirmed.

## The owner must supply
Web address, mail server, contact address, Stripe keys and two prices ($390 and $1,250 a month), a lawyer's review, a trademark search for the name, and the checks above.

## Sample station
Every screen has something in it, and the airline, flights, bookings and damage are made up. Two real chair models appear with the sizes their makers publish.

## Speed
Lighthouse on the production build, on one computer very busy with other work.
- Desktop, one run each: 100 for performance on five pages.
- Phone setting, middle of three runs: home 98, how it works 97, help 95, pricing 99, method 100. The lowest single run was 90, on the help page.
- Accessibility, best practices and search: 100 on each page.
- The home page is about 240 KB on a phone with fonts and scripts, and has no photographs. Reading a label downloads the reader (several MB) the first time, only when someone picks a photo.

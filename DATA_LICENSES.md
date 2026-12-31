# Data, fonts and code we use

## In this repository
| What | Where | Licence | Words of the licence |
|---|---|---|---|
| Cargo door sizes, a short table of figures with a link to each source | `src/engine/doors.ts` | Facts typed in by us, no text or drawing copied | |
| Chair sizes and weights, a short table with a link to each maker's paper | `src/engine/chairs.ts` | Facts typed in by us. The steps are in our own words | openFDA data, where a figure comes from there: "public domain" under CC0 1.0 |
| Battery steps | `src/engine/battery.ts` | Our own words, from 49 CFR 175.10 and 14 CFR part 382 | Works of the United States government have no copyright there (17 USC 105) |
| Stations, flights, bookings, labels and damage in samples, tests and pictures | `src/product/seed.ts`, `measure/labels.py`, `public/sample-label.jpg`, `tests/` | Made up for this product | |
| B612 font | `public/fonts/`, cut down to the letters we use | SIL Open Font License 1.1 | "The OFL allows the licensed fonts to be used, studied, modified and redistributed freely as long as they are not sold by themselves." Full text in `public/fonts/OFL.txt` |
| Drawings and logo | `src/`, `brand/` | Drawn for this product | |

## Downloaded when you install
**Tesseract** reads the labels, inside the visitor's browser. The program (`tesseract.js`, `tesseract.js-core`) and the English language data are under Apache-2.0: "a perpetual, worldwide, non-exclusive, no-charge, royalty-free, irrevocable copyright license". The npm package that carries the language data is marked MIT. `tools/scan-files.mjs` copies them to `public/scan`, so that nothing is fetched from another address.

**Code packages.** Next.js, React, better-auth, better-sqlite3, pdf-lib, qrcode-generator, fflate, nodemailer, stripe, zod and what they need. Licences are MIT, Apache-2.0, ISC, BSD, 0BSD, MIT-0, MPL-2.0 (lightningcss), LGPL-3.0-or-later (the libvips library inside sharp, used unchanged) and CC-BY-4.0 (caniuse-lite data). No package is limited to non-commercial use.

## Read, and not copied
- **Airbus and Embraer airport planning papers** do not allow reuse, so no figure here comes from them. A station types its own fleet's figures.
- **The IATA dangerous goods book** is sold under a licence. Nothing from it is here. The card shows the public rule and says that the airline's own procedure comes first.
- **Makers' manuals.** We link to them. We typed in sizes and weights only.

Names of chairs, planes and makers belong to their owners. Chairhold has no tie to any of them.

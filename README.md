# Chairhold

Chairhold tells an airline station if a wheelchair goes through the cargo door of today's plane, and checks again when the plane is swapped. The loader scans a tag and gets one screen: weight, battery, which way up, which door, what to fold and what to bag. Every step goes on record with a name. It doesn't know which plane is coming until your flight system or a pasted list says so, and it doesn't work out weight and balance.

![A chair after a swap](docs/screenshots/swap.png)

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5214
```

The database is made on first start. "Try a sample station" on the home page opens a made-up station without an account. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `SMTP_URL` | Messages, swap alerts included, stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Contact page messages go to the outbox |

### Send flights from your own system
Make a key on the Station page and send the day's flights as often as you like. A flight with another plane is a swap.

```sh
curl -X POST https://your-address/api/feed -H "Authorization: Bearer ch_..." -H "Content-Type: application/json" \
  -d '{"flights":[{"number":"ZZ 412","day":"2027-02-03","from":"PIT","to":"ORD","departs":"14:35","aircraft":"E75L","tail":"N175ZZ"}]}'
```

## Tests
```sh
npm run typecheck
npm test                       # fit, battery steps, labels, PDFs, API, isolation between stations
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
npm run measure                # the count below
```

## Does it work?
Most desks compare how tall the chair stands with the door. We did that for 23 chairs and 18 planes from published sizes, and then let Chairhold try every folded shape in every door.

| 414 pairs of chair and plane | Chairhold | Standing height only |
|---|---|---|
| Says it goes through | 385 | 245 |
| Turned away though a folded shape fits | 0 | 140 |

**What this does not prove.** It is a count from published sizes. No public record says which chairs were really loaded into which hold. The chairs are ones whose makers print a folded size, so the difference is as large as it gets. Chairhold and a slower second method gave the same answer on 4,000 random boxes, which shows that the sum is right, not that the sizes are.

**The sizes matter more than the sum.** For seven planes, two public papers print different door heights. In 161 pairs the answer changes 44 times with the paper you open. So a person at the station has to check each plane's doors once, and no plan can be confirmed before that.

**Labels.** On 40 made-up label photos: all 100 values right on the 20 clean ones. On the 20 tilted, dim or blurred ones, 68 of 100 right, 30 left empty and 2 weights wrong. Every value is an offer that a person compares with the photo. Real labels were not tested.

## Where things are
| Folder | What |
|---|---|
| `src/engine` | Fit, battery steps, doors, chairs, label words. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Screens and API |
| `src/server` | Accounts, stations, plans, mail, files |
| `migrations` | Database changes, run on start |
| `measure` | The count and the label test |
| `brand` | Logo and colours |

To add a plane type or a chair, add a row with its source link to `src/engine/doors.ts` or `src/engine/chairs.ts`.

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.

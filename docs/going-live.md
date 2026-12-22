# Going live

One free Cloudflare Worker serves the website, the API and the scheduled jobs from one address. The owner's login cookie needs the site and API to share an address, so this replaces the separate Cloudflare Pages site.

## Cost

- Worker, database and scheduled jobs: free, up to 100,000 requests a day.
- Photo storage (R2): free up to 10 GB a month. Cloudflare asks you to go through a checkout to turn it on, and may ask for a card.
- Address: `mbo.<your-account>.workers.dev` is free. Your own domain name costs money every year.

## Before you start

- Get the owner's OK, and use the owner's Cloudflare account if he should own the site.
- Get his real PayID, dishes, prices, deposit %, lead time, pickup and delivery details.

## First launch

Run these from the project folder in PowerShell.

1. Sign in: `npx cf auth login`
2. In the Cloudflare dashboard, open R2 and finish the checkout.
3. Create the storage: `npx cf r2 buckets create --name mbo-files`
4. Create the database: `npx cf d1 create --name mbo --primary-location-hint oc`
5. Copy the new database id. Replace `3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b` with it in `api/cloudflare.config.ts`, `api/package.json` and `api/scripts/database.ts`.
6. Create the tables: `npm.cmd run live:migrate -w api`
7. Add the starting settings and prices, once only: `npm.cmd run live:setup -w api`
8. Create the owner login: `npm.cmd run live:owner -w api`
9. Publish: `npm.cmd run release`

Never run `db:seed` or `seed.sql` on the live database, because it holds sample customers.

The new id also gives your computer a new empty local database. Run `db:migrate`, `db:seed` and `owner:password` again to fill it.

## Check before sharing the link

- Sign in at `/admin/login` a few times. The free plan allows 10 ms of processor time per request and password checks are heavy. If sign in fails with error 1102, stop and fix that first.
- Change the password once in Settings, which does the password work twice.
- Fill in Menu and prices, Settings and the weekly menu. No [square brackets] should be left on the site.
- Send $1 to the PayID to check the name and number.
- Make one test booking and one test drop order on a phone, take both through to paid, then cancel them.
- Upload one food photo and one receipt screenshot.

## Publishing a change

1. If there is a new file in `api/migrations`, run a backup, then `npm.cmd run live:migrate -w api`
2. `npm.cmd run release`

## Backups

- Automatic: Cloudflare can rewind the database to any minute in the last 7 days, on the free plan.
- Weekly by hand: `npm.cmd run live:backup -w api` saves one file in `api/backups`. Git ignores it. It holds customer names and numbers, so keep it somewhere private and delete old copies.
- Food photos and receipt screenshots are not in the backup. Keep the original food photos.

Rewind the database, which undoes everything after that time:

`npx cf d1 time-travel restore <database-id> --timestamp 2027-01-31T09:00:00Z`

Restore a saved file into a new database: do steps 4 to 6, then run this in the `api` folder, then step 8.

`npx cf d1 migrations apply <database-id> --dir backups --pattern backups/<file>.sql`

## Still to decide

- How long to keep receipt screenshots. In the `mbo-files` bucket settings, add a lifecycle rule that deletes `receipts/` after [90 days].
- Whether to buy a domain name.

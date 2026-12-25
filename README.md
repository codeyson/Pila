# PilaPilot

A virtual queue for small businesses. Customers scan a QR code, get a number, and can leave the line; PilaPilot tells them when it's almost their turn. See `CONTEXT.md` for the domain language and [issue #1](https://github.com/codeyson/Pila/issues/1) for the spec.

## Run it locally

1. `npm install`
2. Create a free Supabase project, copy `.env.example` to `.env.local`, and fill in `DATABASE_URL` (Transaction pooler connection string).
3. `npm run db:migrate` to create the tables.
4. `npm run create-business -- kuya-barbers "Kuya's Barbershop"` prints the join URL, the Staff screen URL and a Staff PIN.
5. `npm run dev`, open the join URL on one phone/window and the Staff screen on another.

Push notifications are optional: run `npm run vapid-keys`, paste the three lines into `.env.local`, and restart. Customers then see "Notify me when the line moves" on their ticket page. (On iPhone, push needs iOS 16.4 or newer and only works after adding the ticket page to the Home Screen; the ticket page tells Customers how. Browsers inside Messenger, Facebook and Instagram have no push, so there it says to open the page in Chrome or Safari.)

Give the shop owner a login with `npm run set-owner -- kuya-barbers owner@example.com "a long password"`; they sign in at `/owner`.

Shops can also sign up on their own at `/signup` (14-day free Trial, SMS off until approved). Set `ADMIN_PASSWORD` to open the Pila team's Admin page at `/admin`, where you Approve businesses (turns SMS on), mark GCash payments (+30 days), reset forgotten Owner passwords and delete businesses. Optionally set `PILA_PAYMENT_NOTE` (e.g. your GCash number) to show Owners how to pay. Businesses made with `create-business` are Approved and never lock.

Demoing to a shop owner? `npm run seed-demo -- demo-barbershop you@example.com "a long password" 123456` makes a demo shop with an invented week of customers and a line right now. Run it again to reset it.

Change a Staff PIN with `npm run set-staff-pin -- kuya-barbers 123456`.

The scripts read `.env.local` automatically (Node 22 or newer).

## Deploying on Vercel

Production deploys run `npm run db:migrate` before `next build` (the `vercel-build` script), so new migrations reach the live database on their own. Preview deploys skip it, so an unmerged branch never changes the live database. If a migration fails, the build fails and the previous version stays live.

`vercel.json` runs the server in Singapore (`sin1`), next to the Supabase database. Keep the two in the same region: a page makes several database trips, one after another.

## Checks

- `npm test` runs the Queue tests against an in-memory Postgres (PGlite). No database setup needed.
- `npm run typecheck` and `npm run lint`.

## SMS alerts

Pila sends the one SMS alert through [Semaphore](https://semaphore.co) (PHP 0.56 per 160-character text, all PH networks). Set `SEMAPHORE_API_KEY` (and optionally `SEMAPHORE_SENDER_NAME`, your approved Sender Name) on Vercel and redeploy. Without a key, SMS is only logged. Only Approved Businesses send SMS, up to each Business's monthly cap (default 300).

# Pila

A virtual queue for small businesses. Customers scan a QR code, get a number, and can leave the line; Pila tells them when it's almost their turn. See `CONTEXT.md` for the domain language and [issue #1](https://github.com/codeyson/Pila/issues/1) for the spec.

## Run it locally

1. `npm install`
2. Create a free Supabase project, copy `.env.example` to `.env.local`, and fill in `DATABASE_URL` (Transaction pooler connection string).
3. `npm run db:migrate` to create the tables.
4. `npm run create-business -- kuya-barbers "Kuya's Barbershop"` prints the join URL, the Staff screen URL and a Staff PIN.
5. `npm run dev`, open the join URL on one phone/window and the Staff screen on another.

Push notifications are optional: run `npm run vapid-keys`, paste the three lines into `.env.local`, and restart. Customers then see "Notify me when the line moves" on their ticket page. (On iPhone, push only works after adding the page to the Home Screen.)

Give the shop owner a login with `npm run set-owner -- kuya-barbers owner@example.com "a long password"`; they sign in at `/owner`.

Change a Staff PIN with `npm run set-staff-pin -- kuya-barbers 123456`.

The scripts read `.env.local` automatically (Node 22 or newer).

## Checks

- `npm test` runs the Queue tests against an in-memory Postgres (PGlite). No database setup needed.
- `npm run typecheck` and `npm run lint`.

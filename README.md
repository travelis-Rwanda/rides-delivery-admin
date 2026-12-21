# Rides Admin

The admin site for Rides Delivery. It covers:

- **Dashboard**: what needs attention, showing only what the signed-in role may see.
- **Registrations**: review shops, restaurants and drivers, then approve them or reject them with a reason. Approving opens the account.
- **Deliveries**: every paid delivery, its progress, money split, proof of delivery and the customer's rating.
- **People**: customers, drivers, and shops and restaurants, each with a profile, activity numbers, and suspend or reactivate (with a reason).
- **Payments**: every Mobile Money payment (deliveries and tips) with filters, a money split, refunds (with a reason), and a CSV download.
- **Payouts**: what each driver has earned, creating a payout, and marking it paid with the transfer reference.
- **Staff and roles**: who can sign in and what they can do (Owner, Reviewer, Support, Finance).
- **Audit log**: a record of who did what and when. Entries are only ever added.

Built with Next.js 16 (App Router, Cache Components), React 19 and Tailwind 4.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. In development, sign in with `admin@rides.test` and `admin123`.

In development, three more demo accounts exist, all with the password `admin123`: `reviewer@rides.test`, `support@rides.test` and `finance@rides.test`. They are never created in production.

For production, copy `.env.example` to `.env.local` and set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET`. Until all three are set, sign-in is switched off. That account is the **owner**. The owner adds everyone else from the Staff page.

## Roles

| Role | Can do |
|---|---|
| Owner | Everything, including staff accounts and the audit log |
| Reviewer | Approve or reject registrations; view deliveries and people (no access to money) |
| Support | Suspend and reactivate customers, drivers and shops; view registrations, deliveries, people and payments |
| Finance | Payments, refunds, CSV export and driver payouts; view deliveries and people |

The role is looked up on every request, so changing someone's role or switching their account off takes effect immediately, even for a session that is already open. Nobody can change their own role or switch themselves off. Five wrong passwords lock that email for 15 minutes.

## Checks

```bash
npm run typecheck   # generates route types, then runs tsc
npm run lint
npm test            # unit tests for the business rules
npm run build
```

## Look and feel

The colours, the Stolzl typeface and the Rides logo come from the mobile app, so both feel like one product. The colour values are in `src/app/globals.css` (light and dark, following the system setting), the fonts in `src/app/fonts`, and the logo in `public/brand`. Links use a slightly deeper blue than the app's blue so they stay easy to read on white.

## This is a preview

There is no backend yet, so the site runs on mock data held in memory. Approving or rejecting a registration lasts until the server restarts.

All data goes through `src/lib/data/api.ts`, which is the only file the backend needs to replace. The shapes in `src/lib/types.ts` match the backend handover document, and the business rules (fare split, review decisions, filters, dashboard numbers) are plain functions in `src/lib`, covered by tests.

Things to replace when the backend arrives:

- **Sign-in.** The cookie in `src/lib/session.ts` only names the person and expires after 8 hours. Their role and whether their account is switched on are read fresh on every request, so access can be removed at once. The wrong-password lockout is kept in memory and resets when the server restarts. A real backend should also add two-step sign-in.
- **Data.** `src/lib/data/store.ts` and `seed.ts`.
- **Prices.** The fee, tax and packaging values in `src/lib/money.ts` are placeholders.
- **Proof photos.** Photos currently stay on the driver's phone, so the delivery page shows a placeholder.

## Working in this repo

`AGENTS.md` applies. This Next.js version has changes from older ones, so read the docs in `node_modules/next/dist/docs/` before writing code. Pages that read the session, the address or the clock must sit inside a Suspense boundary, and every data function checks that an admin is signed in.

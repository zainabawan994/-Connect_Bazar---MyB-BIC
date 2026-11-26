# BazaarLink

**Discover local. Shop local. Grow together.**

A local business collaboration, discovery and referral platform for small shops in Haripur, Pakistan. Shops connect as partners, send customers to each other with a QR code, and every referral and purchase is recorded in both shops' ledgers.

![Landing page](docs/screenshots/01-landing.png)

---

## Problem

In traditional markets, shopkeepers already recommend other shops to their customers: "buy your shoes from Ahmed Shoes next door". But:

- **Nothing is recorded.** A shop has no way to know how many customers it sent or received.
- **No proof, no trust.** Without a record, shops cannot measure the value of a partnership or agree on anything like a commission later.
- **Small shops are hard to discover.** Customers don't know which nearby shops exist, what they sell, their prices or current offers.
- **No simple tools.** Most shopkeepers have no POS system and little time; anything complicated won't be used.
- **Fake or missing reviews.** Customers rarely leave feedback, and shops have no structured way to collect it.

## Solution

BazaarLink keeps the record of the recommendations shops already make.

> *"Aap pehle se sifarish karte hain. BazaarLink us ka hisaab aur saboot rakhta hai."*
> (You already recommend each other. BazaarLink keeps the record and the proof.)

- Every shop gets **its own QR code**. A customer scans it, no app or account needed.
- The customer sees the shop's info, prices and offers, and its **partner shops**.
- Picking a partner gives a **referral code**. At the partner shop, the customer reports the purchase (bill amount optional).
- The receiving shopkeeper **confirms or disputes** it. Both shops see the referral in their **ledger**; the sale amount stays private to the receiving shop.
- An **admin** onboards shops, verifies them and reviews suspicious records.

Scanning a QR alone never counts as a sale. Referral and purchase confirmation are separate events, and a customer report is never auto-upgraded to "verified".

## Main features

**Customer (QR page, works on any phone, no login)**
- Shop profile: location and map link, phone, hours, price list, live offers, reviews
- Partner shops with their best discount
- Referral code (random, single use, valid 7 days, only works at the shop it was issued for)
- Report a purchase: pick the shop that sent you (code optional) and amount (optional)
- Quick review: tap Good / Okay / Poor on 4 questions, stars are worked out from the answers, comment is optional

**Shop portal (login with email + password)**
- Referral ledger: sent, received, confirmed sales, to confirm; confirm or dispute each purchase
- Edit shop details, price list (products and prices), offers with start and expiry dates (expired offers hide automatically)
- Add or remove partner shops
- Printable / downloadable QR code

**Admin portal**
- Add shops and create the shopkeeper's login (email + password)
- Platform overview: shops, shops to verify, partnerships, referral codes, confirmed sales, disputes
- Verify shops, verify or reject referred sales, hide fake or abusive reviews
- Full details of any shop: address, products, partners, offers, referrals with amounts, reviews

**Security**
- Passwords hashed with scrypt; 5 wrong tries lock a login for 10 minutes
- Server-side sessions in an httpOnly cookie
- Every shop action checks that the logged-in shop owns the record; admin pages and actions require the admin session
- All rules (partners only, code expiry, single use, valid amounts, star rating) are checked on the server, not just in the browser

**Business plans** (shown on the landing page): Pilot free for 1 month, Growth Rs 1,000 per month, 6 Months Rs 4,200.

## Screenshots

### Customer (after scanning a shop's QR, on a phone)

| Shop info | Partner shops | Quick review | Report a purchase |
|---|---|---|---|
| ![](docs/screenshots/02-qr-shop.png) | ![](docs/screenshots/03-qr-partners.png) | ![](docs/screenshots/04-review.png) | ![](docs/screenshots/05-purchase.png) |

### Shop portal

| Referral ledger | QR code to print |
|---|---|
| ![](docs/screenshots/07-shop-ledger.png) | ![](docs/screenshots/08-shop-qr.png) |
| **Partner shops** | **Log in** |
| ![](docs/screenshots/09-shop-partners.png) | ![](docs/screenshots/06-login.png) |

### Admin portal

| Overview | Add a shop + login | Full shop details |
|---|---|---|
| ![](docs/screenshots/10-admin-overview.png) | ![](docs/screenshots/11-admin-add-shop.png) | ![](docs/screenshots/12-admin-shop-detail.png) |

## Technology stack

| Part | Technology |
|---|---|
| Frontend + backend | Next.js 15 (App Router, React 19, server actions), TypeScript |
| Styling | Tailwind CSS 4, custom line icons (no icon library) |
| Database | SQLite through Node's built-in `node:sqlite` (Node 22.5+) |
| Auth | scrypt password hashing (`node:crypto`), DB-backed sessions |
| QR codes | `qrcode` |

One app serves all three portals; there is no separate API server.

## Setup

Requirements: **Node.js 22.5 or newer** (for `node:sqlite`) and npm.

```bash
git clone https://github.com/zainabawan994/-Connect_Bazar---MyB-BIC.git
cd -Connect_Bazar---MyB-BIC
npm install
```

Optional `.env.local`:

```
ADMIN_LOGIN=admin            # default: admin
ADMIN_PASSWORD=change-me     # default: admin123 (change this for any real use)
DB_FILE=bazaar.db            # where the SQLite file lives
```

## How to run

```bash
npm run dev -- -p 3020       # development: http://localhost:3020
```

Production:

```bash
npm run build
npm start
```

The database file is created and filled with demo shops on first start. To reset the demo, stop the server, delete `bazaar.db` (and `bazaar.db-wal`, `bazaar.db-shm` if present), and start again.

### Demo logins (test data only)

| Who | Login | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Any demo shop | `<shop>@bazaarlink.test`, e.g. `ahmed-shoes@bazaarlink.test` | `1234` |

### How to demonstrate (about 3 minutes)

1. **Home** `/`: the idea, "Shop local. Grow together.", and the plans.
2. **Customer**: open `/s/ali-garments` (what a customer sees after scanning Ali Garments' QR). Show the three tabs: Shop, Write a review, Partners.
3. **Review**: tap a few answers, the stars fill in by themselves, post it.
4. **Referral**: Partners → Ahmed Shoes → *Get referral code* → fill *Yes, I bought something* with Rs 3,500.
5. **Shop portal**: log in as `ahmed-shoes@bazaarlink.test` / `1234` → Ledger → *Confirm*; the counters update. Log in as `ali-garments@bazaarlink.test`: the referral shows as sent, without the amount.
6. **Admin**: log in as `admin` / `admin123` → *Add shop* with an email and password → open the shop's details → *Verify*. Log out and log in as the new shop.

## Deploying

The data is a SQLite file, so use a host with a **persistent disk** (for example Railway or Render) and set `DB_FILE` to a path on that disk. Serverless hosts like Vercel do not keep files between requests; they would need the database moved to Postgres.

## Not in this MVP (on purpose)

- Partnership request / accept flow (partners are added directly)
- Bill or receipt photo upload, weekly statements, complaints, maps API
- Admin MFA and multiple admin accounts (one admin from env for now); lockout counter is in memory
- Plan limits and billing (plans are shown, not enforced)

## Pilot plan

First pilot in one market area of Haripur: about 15 verified shops, at least 5 active partnerships, around 30 recorded referral sales (20+ confirmed), and checking that a sale can be recorded in 20 to 30 seconds.

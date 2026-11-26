# BazaarLink

**Discover local. Shop local. Grow together.**

Shopkeepers in Haripur already send customers to each other by word of mouth, but nobody keeps a record. BazaarLink turns that into a tracked referral: one QR code per shop, a partner list, a referral code, and a purchase record that lands in both shops' ledgers.

## Screenshots

![Landing page](docs/screenshots/01-landing.png)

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

## Run

```bash
npm install
npm run dev -- -p 3020    # http://localhost:3020
```

Data lives in `bazaar.db` (SQLite, built into Node 22+). It is created and seeded on first start. To reset the demo: stop the server, delete `bazaar.db`, start again.

## Demo logins (test data only)

| Who | Login | PIN / password |
|---|---|---|
| Admin | `admin` | `admin123` (override with `ADMIN_LOGIN` / `ADMIN_PASSWORD` in `.env.local`) |
| Any seeded shop | `<slug>@bazaarlink.test`, e.g. `ahmed-shoes@bazaarlink.test` (its phone also works) | `1234` |

New shops are added only by the admin (Admin → Add shop), who sets the shopkeeper's login email and password. Passwords are hashed (scrypt); 5 wrong tries lock that login for 10 minutes.

## The three portals

| Portal | URL | What it does |
|---|---|---|
| Customer (QR page) | `/s/<shop>` | Shop info + price list + offers, quick review (stars from answers), partner shops |
| Shop portal | `/login` → `/dashboard/<shop>` | Edit details, price list, partners, offers, QR code, referral ledger with confirm / dispute |
| Admin | `/login` → `/admin` | Add shops + shopkeeper logins, platform numbers, verify shops, full shop details, verify / reject referred sales, hide reviews |

## How a referral works

1. Customer scans **Ali Garments'** QR → sees its partner shops.
2. Picks **Ahmed Shoes** → sees offers, gets a code like `BL-SD2RGR` (scanning alone records nothing).
3. Buys at Ahmed Shoes → reports the purchase (code optional, amount optional) → status **Customer-Reported**.
4. Ahmed Shoes confirms → **Both-Confirmed**, or disputes → **Disputed**. Admin can mark **Verified** / **Rejected**.
5. Both shops see it in their ledger; the sale amount is visible only to the receiving shop.

Rules enforced on the server: codes are random and single-use, expire after 7 days, only work at the shop they were issued for, and a referral only exists between partner shops. Expired offers are hidden automatically.

## 3-minute demo script

1. **Home** (`/`): the pitch, "Shop local. Grow together."
2. **Log in as admin** → *Add shop* (set email + password) → log out → **log in as that shopkeeper** → add a partner and a price tag → open the **QR code** tab.
3. **Customer**: open `/s/ali-garments` (Ali Garments' QR page) → three tabs: Shop / Write a review / Partners.
4. **Write a review**: tap answers → stars fill in from them → optional comment → *Post review*.
5. **Partners** → Ahmed Shoes → *Get referral code* → *Yes, I bought something* with Rs 3,500.
6. **Log in as Ahmed Shoes** (`ahmed-shoes@bazaarlink.test` / `1234`) → Ledger: confirm the sale; counters update. Log in as Ali Garments (`ali-garments@bazaarlink.test`): the referral shows as sent, without the amount.
7. **Admin**: overview numbers → shop details (address, products, partners) → verify the new shop.

## Not in the MVP (on purpose)

- Admin MFA and multiple admin accounts (one admin from env for now). Lockout counter is in memory.
- Partnership request/accept flow (partners are added directly).
- Weekly statements, complaints, bill/receipt photo upload, maps API.
- Plans on the landing page (Pilot / Growth / 6 Months) are shown only; limits and billing are not enforced yet.
- Hosting: data is a SQLite file. Deploy on a host with a persistent disk (Railway, Render) and set `DB_FILE` to a path on that disk; Vercel would need Postgres.

## Stack

Next.js 15 (App Router, server actions), Tailwind CSS 4, SQLite (`node:sqlite`, Node 22.5+), `qrcode`.

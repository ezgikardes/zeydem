# Zeydem

[![CI](https://github.com/ezgikardes/zeydem/actions/workflows/ci.yml/badge.svg)](https://github.com/ezgikardes/zeydem/actions/workflows/ci.yml)

## What this is

The online shop of a family farm in Manisa, Türkiye, that sells olive oil and almonds. Today the
farm sells only by phone and WhatsApp to people who already know it; this shop lets a new customer
see the products and prices, fill a cart, order and pay. Live: https://zeydem.vercel.app

![The product list at /urunler: two olive oils and the almonds, with prices](docs/screenshot-products.png)

## Before you start

- **Node.js 22 or newer**, with npm
- **Java 17** (Maven comes with the repo as `./mvnw`)
- **PostgreSQL 16 or newer**, running on `localhost:5432`

Paying needs a free iyzico sandbox account (https://sandbox-merchant.iyzipay.com): its API key
and secret key are under Ayarlar → Firma Ayarları. No money is ever taken. Vercel, Render and
Neon are used only for the live site.

## How to run it

1. Create the database user and the two databases, inside `psql` as the `postgres` user. Choose
   your own password. (On macOS with the EDB installer, `psql` is
   `/Library/PostgreSQL/18/bin/psql`.)

   ```sql
   CREATE ROLE zeydem LOGIN PASSWORD 'choose-a-password';
   CREATE DATABASE zeydem OWNER zeydem;
   CREATE DATABASE zeydem_test OWNER zeydem;
   ```

2. Give the backend the password, the iyzico sandbox keys and the producer's account. The file is
   ignored by git. The producer's password is stored only as a BCrypt hash; this asks for it twice
   and prints the hash, so the password itself is not kept in the shell history:

   ```bash
   htpasswd -nBC 12 "" | tr -d ':\n'; echo
   ```

   ```bash
   cat > backend/.env <<'END'
   DB_PASSWORD=choose-a-password
   IYZICO_API_KEY=sandbox-...
   IYZICO_SECRET_KEY=sandbox-...
   ADMIN_USERNAME=uretici
   ADMIN_PASSWORD_HASH=$2y$12$...
   END
   ```

3. Start the backend. It creates the tables and adds three sample products on its first start.

   ```bash
   cd backend
   ./mvnw spring-boot:run
   ```

4. In a second terminal, tell the frontend where the backend is and start it.

   ```bash
   cd frontend
   echo "BACKEND_URL=http://localhost:8080" > .env.local
   npm install
   npm run dev
   ```

5. Open http://localhost:3000/urunler in the browser.

## How to know it worked

- The backend terminal ends with a line containing `Started ZeydemApplication`.
- http://localhost:8080/products shows the three products as JSON.
- http://localhost:3000/urunler shows three cards: two Natürel Sızma Zeytinyağı (1 L and 5 L) and
  Çiğ Badem, each with a photo and a price.
- Clicking a card opens its page; **Sepete ekle** raises the count in the header, and
  http://localhost:3000/sepet shows the line and the total.
- **Ödemeye geç** on the cart page opens the delivery form and the order summary; leaving a field
  empty or wrong shows its message under it.
- **Siparişi tamamla** opens iyzico's payment page. With the test card `5528790000000008` (any
  future date, CVC `123`) it comes back to **Siparişiniz alındı** with the order number, and the
  cart is empty.
- http://localhost:3000/yonetim/giris logs the producer in with the account of step 2 and opens
  **Siparişler** with the username in the header; a reload keeps the login.
- If the page says **Ürünler şu an yüklenemedi.**, the frontend cannot reach the backend: check that
  step 3 is still running and that `frontend/.env.local` has the right address.
- The tests pass: `./mvnw test` in `backend/` and `npm test` in `frontend/`.

## What it does not do yet

- **The almond page is a placeholder**, and the home page's hero is still the earlier one with a
  new title; products cannot be filtered by kind yet.
- **A payment that fails is handled only in its simplest form.** A refused card stays on iyzico's
  page; no answer or a late answer from iyzico is ZEY-26.
- **The producer can log in, but sees no orders yet,** and a wrong login shows no message (F4 in
  `docs/plan.md`).
- **Stock is not checked:** every product can be added to the cart (ZEY-19).
- **An unknown product address shows the loading error** ("Ürünler şu an yüklenemedi."), not a
  "Ürün bulunamadı" page (ZEY-16).
- **On the live site the first visit after a restart can still wait up to a minute.** An outside
  scheduler pings `GET /health` every 10 minutes so the free backend on Render rarely sleeps
  (decision 009). Meanwhile the **Tekrar dene** button gives no sign that it is waiting.
- `frontend/package.json` asks for Node 26, but the site is developed and run on Node 22.

## Where AI was used

The whole project was built with an AI coding assistant (Claude Code). The working rules it
follows are in [`CLAUDE.md`](CLAUDE.md): spec and contract first, then a failing test, then the
smallest code that passes it. Each decision was offered as options with a recommendation; the
choice stayed with me.

**Most help:** setting up and choosing the tools I had not used before: where the database lives
(PostgreSQL locally, Neon live), how the backend and frontend are deployed (Render, Vercel), and
how CI checks every pull request.

**Where I corrected it, and the rule that came out of it:**

- It sometimes wrote short but tangled code. I asked for plainer code instead, and the rule
  became: if a block needs more than a sentence to explain, it is the wrong solution here.
- It sometimes wrote all the tests and all the code of a spec in one go. To review each step,
  the rule became: one failing test, then the code that makes it pass, each in its own commit.

## Where the decisions live

- Architecture decision records: [`decisions/`](decisions/), for example
  [003 Java backend](decisions/003-java-backend.md), [004 layers](decisions/004-layers.md),
  [005 prices](decisions/005-prices.md), [006 CI](decisions/006-ci.md)
- Feature specs: [product list](docs/features/product-list/spec.md),
  [product detail](docs/features/product-detail/spec.md), [cart](docs/features/cart/spec.md),
  [checkout](docs/features/checkout/spec.md)
- The API contract between frontend and backend: [`contracts/openapi.yaml`](contracts/openapi.yaml)
- The MVP plan: [`docs/plan.md`](docs/plan.md); the live plan is in Jira project `ZEY`

## More

**Stack.** Frontend: Next.js 15, React 19, TypeScript, Jest, on Vercel from `main`; pages are
rendered on the server. Backend: Java 17, Spring Boot, Maven, PostgreSQL, on Render from a
`Dockerfile`, with the live database on Neon. The browser never calls the backend: the Next.js
server does.

**CI.** GitHub Actions (`.github/workflows/ci.yml`) runs lint, type check and tests for the
frontend, and `mvn -B verify` against a throwaway PostgreSQL for the backend, on every push to
`main` and every pull request into it. Merging waits for both.

**Other commands.** `npm run lint` and `npm run build` in `frontend/`; more backend commands and
rules in [`backend/CLAUDE.md`](backend/CLAUDE.md).

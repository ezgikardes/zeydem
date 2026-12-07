# 007 · Keep the backend; the producer edits products in the producer screen

**Status:** Accepted

**Context:** The site is a Next.js frontend on Vercel and a Spring Boot backend with PostgreSQL
on Render. The backend serves the products, takes the orders and checks every iyzico payment.
Today a product or a price can be changed only by a developer, in the database. A project review
suggested a lighter stack: product data in Google Sheets, and Formspree to receive forms. The
concerns behind it are real:
- the farm cannot change its own products and prices;
- the backend costs money to host, and on the free plan it sleeps (the first request after a
  pause waited over 70 seconds);
- three systems is a lot for one small shop.

**Options:**
- **A. Replace the backend:** products in a Google Sheet, orders and messages through Formspree.
- **B. Keep the backend, a Google Sheet as the product source:** the farm edits the sheet, the
  backend reads it on a schedule and writes the products to its database.
- **C. Keep the backend, product editing in the producer screen:** behind the producer login
  (ZEY-28), the producer changes a product's price and details.
- Separately, for a contact form: **Formspree**, or **no form**, only the contact details shown.

**Decision:** C. The backend stays; editing products and prices becomes a producer story
(ZEY-49). No Formspree: the contact section (ZEY-36) shows the phone, WhatsApp and e-mail. If a
form is wanted later, it sends through the e-mail service the order summary brings (ZEY-40).

**Why this option:**
- **Payment needs a server.** A payment counts only after the backend checks it with iyzico using
  the secret key (PENDING → PAID, ZEY-41). A form service cannot check a payment, give an order
  number or tie an order to its payment.
- **Prices come from the server.** The order total is computed from the prices the backend holds;
  a price sent by the browser is ignored (ZEY-25). That rule needs something the customer cannot
  edit.
- **Personal data stays in one place.** Addresses and phone numbers live in our database, not in
  a shared spreadsheet or a third party's form inbox, where one wrong share exposes them.
- **No new service or account.** C adds code, not a dependency; B would add a Google API key and
  a sync job that can fail quietly.
- **Most of the project's engineering is in the backend:** the layers and their checks (ADR 004),
  the contract, the payment integration.

**Evidence:** the order flow already ignores the browser's prices and checks payments server
side (ZEY-25, ZEY-41). The farm has a handful of products, so a form per product is enough; no
bulk editing is needed yet.

**Trade-off accepted:**
- More code: a contract, a backend endpoint and a screen, all behind the login. Until F4 is done,
  prices are still changed by a developer.
- Hosting the backend still costs money; going live needs the paid plan (ZEY-38).
- A spreadsheet is more familiar to the farm than a screen we build.

**Revisit when:** the farm needs to edit many products at once (then B's import fits beside C),
the hosting cost becomes a problem, or a contact form is needed before the e-mail service exists.

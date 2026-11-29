# Checkout

The checkout tickets (ZEY-23 onwards) share this spec; each adds a section. The visitor goes
from the cart to `/odeme`, enters delivery details, and pays. The cart stays in the browser
until the order is placed; the prices shown here are for display only, and the server
calculates the order price (ZEY-25).

# ZEY-23: The customer enters contact and address details and sees the order summary

Issue: #40 · Jira: ZEY-23 · Sketch: `docs/features/design/sketches/05-checkout.png`

The cart page gets an "Ödemeye geç" link to `/odeme`. There the customer fills in a delivery
form and sees an order summary of their cart. Nothing is sent anywhere yet: the
"Siparişi tamamla" button and payment are ZEY-25, field errors are ZEY-24.

## Interface

### The route

`app/(magaza)/odeme/page.tsx`, inside the shop route group, so it gets the same header as the
cart page. `CheckoutPage` renders `CheckoutContents` inside a `main`, the same way `CartPage`
renders `CartContents`. It fetches nothing.

### `DeliveryForm`

`src/components/DeliveryForm.tsx`. No props.

| Label on the page | Input | `autocomplete` |
|---|---|---|
| Ad soyad | text | `name` |
| Telefon | `type="tel"` | `tel` |
| E-posta | `type="email"` | `email` |
| İl | text | `address-level1` |
| İlçe | text | `address-level2` |
| Açık adres | `textarea` | `street-address` |

- **Why `autocomplete`:** the browser can fill in a saved address, and the right keyboard opens
  on a phone (`tel`, `email`).
- **Why E-posta is here:** the order summary will always be sent by email (T3.6), so it is
  required from the start.
- İl and İlçe are free text; there is no province list.
- **The fields keep what is typed themselves** (uncontrolled inputs): nothing in this ticket
  reads the values. ZEY-24 moves them up into the page, as one `DeliveryDetails` object, when
  its field rules need them; ZEY-25 sends that object with the order.
- A `form` with the heading "Teslimat bilgileri" (`h2`), `noValidate` so the browser does not
  show its own bubbles (ZEY-24 shows ours).
- One visible `label` per field, linked to its input by `htmlFor`/`id`.
- From the sketch: Ad soyad, Telefon, E-posta, then İl and İlçe side by side, then Açık adres.
  On a narrow screen İl and İlçe stack.
- No submit button (ZEY-25).

### `OrderSummary`

`src/components/OrderSummary.tsx`. Props: `lines: CartLine[]`. It shows, it does not change.

- The heading "Sipariş özeti" (`h2`).
- A list, one item per line in the cart's order: `"<name> <amount> × <quantity>"` on the left
  (e.g. "Çiğ Badem 500 g × 2", the amount through `formatAmount`), the line total on the right
  (`formatPrice(fromKurus(lineTotal(line)))`).
- Below, "Toplam" and `formatPrice(fromKurus(cartTotal(lines)))`.
- The same helpers as the cart page, so the two pages cannot show different amounts.

### `CheckoutContents`

`src/components/CheckoutContents.tsx`, `"use client"` (it reads the cart).

- A "Siparişi tamamla" heading (`h1`), always.
- **Before the read** (`loaded` is `false`): only the heading, as on the cart page.
- **After the read, empty cart:** "Sepetiniz boş" and a "Sepete dön" link to `/sepet`. No form,
  no summary.
- **After the read, with lines:** `DeliveryForm` and `OrderSummary`, side by side on a wide
  screen (form on the left, as in the sketch), the form first on a narrow one.
- The form values are not saved: a reload empties the form (personal details are not stored in
  the browser).

### `CartContents`: "Ödemeye geç"

Under the total, when the cart has lines: an "Ödemeye geç" link to `/odeme`. It is a link, not a
button, because it goes to another page.

## Preconditions and postconditions

**Before:**
- The cart provider, the saved cart (ZEY-18) and the cart page (ZEY-20) work as before.

**After the cart has been read, on `/odeme` with a non-empty cart:**
- Each of the six fields shows what the customer typed into it.
- The summary has one item per cart line; its line totals and total equal the cart page's.

## Invariants

- The checkout page never talks to the backend and never changes the cart.
- The form values are never written to `localStorage` or anywhere else.
- No price is calculated with a floating-point number (the cart page's rule).

## Failure modes

- **An empty cart** (never filled, or emptied because the record was broken, ZEY-18): the
  empty message and the link back; there is nothing to order.
- **`localStorage` cannot be used:** the page shows the cart held in memory, as on the cart page.
- **The customer reloads:** the form is empty again. This is on purpose (see Invariants).

## Known limits

- **Prices from the record:** like the cart page, the summary shows the prices the lines were
  saved with. The server calculates the order price in ZEY-25.
- **Nothing is checked yet:** any text is accepted in any field until ZEY-24.

## Checks

`CartContents` (inside a `CartProvider`, the cart saved in `localStorage` before rendering):
- **Given** a cart with lines **Then** the page shows an "Ödemeye geç" link to `/odeme`.
- **Given** an empty cart **Then** there is no "Ödemeye geç" link.

`CheckoutContents` (same set-up; the cart: `"450.00"` × 1, `"1950.00"` × 1, almonds
`"320.00"` × 2, as in ZEY-20):
- **Given** the three lines **Then** the page shows the heading "Siparişi tamamla", the sections
  "Teslimat bilgileri" and "Sipariş özeti", and the fields Ad soyad, Telefon, E-posta, İl, İlçe
  and Açık adres, each found by its label.
- **Given** the three lines **When** the customer types into a field (each of the six) **Then**
  that field shows what was typed.
- **Given** the three lines **Then** the summary lists three items, one of them
  "Çiğ Badem 500 g × 2" with `640,00 TL`, and shows "Toplam" with `3.040,00 TL`.
- **Given** an empty cart **Then** the page shows "Sepetiniz boş" and a "Sepete dön" link to
  `/sepet`, and no form fields.

## Must still work

- The ZEY-20, ZEY-21 and ZEY-22 checks on the cart page.
- `npm test`, `npm run lint` and `npm run build` in `frontend/`; the build lists `/odeme`
  next to `/sepet`, `/urunler` and `/urunler/[slug]`.

## Out of scope

The "Siparişi tamamla" button, the card field and payment (ZEY-25); field rules and error
messages (ZEY-24); sending the email (T3.6); keeping the form values; a province list; shipping
cost; the site footer.

# ZEY-24: The customer sees an error message on a missing or wrong field

Issue: #42 · Jira: ZEY-24 · Sketch: `docs/features/design/sketches/05-checkout.png` (Alan hataları)

The ZEY-23 form accepts anything. Here each field gets a rule, and the customer sees a message
under a field as soon as they leave it wrong. The rules are a plain function, so the
"Siparişi tamamla" button in ZEY-25 checks all fields with the same code.

## Interface

### `src/lib/delivery.ts` (no React)

```ts
export type DeliveryDetails = {
  name: string; phone: string; email: string;
  city: string; district: string; address: string;
};
export const EMPTY_DELIVERY: DeliveryDetails; // six empty strings
export type DeliveryErrors = Partial<Record<keyof DeliveryDetails, string>>;
export function deliveryErrors(details: DeliveryDetails): DeliveryErrors;
```

`deliveryErrors` returns one message for each wrong field and nothing for a right one; an empty
object means every field is right. It does not change `details`.

| Field | Rule | Empty | Wrong |
|---|---|---|---|
| `name` | not empty | "Ad soyad gerekli." | – |
| `phone` | spaces, dashes and brackets removed, it is `5xxxxxxxxx`, `05xxxxxxxxx` or `+905xxxxxxxxx` | "Telefon numarası gerekli." | "Telefon numarası 05xx xxx xx xx biçiminde olmalı." |
| `email` | no space inside, one "@", at least one dot after it, text around each | "E-posta gerekli." | "E-posta adresi eksik görünüyor." |
| `city` | not empty | "İl gerekli." | – |
| `district` | not empty | "İlçe gerekli." | – |
| `address` | not empty | "Açık adres gerekli." | – |

- **Empty** means nothing but spaces. Spaces at the start and end are ignored for every rule
  (an address book or a paste often adds one).
- **Why one message for short and long numbers:** "eksik" (missing) is wrong for a number with
  too many digits; the expected shape fits both. Extra digits are not blocked while typing,
  because a cut-off paste would leave a number that looks right but is not.
- **The email rule is loose on purpose:** whether the address exists is only known once an email
  is sent (T3.6); the rule only catches a half-typed address.
- **The values are not cleaned:** the form keeps what the customer typed. Cleaning the number for
  sending is ZEY-25's.

### `CheckoutContents`: the values move up

`CheckoutContents` holds the six values as one `DeliveryDetails` (`useState`, starting from
`EMPTY_DELIVERY`) and passes them to `DeliveryForm`. ZEY-25 sends this object with the order.
The values are still not saved anywhere (ZEY-23 invariant).

### `DeliveryForm`: controlled fields and messages

Props: `details: DeliveryDetails`, `onChange: (details: DeliveryDetails) => void`. Each field
shows its value from `details` and calls `onChange` with that one field changed.

- **Which fields have been left:** `DeliveryForm` remembers each field the customer has left at
  least once (`onBlur`). This is display state, not data, so it stays in the form; ZEY-25 may
  move it up when the button has to show every message at once.
- **Shown message** = the field has been left **and** `deliveryErrors(details)` has a message
  for it. The errors are worked out from the values on every render, so a left field is checked
  again on every change: the message disappears as soon as the field is right, and changes when
  the kind of mistake changes.
- **Markup of a field with a shown message:**
  - the input has `aria-invalid="true"` and `aria-describedby` pointing at the message;
  - the message is a `p` under the input, with the id `<input id>-error`
    (e.g. `delivery-phone-error`);
  - the input has a red border, the message is red text.
- A field without a shown message has neither attribute and no message element.
- No asterisk on the labels: all six fields are required, so a mark would not tell anything apart.

### Colour

`--error: #b3261e` in `src/styles/tokens.css`: the text and border of a field error. It reads on
`--surface` and `--bg` above the 4.5:1 contrast for small text.

## Preconditions and postconditions

**Before:** the ZEY-23 page works: the empty cart message, the form, the summary.

**After the customer leaves a field:**
- If the field's value breaks its rule, its message is under it and the field is marked invalid.
- If the value keeps the rule, there is no message.

**After the customer changes a left field:** the message matches the new value.

## Invariants

- A field the customer has not left shows no message, whatever its value.
- The message shown for a field is always `deliveryErrors(details)` for that field: the page has
  one source of rules.
- The form values are never written to `localStorage` or anywhere else (ZEY-23).

## Failure modes

- **The customer never leaves a field** (types and goes straight to another tab): no message;
  the button in ZEY-25 checks every field anyway.
- **An address book fills every field at once:** no message until a field is left; a wrong
  autofilled value shows its message when the customer passes through that field.
- **A message makes the page taller than the window:** a scrollbar appears, and the centred
  page must not shift sideways when it does. `html` keeps the scrollbar's space
  (`scrollbar-gutter: stable`), for every page, since removing a cart line does the same.

## Known limits

- **Landlines and foreign numbers are refused:** the parcel company texts a mobile number.
- **The email can still bounce:** a well-formed address can belong to no one.
- **Nothing stops the order yet:** the messages only inform; ZEY-25 keeps the button from sending
  a wrong form.

## Checks

`deliveryErrors` (`src/lib/delivery.test.ts`), starting from a right set of details
(`"Ayşe Yılmaz"`, `"0532 123 45 67"`, `"ayse@ornek.com"`, `"Manisa"`, `"Akhisar"`,
`"Zeytinli Mah. 12. Sok. No: 4"`):
- **Given** the right details **Then** there are no errors.
- **Given** each of Ad soyad, İl, İlçe, Açık adres empty or only spaces **Then** that field's
  "… gerekli." message, and no other.
- **Given** an empty phone **Then** "Telefon numarası gerekli."
- **Given** the phone `"5321234567"`, `"05321234567"`, `"+90 532 123 45 67"`,
  `"(0532) 123-45-67"` **Then** no phone error.
- **Given** the phone `"0532 12"`, `"0532 123 45 678"`, `"0212 123 45 67"` (a landline)
  **Then** "Telefon numarası 05xx xxx xx xx biçiminde olmalı."
- **Given** an empty email **Then** "E-posta gerekli."
- **Given** the email `"ayse@ornek"`, `"ayseornek.com"`, `"ayse @ornek.com"` **Then**
  "E-posta adresi eksik görünüyor."; **given** `" ayse@ornek.com "` **Then** no email error.

`CheckoutContents` (the three-line cart of ZEY-23):
- **Given** the page **When** the customer leaves Ad soyad empty **Then** "Ad soyad gerekli." is
  under it, the field has `aria-invalid="true"` and is described by the message.
- **Given** the page **When** the customer types into Telefon without leaving it **Then** no
  message.
- **Given** the page **When** the customer types `"0532 12"` into Telefon and leaves it **Then**
  "Telefon numarası 05xx xxx xx xx biçiminde olmalı." **When** they complete it to
  `"0532 123 45 67"` **Then** the message is gone and the field is not marked invalid.
- **Given** the page **When** the customer types `"ayse@ornek"` into E-posta and leaves it
  **Then** "E-posta adresi eksik görünüyor."

## Must still work

- The ZEY-23 checks: each field shows what was typed (now through `details`), the summary, the
  empty cart.
- The cart page checks (ZEY-20, ZEY-21, ZEY-22).
- `npm test`, `npm run lint` and `npm run build` in `frontend/`.

## Out of scope

Checking every field and focusing the first wrong one when the button is pressed, and the
button itself (ZEY-25); server-side validation and the 400 error shape (ZEY-25 contract);
cleaning the number for sending (ZEY-25); sending the email (T3.6); a province/district list;
landline numbers; blocking extra digits while typing.

# ZEY-25: The customer places the order and sees "Siparişiniz alındı" with an order number

Issue: #44 · Jira: ZEY-25 · Sketches: `docs/features/design/sketches/05-checkout.png`,
`06-order-confirmation.png` · Contract: `POST /orders`, `GET /orders/{id}` in
`contracts/openapi.yaml`

The "Siparişi tamamla" button sends the cart and the delivery details to the backend, which
saves the order, works out the price itself and takes the payment through a `PaymentGateway`.
Here the gateway is a fake that always pays; iyzico replaces it in ZEY-41 without the order code
changing. On success the cart is emptied and the confirmation page opens.

## The order flow

The browser never calls the backend (`docs/architecture.md`, "Boundaries"): the button calls a
Server Action, which runs on the Next.js server and calls `POST /orders`.

```mermaid
sequenceDiagram
    actor C as Customer
    participant B as CheckoutContents (browser)
    participant A as placeOrder (Next.js server)
    participant O as OrderController / OrderService
    participant P as PaymentGateway (fake)
    participant D as PostgreSQL

    C->>B: presses "Siparişi tamamla"
    B->>B: deliveryErrors(details)
    alt a field is wrong
        B-->>C: every message shown, focus on the first wrong field, nothing sent
    else every field is right
        B-->>C: button disabled, "Gönderiliyor…"
        B->>A: placeOrder(details, lines)
        A->>O: POST /orders {customer, lines: productId + quantity}
        O->>D: read the products and their prices
        O->>O: line totals and total (BigDecimal)
        O->>P: pay(total)
        P-->>O: paid
        O->>D: save the order (PAID) and its lines
        alt saved
            O-->>A: 201 Order
            A-->>B: { ok, id }
            B->>B: empty the cart
            B-->>C: /siparis/<id>: "Siparişiniz alındı", "Sipariş no: 1001"
        else 400, 500 or no answer
            O-->>A: ProblemDetail, or a timeout
            A-->>B: { ok: false }
            B-->>C: general error message, the cart and the form stay
        end
    end
```

Both endings leave something clear behind: either a saved, paid order and an empty cart, or no
order and everything as it was.

## Interface: backend

Layers as in `decisions/004-layers.md`, with one new package for the payment provider.

```
controller/  OrderController           POST /orders, GET /orders/{id}
service/     OrderService              the order rules
             PaymentGateway            interface: what the service needs from a payment provider
             UnknownProductException   → 400, field lines[i].productId
             OrderNotFoundException    → 404, not logged (like ProductNotFoundException)
payment/     AlwaysPaidGateway         the fake; ZEY-41 adds the iyzico one here
repository/  OrderRepository
domain/      Order, OrderLine, OrderStatus (PAID)
dto/         PlaceOrderRequest, CustomerRequest, OrderLineRequest, OrderResponse, OrderLineResponse
```

### `PaymentGateway`

```java
public interface PaymentGateway {
    PaymentResult pay(BigDecimal total);   // PaymentResult: paid or not; ZEY-26 adds the refusal
}
```

- **Why the interface sits in `service`:** the service says what it needs; the provider
  adapts to it. `OrderService` never imports `payment`, so swapping the fake for iyzico touches
  only `payment` and the Spring configuration.
- **A new ArchUnit rule** (in `LayerRulesTest`): no class in `service` imports a class in
  `payment`, so `OrderService` knows only the interface. A class in `payment` may import
  `service` (to implement `PaymentGateway`) but none of our other packages; outside libraries,
  such as iyzico's, are allowed.
- `AlwaysPaidGateway` is the only implementation, so Spring uses it without extra setup.

### Saving an order

`OrderService.place(PlaceOrderRequest)`, in one transaction:
1. Each `productId` is looked up. One that does not exist → `UnknownProductException`, nothing is
   saved.
2. Each line takes the product's **name, amount, unit and price at this moment**; line total =
   price × quantity, total = sum, all `BigDecimal` with two decimals.
3. `PaymentGateway.pay(total)`. Paid → status `PAID`.
4. The order is saved with the customer's details (name, phone, email, city, district,
   address) and its lines.

- **The id** is a random UUID, made by the backend.
- **The number** comes from a database sequence starting at **1001**: four digits from the first
  order, as in the sketch, and the first customer is not told they are the first.
- **The phone** is checked with the ZEY-24 rule and saved in one form, `05xxxxxxxxx`, whatever
  the customer typed (`+90 532 …`, `(0532) …`). The producer (F4) then reads every number the
  same way.
- **Other text** is saved with the spaces at the start and end removed.

### Validation (Bean Validation)

New dependency `spring-boot-starter-validation`. The DTOs carry the rules (`@NotBlank`,
`@Pattern`, `@Size(min = 1)`, `@Min(1) @Max(10)`, `@Valid` on the nested parts). The rules are
the ZEY-24 table; the messages are not repeated, because the 400 names only the field.

`ProblemDetailHandler` turns a failed validation into the contract's `BadRequest`: `errors`
lists each wrong field by its path in the request (`customer.phone`, `lines`,
`lines[1].quantity`); an unknown product is `lines[i].productId`. A body that is not JSON is a
400 without `errors`. A 400 is not logged as an error: it is an answer, not a failure.

### Tables

`orders` (id UUID, number BIGINT unique from the sequence, status, the six customer fields,
total `NUMERIC(10,2)`, created_at) and `order_lines` (id, order_id, product_id, name, amount,
unit, quantity, unit_price and line_total `NUMERIC(10,2)`). Created by Hibernate
(`ddl-auto=update`); both are new tables, so no hand step is needed.

`order_lines.product_id` keeps the link to the product, but the line does not read through it:
name and price are copied, so a later price change does not change a placed order.

## Interface: frontend

### `placeOrder` (Server Action)

`app/(magaza)/odeme/actions.ts`, `"use server"`.

```ts
export async function placeOrder(
  details: DeliveryDetails,
  lines: { productId: number; quantity: number }[],
): Promise<{ ok: true; id: string } | { ok: false }>;
```

- Calls `POST ${BACKEND_URL}/orders` with `{ customer: details, lines }`, with
  `BACKEND_TIMEOUT_MS`.
- 201 → `{ ok: true, id }`. Anything else (400, 500, a timeout, no connection) → `{ ok: false }`.
  The browser learns nothing more: the details stay on the server (logged there).
- It sends no price: `CartLine` has one, but only `id` and `quantity` are copied.

### `CheckoutContents`: the button

- A "Siparişi tamamla" button (`type="submit"` of the delivery form) under the summary, as in the
  sketch.
- **Pressed with a wrong field:** every wrong field shows its message at once (the "left" set
  becomes every field), focus moves to the first wrong field in the form's order, nothing is
  sent. The "left" set therefore moves up from `DeliveryForm` into `CheckoutContents`, as the
  ZEY-24 spec foresaw.
- **Pressed with every field right:** the button is disabled and reads "Gönderiliyor…" until the
  answer; pressing again does nothing.
- **`{ ok: true, id }`:** the cart is emptied (a new `clear` action of the cart reducer, which also
  clears the saved record), then `router.push("/siparis/<id>")`.
- **`{ ok: false }`:** under the button, `role="alert"`: "Siparişiniz alınamadı. Lütfen biraz sonra
  tekrar deneyin." The button is active again; the cart and the form are unchanged.

### The confirmation page

`app/(magaza)/siparis/[id]/page.tsx`, a server component, like the product page: it calls
`GET /orders/{id}` on every visit, so a reload or a shared link shows the same order.

- ✓, "Siparişiniz alındı" (`h1`), "Sipariş no: 1001".
- The lines as in `OrderSummary` (`"<name> <amount> × <quantity>"`, line total) and "Toplam",
  from the **server's** prices. `OrderSummary` takes cart lines today; the page maps the order
  lines to the shape it shows instead of copying the markup (a refactor candidate, not this
  ticket's).
- An "Ana sayfaya dön" link to `/`.
- The header shows "Sepet (0)": the cart was emptied before the page opened.
- 404 from the backend → Next.js `notFound()`. Another failure → the error page, as on the
  product page.

## Preconditions and postconditions

**Before:** the ZEY-24 page works; the products in the cart exist in the product table.

**After a successful order:**
- `orders` has one new row, `PAID`, with the next number; `order_lines` has one row per cart line,
  with the price read from the product table.
- The cart is empty, in memory and in `localStorage`.
- The browser is on `/siparis/<id>`.

**After a failed order:** no row was added, the cart and the form are as they were, and the
message is shown.

## Invariants

- No price crosses from the browser to the backend; the backend's total is the only one saved.
- An order is saved only once it is paid: there is no order without a payment and no payment
  without an order (one transaction; the fake cannot fail yet, ZEY-26 tests the refusal).
- `OrderService` does not know which payment provider is behind `PaymentGateway` (ArchUnit).
- The confirmation page and `GET /orders/{id}` never show the name, phone, email or address.
- The cart is emptied only after a 201.

## Failure modes

- **The backend is asleep** (Render free plan): the request may take up to a minute, the page
  waits up to `BACKEND_TIMEOUT_MS` and then shows the message. The order may still be saved after
  the page gave up; the customer could then order twice. Accepted for the MVP: the paid plan
  before going live removes the long sleep (ZEY-15 note).
- **A product was removed after it was put in the cart:** 400 on `lines[i].productId`; the
  customer sees the general message. Telling which product is out of scope.
- **The cart page shows an old price:** the order uses the current price; the confirmation page
  shows what was charged. A warning for the difference is out of scope.
- **Double press:** the disabled button stops a second request from the same page.

## Known limits

- The general message does not say what went wrong: the frontend checks the fields first, so a
  400 means a bug or an old cart, not a typing mistake.
- Anyone with the confirmation link sees the products and the total, but nothing personal.
- `ddl-auto` creates the tables; Flyway comes with go-live preparation.

## Checks

Backend, `OrderControllerTest` (against `zeydem_test`, the sample products: id 1 `450.00`,
id 3 `320.00`):
- **Given** a right request with product 1 × 2 and product 3 × 1 **When** `POST /orders`
  **Then** 201, a `Location` of `/orders/<id>`, status `PAID`, line totals `900.00` and `320.00`,
  total `1220.00`, and the body has exactly the contract's fields.
- **Given** two orders in a row **Then** the second number is the first plus one.
- **Given** a placed order **When** `GET /orders/<id>` **Then** 200 with the same number, lines and
  total, and no customer field.
- **Given** a random UUID, or `1001` **When** `GET /orders/…` **Then** 404.
- **Given** each customer field empty or only spaces **Then** 400 with that field in `errors`.
- **Given** the phone `0212 123 45 67` **Then** 400, `customer.phone`; **given**
  `+90 532 123 45 67` **Then** 201 and the saved phone is `05321234567`.
- **Given** the email `ayse@ornek` **Then** 400, `customer.email`.
- **Given** no lines **Then** 400, `lines`; **given** a quantity of 0 or 11 **Then** 400,
  `lines[0].quantity`.
- **Given** no `customer`, or a line without `productId` or without `quantity` **Then** 400,
  `customer`, `lines[0].productId` or `lines[0].quantity`: the contract requires them, so a
  missing one is a broken rule, not a 500.
- **Given** product id 999 **Then** 400, `lines[0].productId`, and no order is saved.
- **Given** a request with a `price` of `1.00` on a line **Then** 201 and the total is still the
  product table's: an unknown field is ignored (Spring's default), so a client that sends more
  than the contract asks for changes nothing.

Backend, `OrderServiceTest` (`@SpringBootTest` against `zeydem_test`, `@Transactional`;
`PaymentGateway` replaced with `@MockitoBean`, which records what it was asked):
- **Given** product 1 × 2 **Then** the gateway was asked to pay `900.00`.

Backend, `LayerRulesTest`:
- `service` does not depend on `payment`.

Frontend, `CheckoutContents` (the ZEY-23 cart; `placeOrder` replaced by a test double):
- **Given** empty fields **When** the customer presses "Siparişi tamamla" **Then** all six
  "… gerekli." messages, focus on Ad soyad, and `placeOrder` was not called.
- **Given** right fields except a wrong phone **When** pressed **Then** focus on Telefon.
- **Given** right fields **When** pressed **Then** `placeOrder` gets the details and lines with
  `productId` and `quantity` only, and the button reads "Gönderiliyor…" and is disabled while it
  waits.
- **Given** `placeOrder` answers `{ ok: true, id }` **Then** the cart is empty and the router went
  to `/siparis/<id>`.
- **Given** `placeOrder` answers `{ ok: false }` **Then** the message is shown, the button is
  active, the cart still has its three lines and the fields keep their values.

Frontend, `placeOrder`, with `fetch` replaced:
- **Given** 201 **Then** `{ ok: true, id }`; **given** 400, 500 or a rejected fetch **Then**
  `{ ok: false }`.

Frontend, the confirmation page, with `fetch` replaced:
- **Given** an order **Then** "Siparişiniz alındı", "Sipariş no: 1001", each line, "Toplam" with the
  server's total, and an "Ana sayfaya dön" link to `/`.

## Must still work

- The ZEY-23 and ZEY-24 checks (the form, the summary, field messages on leaving a field).
- The cart page checks (ZEY-20, ZEY-21, ZEY-22) and the saved cart (ZEY-18).
- `GET /products` and `GET /products/{slug}`, and `LayerRulesTest`.
- `./mvnw test` in `backend/`; `npm test`, `npm run lint` and `npm run build` in `frontend/`; the
  build lists `/siparis/[id]`.

## Out of scope

iyzico, the card field, "Ödeme yapılıyor…" (ZEY-41); a refused payment (ZEY-26); stock
(ZEY-27); sending the email (ZEY-40); Flyway; the producer's order list (F4); telling the customer
which product was unknown; a warning when the cart's price differs from the server's; one shared
summary component for the cart, checkout and confirmation pages (refactor candidate).

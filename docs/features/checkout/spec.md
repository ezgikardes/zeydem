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

# ZEY-41: The customer pays through iyzico with a test card

Jira: ZEY-41 · GitHub: #46 · Sketch: `05-checkout.png`

ZEY-25's fake payment is replaced by the iyzico sandbox behind the same `PaymentGateway`. The
customer pays on iyzico's own payment page and comes back to the site; the card number never
reaches Zeydem. The site says it is a test site: no money is taken.

## Decisions

- **iyzico's hosted payment page** (`paymentPageUrl`), not the card field embedded in `/odeme`
  (`checkoutFormContent`): it needs no foreign script inside React. The embedded field is later.
- **The callback comes to the Next.js server** (`POST /odeme/sonuc`), which asks the backend to
  confirm it. The browser still never calls the backend, and the backend does not need to know
  the site's address for redirects.
- **A refused card leaves the order `PENDING`.** No new status; trying again places a new order.
  The other failures (no answer, a late answer, a broken connection) are ZEY-26's.

## What the iyzico documentation says

The five questions, read before any code (Checkout Form, https://docs.iyzico.com/en/):

1. **What can I ask for?** `POST /payment/iyzipos/checkoutform/initialize/auth/ecom` starts a
   payment; `POST /payment/iyzipos/checkoutform/auth/ecom/detail` reads its result by token.
2. **What do I have to send?** `price`, `paidPrice`, `currency`, `basketId`, `callbackUrl`,
   `buyer` (id, name, surname, gsmNumber, email, identityNumber, registrationAddress, ip, city,
   country), `shippingAddress` and `billingAddress` (contactName, city, country, address),
   `basketItems` (id, name, category1, itemType, price). The basket items must add up to `price`.
   Every request is signed with the API key and the secret key.
3. **What comes back?** `status`, `token`, `paymentPageUrl`, `checkoutFormContent`,
   `tokenExpireTime`, `signature`. The result call gives `paymentStatus` (`SUCCESS` or
   `FAILURE`), `basketId`, `paidPrice`.
4. **What happens when it fails?** `status: "failure"` with `errorCode`, `errorMessage`,
   `errorGroup`, `errorName`. The documentation lists codes but does not say which ones a refused
   card gives on the hosted page: found out by sending a request.
5. **What are the limits?** Initialize: 8000 requests a minute; over it, `errorCode` 50000
   "Request Limit Exceeded". The cost is not in the documentation.

**What the documentation does not answer:** the exact failure for a refused test card, and the
cost. A real sandbox request is recorded under "Recorded sandbox answer" once it is sent.

## The payment flow

```mermaid
sequenceDiagram
    actor C as Customer
    participant B as CheckoutContents (browser)
    participant N as Next.js server
    participant O as Backend
    participant I as iyzico (sandbox)

    C->>B: presses "Siparişi tamamla", every field right
    B->>N: placeOrder(details, lines)
    N->>O: POST /orders
    O->>O: prices, total, save the order PENDING
    O->>I: initialize (basketId = order id, callbackUrl = SITE_URL/odeme/sonuc)
    I-->>O: token, paymentPageUrl
    O-->>N: 201 order (PENDING) and paymentPageUrl
    N-->>B: { ok, paymentPageUrl }
    B-->>C: goes to iyzico's page, the cart is kept
    C->>I: card details (never through Zeydem)
    I-->>C: back to SITE_URL/odeme/sonuc with the token (form POST)
    C->>N: POST /odeme/sonuc token
    N->>O: POST /payments {token}
    O->>I: read the result by token
    I-->>O: paymentStatus, basketId
    alt SUCCESS
        O->>O: the order becomes PAID (once, even if asked twice)
        O-->>N: 200 {id, status: PAID}
        N-->>C: 303 to /siparis/<id>?yeni=1, the cart is emptied there
    else FAILURE, or the backend fails
        O-->>N: 200 {id, status: PENDING}, or an error
        N-->>C: 303 to /odeme?odeme=basarisiz, the message, the cart kept
    end
```

## Interface: backend

Contract (`contracts/openapi.yaml`):
- `Order.status` is `PENDING` or `PAID`.
- `POST /orders` answers 201 with the order (`PENDING`) and `paymentPageUrl`, iyzico's page.
  If iyzico cannot start the payment, 500 and nothing is saved.
- `POST /payments` with `{ token }`: asks iyzico for the result. 200 `{ id, status }`: `PAID`
  when iyzico says `SUCCESS`, `PENDING` when it refused. 400 with `errors: [{ field: "token" }]`
  for an empty token or one iyzico does not know. Asked twice, the order stays `PAID` and the
  answer is the same.
- `GET /orders/{id}` is unchanged; it may now answer a `PENDING` order.

`PaymentGateway` becomes two steps:

```java
String start(PaymentStart start);              // iyzico's page for this order
PaymentConfirmation confirm(String token);     // the order id and PAID or REFUSED
```

`PaymentStart` carries the order id, the total, the customer and each line's name, product id and
line total. `PaymentResult` gains `REFUSED`; the service's `switch` must handle it. A token iyzico
does not know is an `UnknownPaymentException` (400).

`IyzicoGateway` (`payment` package, iyzipay-java 2.0.142, new dependency) builds the request:
- `basketId` and `conversationId`: the order id. `callbackUrl`: `SITE_URL` + `/odeme/sonuc`.
- `buyer`: name and surname split at the last space; `gsmNumber` as `+905xxxxxxxxx`;
  `identityNumber` `11111111111` (accepted by the sandbox; a live account needs the real one);
  `ip` a fixed address (the customer's is not passed through yet).
- Both addresses from the delivery details; `basketItems`: one per line, `PHYSICAL`, category
  "Gıda", price = the line total.
- Settings: `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`, `IYZICO_BASE_URL`
  (`https://sandbox-api.iyzipay.com`), `SITE_URL` (`http://localhost:3000` locally, the Vercel
  address live). In `backend/.env` locally and in Render; never in git.

The fake moves to the tests (`FakePaymentGateway`, profile `test`): `start` answers
`https://pay.test/<order id>`; `confirm("paid:<id>")` is `PAID`, `confirm("refused:<id>")` is
`REFUSED`, any other token is unknown. `IyzicoGateway` runs in every other profile.

## Interface: frontend

- `placeOrder` answers `{ ok: true, paymentPageUrl } | { ok: false }`.
- `CheckoutContents`: on `ok`, `goTo(paymentPageUrl)` (`src/lib/navigate.ts`, a one-line wrapper of
  `window.location.assign`, so tests can replace it). The cart is **not** emptied here.
- A note above the button: "Bu bir deneme sitesidir; ödeme alınmaz. iyzico test kartlarıyla
  deneyebilirsiniz."
- `app/(magaza)/odeme/sonuc/route.ts`, `POST`: reads `token` from the form, calls
  `POST ${BACKEND_URL}/payments`. `PAID` → 303 to `/siparis/<id>?yeni=1`; anything else (refused,
  400, 500, no answer) → 303 to `/odeme?odeme=basarisiz`.
- `/odeme?odeme=basarisiz`: `role="alert"`: "Ödeme tamamlanamadı. Kartınız onaylanmadı ya da bir
  sorun oldu; lütfen tekrar deneyin." The cart is kept; the fields start empty again (they are
  never saved).
- `/siparis/[id]`: a `PENDING` order is not found (it is not "alındı" yet). With `?yeni=1` it
  renders `ClearCart`, a small client component that empties the cart once.

## Invariants

- The card number never reaches the Next.js server or the backend.
- An order is `PAID` only after the backend has read `SUCCESS` from iyzico itself; the callback's
  own data is not trusted.
- The cart is emptied only on the confirmation page of a paid order.

## Failure modes

- **Refused card:** iyzico's own page shows the refusal and lets the customer try another card;
  the order stays `PENDING` and the cart is kept. If iyzico sends the customer back with a failed
  payment, `/odeme` shows the message.
- **iyzico cannot start the payment** (wrong key, down): 500 on `POST /orders`, nothing saved;
  the checkout shows ZEY-25's general message.
- **The customer closes iyzico's page:** the order stays `PENDING`; nothing else happens.
- **The same callback twice** (reload): the order is `PAID` once; the second answer is the same.

## Known limits

- `PENDING` orders that were never paid stay in the table; cleaning them up is later.
- The buyer's IP is a fixed address and the identity number a sandbox one.
- The fields are empty again after a refused payment.

## Checks

Backend, `OrderControllerTest` (the fake gateway):
- **Given** a right request **When** `POST /orders` **Then** 201, status `PENDING`,
  `paymentPageUrl` `https://pay.test/<id>`, and the rest as in ZEY-25.
- **Given** a placed order **When** `POST /payments {token: "paid:<id>"}` **Then** 200
  `{id, status: PAID}`, and `GET /orders/<id>` says `PAID`.
- **Given** the same token twice **Then** both answers are `PAID` with the same id.
- **Given** `refused:<id>` **Then** 200 `{id, status: PENDING}`, and the order stays `PENDING`.
- **Given** an empty token, or one the gateway does not know **Then** 400, `errors` `token`.

Backend, `OrderServiceTest` (`@MockitoBean`): the gateway's `start` gets the order's id and the
total `900.00`.

Frontend:
- `placeOrder`: 201 → `{ ok: true, paymentPageUrl }`.
- `CheckoutContents`: on `ok`, `goTo` got the page and the cart still has its lines; the test-site
  note is shown; with the failed-payment prop, the alert is shown.
- `odeme/sonuc/route.ts`: `PAID` → 303 to `/siparis/<id>?yeni=1`; `PENDING`, 400 or a rejected
  fetch → 303 to `/odeme?odeme=basarisiz`.
- `/siparis/[id]`: `PENDING` → not found; `?yeni=1` empties the saved cart.

By hand, in the sandbox: one paid order with iyzico's success test card, one refused order with
a refusing test card, locally and on the live site.

## Recorded sandbox answer

Sent locally on 29 November 2026, with the sandbox keys.

- **Calls:** `initialize` (start) and `detail` (the result by token), through iyzipay-java.
- **Fields sent:** from the delivery details, the buyer and both addresses (name split at the
  last space, phone as `+90…`); from the order, `price`, `paidPrice`, `basketId` (the order id) and
  one `basketItems` entry per line. Not in our data, so fixed: `identityNumber` `11111111111` and
  the buyer's IP.
- **Success card** (`5528790000000008`): iyzico posted the token to `/odeme/sonuc`, `detail`
  answered `SUCCESS` with our `basketId`, the order became `PAID` (number 1003), the confirmation
  page opened and the cart was emptied.
- **What the documentation did not prepare for:** a refused card (`4111111111111129`, "Kart limiti
  yetersiz") does not come back to the site. iyzico shows the error on its own page, keeps the
  customer there to try another card, and sends no callback. The order stays `PENDING`. The
  site's own failure path (`/odeme?odeme=basarisiz`) was not seen; it is kept for a callback with
  a failed payment (for example a failed 3D step), and is ZEY-26's to test.
- **Data:** Hibernate had created `orders_status_check` allowing only `PAID`, and `ddl-auto`
  does not change an existing check. It was replaced by hand on `zeydem`, `zeydem_test` and Neon:
  `CHECK (status IN ('PENDING','PAID'))`.

## Out of scope

No answer, a late answer, a broken connection (ZEY-26); the embedded card field; refunds,
instalments; a live account; email (ZEY-40); cleaning up unpaid orders.

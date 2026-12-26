# Frontend notes

The Next.js site. Repo-wide rules are in `../CLAUDE.md`.

## Rules

- **Components do not fetch data.** They take props. Data loading lives outside them, so a
  component can be tested without a database or the backend.
- **Interface text is Turkish.** English is planned as a second language; do not hardcode English
  strings in components.
- **Only pages talk to the backend.** A page fetches `${BACKEND_URL}/…` on the server and passes
  the result down as props. `BACKEND_URL` has no `NEXT_PUBLIC_` prefix, so it never reaches the
  browser. Locally it lives in `.env.local` (`BACKEND_URL=http://localhost:8080`, ignored by git).
- **Colours come from the design tokens.** `src/styles/tokens.css` defines them on the
  `.design-system` class, which the `(magaza)` and `yonetim` layouts put around every page.
  `src/index.css` still holds the moved home sections' global classes (hero, section-title, btn) and its own
  `:root` colours; inside `.design-system` the tokens win.
  Components use `var(--…)` and never write a colour value; their styles are CSS Modules.
- **Tests sit next to the code** they test (`format.ts` / `format.test.ts`).
- **The cart lives in the browser.** `CartProvider` in the root layout holds it; components read
  it with `useCart()`, which throws outside a provider. The rules are in `src/lib/cart.ts` and
  `docs/features/cart/spec.md`. The provider keeps the cart in `localStorage` under
  `zeydem-cart-v1` (`src/lib/cartStorage.ts`): it reads after the first render and never writes
  before that read. Tests that render it clear `localStorage` first.
- **Money is added up in whole kuruş.** A price stays text (`"450.00"`, decision 005);
  `src/lib/money.ts` turns it into kuruş to calculate and back into text to show with
  `formatPrice`. Never `parseFloat` or `Number(price) * 100`.

## Shape

```
app/                Next.js entry: layout.tsx (HTML shell, holds the CartProvider, imports
                    index.css)
app/(magaza)/       every page; layout.tsx sets the design system, the fonts and the header
                    (SiteHeader). The folder name is not part of the URL
  page.tsx          the home page: Hero, the products (fetched; a failure shows only in that
                    section), Testimonials
  zeytinyagi/       the olive oil page: Features and Tips, fetches nothing
  badem/            the almond page: a placeholder for now
  urunler/          the product list: page.tsx fetches
  urunler/[slug]/   one product's page: page.tsx fetches the product named in the address
  sepet/            the cart page: fetches nothing, CartContents reads the cart
app/yonetim/        the producer screen, a plain folder (yonetim is in the address); layout.tsx sets
                    the design system and the fonts, without the shop header
  giris/            the login page; actions.ts holds login, the Server Action that keeps the
                    session id in the zeydem_admin cookie (decision 008)
  siparisler/       the orders page: asks GET /admin/me with the cookie's session id
src/components/     presentational React components
src/lib/            plain functions and types shared by components (formatting, Product, the cart
                    reducer in cart.ts); no React
src/styles/         tokens.css, the colours of docs/features/design/design-system.md
public/products/    product photos; the database stores only their paths
tests/              Jest setup and mocks for styles and images
```

## Commands

Run them inside `frontend/`.

```bash
npm test          # Jest
npm run dev       # Next.js dev server, port 3000
npm run build     # production build
npm run lint      # ESLint
```

`npm run dev` and `npm run build` write to the same `.next` folder: stop the dev server before a
build, or its styles break until `.next` is deleted.

## Next.js notes

- Components run on the server unless a file starts with `"use client"`. Add it only to a
  component that needs state, effects or event handlers.
- An imported image is an object in Next.js: pass `photo.src` to `<img>`, not `photo`.
- Never name a folder `pages`. Next.js reads it as the older routing system.
- A folder is a part of the address and `page.tsx` is the page there. A folder in brackets
  (`[slug]`) matches any value; the page reads it from `params`, which Next.js 15 passes as a
  promise to `await`.
- A folder in parentheses (`(magaza)`) is a route group: the pages inside share its layout, and
  the name is left out of the URL.

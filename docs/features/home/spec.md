# ZEY-35: The links on the home page go where they say, and every page shows the logo

Jira: ZEY-35 · GitHub: #48

The home page (`/`) is the earlier landing page. Its header and hero links point at sections that
do not exist (`#satinal`, `#hakkimizda`, `#iletisim`), so a visitor cannot reach the shop from it.
This ticket points each link at a real place. The shop pages (`/urunler`, `/sepet`, `/odeme`,
`/siparis`) show the name as plain text in `SiteHeader`; they get the home page's logo
(`src/assets/logos/zeydem-logo.png`), so every page carries the same mark. The new home page
itself is ZEY-34.

## Interface

`Header` and `Hero` (`frontend/src/components/`) take no props. Their links:

| Link | Where | Goes to |
|---|---|---|
| Logo | Header | `/` |
| Zeytinyağı | Header | `/urunler` |
| Hakkımızda | Header | `#features`, the "Neden Zeydem" section on the same page |
| İletişim | Header | removed: the page has no contact section yet |
| Satın al | Header | `/urunler` |
| Hemen al | Hero | `/urunler` |
| Daha fazla bilgi | Hero | `#features` |

`SiteHeader`: the text "Zeydem" becomes the logo image (`alt="Zeydem"`), still a link to `/`.

Links to another page use Next.js `Link`, so the cart in memory is kept; links inside the page
stay plain anchors.

## Invariants

- The home page looks the same; only where the links go changes.
- No link on the header or the hero points at an anchor that is not on the page.

## Checks

- **Given** the home page **When** it renders **Then** "Satın al", "Hemen al" and "Zeytinyağı"
  link to `/urunler`, "Hakkımızda" and "Daha fazla bilgi" to `#features`, the logo to `/`.
- **Given** the home page **When** it renders **Then** there is no "İletişim" link.
- **Given** a shop page **When** `SiteHeader` renders **Then** the link to `/` is the logo image
  named "Zeydem".

The testimonials gallery's photos grow to 110% in 0.5 s under the pointer, as on the first Zeydem
site; the operating system's "reduce motion" setting turns it off (`index.css`).

A product card lifts 12 px and casts the page's shadow (`--shadow`) under the pointer, as on the
first site (`ProductCard`, so on `/urunler` too).

The product cards use `auto-fit` columns (`ProductGrid`, also on `/urunler`): with fewer products
than columns, the row fills the width instead of leaving an empty column on the right.

## Must still work

- `SiteHeader` keeps its menu (Ürünler, Sepet with the count); only the name becomes the logo.
- `npm test`, `npm run lint`; by hand on the Vercel preview: each link from `/`.

## Out of scope

The new home page and its sections (ZEY-34); a contact section; the links in the home page's
other sections.

---

# ZEY-34: The home page is about the whole farm, and olive oil has its own page

Jira: ZEY-34 · GitHub: #50 · Sketch: `docs/features/design/sketches/01-home.png`

The home page speaks only of olive oil, while the farm sells almonds too. Its sections move,
unchanged, to the pages they belong to; the home page shows the products; every page has the same
header. A first step: the farm's own hero, product categories and the almond page's content come
after the deadline.

## Decisions

- **Sections move, they are not rewritten.** "Neden Zeydem natürel sızma zeytinyağı?"
  (`Features`) and "İyi zeytinyağı neden önemli?" (`Tips`) move to `/zeytinyagi` as they are.
- **The hero keeps its picture and layout**; its title changes to "Doğal Zeytinyağı ve
  Badem. Doğrudan Çiftliğimizden." and its first sentence to "Soğuk sıkım natürel sızma zeytinyağı
  ve çiğ badem.", so the text names both products. A new farm hero (the sketch's) is later.
- **The home page shows the same cards as `/urunler`** (`ProductGrid`): a card opens the product's
  page, where "Sepete ekle" is. No "Sepete ekle" on the cards yet.
- **No category in the data.** `/zeytinyagi` holds information and a button to `/urunler`;
  `/badem` is a placeholder. Filtering products by kind needs a `category` field: later.
- **One header everywhere: `SiteHeader`**, with Ürünler, Zeytinyağı, Badem and the cart. The home
  page's own `Header.jsx` is deleted.
- **The home page joins the `(magaza)` group** (`app/(magaza)/page.tsx`), so the group's layout
  gives every page the header, the fonts and the design tokens. The home sections' colours may
  shift to the tokens' values; checked on screen.

Approaches considered for the header: keeping two headers (nothing changes on screen, but the home
page shows no cart while it shows products), or adding `SiteHeader` by hand to the home page
outside the group (its colours stay, but the wrapping repeats on three pages). The group was chosen
so the whole site opens through one layout.

## Interface

| Address | Content |
|---|---|
| `/` | `Hero` (new title), the products (`ProductGrid`), `Testimonials` |
| `/zeytinyagi` | `Features`, `Tips`, then "Zeytinyağlarımızı gör" → `/urunler` |
| `/badem` | Title "Badem", "Çiğ bademimiz yakında burada; şimdilik tüm ürünlerimize göz atabilirsiniz.", "Ürünleri gör" → `/urunler` |

- `SiteHeader`: logo → `/`, Ürünler → `/urunler`, Zeytinyağı → `/zeytinyagi`, Badem → `/badem`,
  Sepet (count) → `/sepet`.
- `Hero`: "Hemen al" → `/urunler`, "Daha fazla bilgi" → `/zeytinyagi`.
- The home page reads `GET /products` on the server on every visit, as `/urunler` does, and passes
  the list to the products section as props.

## Failure modes

- **The backend does not answer or fails** (asleep past the time limit, 500): only the products
  section shows "Ürünler şu an yüklenemedi." with a link to `/urunler`; the hero and the
  testimonials still show. (Assistant's call: the whole home page should not become an error page
  because of one section.)
- **The backend is asleep:** the home page waits up to the time limit (`BACKEND_TIMEOUT_MS`), like
  `/urunler`. Opening the site once before a demo wakes it.

## Checks

- **Given** the backend answers three products **When** `/` renders **Then** the hero title is
  the new one, three product cards link to their pages, and the testimonials section is there.
- **Given** the backend fails **When** `/` renders **Then** the products section says "Ürünler şu
  an yüklenemedi." and the hero is still there.
- **Given** `/zeytinyagi` **Then** it shows both olive oil sections and a link "Zeytinyağlarımızı
  gör" to `/urunler`.
- **Given** `/badem` **Then** it shows the placeholder sentence and a link "Ürünleri gör" to
  `/urunler`.
- **Given** any page **Then** the header links to Ürünler, Zeytinyağı, Badem and the cart.
- **Given** the hero **Then** "Daha fazla bilgi" links to `/zeytinyagi`.

The hero's own text is not tested word for word: a copy of the text in a test catches no real
fault. The home page test checks that the hero's title is there.

The testimonials gallery's photos grow to 110% in 0.5 s under the pointer, as on the first Zeydem
site; the operating system's "reduce motion" setting turns it off (`index.css`).

A product card lifts 12 px and casts the page's shadow (`--shadow`) under the pointer, as on the
first site (`ProductCard`, so on `/urunler` too).

The product cards use `auto-fit` columns (`ProductGrid`, also on `/urunler`): with fewer products
than columns, the row fills the width instead of leaving an empty column on the right.

## Must still work

- The shop pages (`/urunler`, product pages, `/sepet`, `/odeme`, `/siparis`) and the cart count.
- The sections look as before, apart from token colours; checked by hand on the Vercel preview.

## Out of scope

A new farm hero; a `category` field and product filtering; "Sepete ekle" on the cards; the almond
page's content; a footer with contact details (ZEY-36).

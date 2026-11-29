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

## Must still work

- `SiteHeader` keeps its menu (Ürünler, Sepet with the count); only the name becomes the logo.
- `npm test`, `npm run lint`; by hand on the Vercel preview: each link from `/`.

## Out of scope

The new home page and its sections (ZEY-34); a contact section; the links in the home page's
other sections.

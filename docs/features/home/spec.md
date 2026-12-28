# ZEY-35: Ana sayfadaki bağlantılar söyledikleri yere gider, her sayfada logo görünür

Jira: ZEY-35 · GitHub: #48

Ana sayfa (`/`) eski tanıtım sayfası. Header ve hero'daki bağlantılar olmayan bölümlere gidiyor
(`#satinal`, `#hakkimizda`, `#iletisim`); ziyaretçi buradan mağazaya ulaşamıyor. Bu bilet her
bağlantıyı gerçek bir yere bağlar. Mağaza sayfaları (`/urunler`, `/sepet`, `/odeme`, `/siparis`)
`SiteHeader`'da adı düz yazı olarak gösteriyor; ana sayfanın logosunu
(`src/assets/logos/zeydem-logo.png`) alırlar, böylece her sayfada aynı işaret olur. Yeni ana
sayfanın kendisi ZEY-34.

## Arayüz

`Header` ve `Hero` (`frontend/src/components/`) prop almaz. Bağlantıları:

| Bağlantı | Yer | Gittiği yer |
|---|---|---|
| Logo | Header | `/` |
| Zeytinyağı | Header | `/urunler` |
| Hakkımızda | Header | `#features`, aynı sayfadaki "Neden Zeydem" bölümü |
| İletişim | Header | kaldırıldı: sayfada henüz iletişim bölümü yok |
| Satın al | Header | `/urunler` |
| Hemen al | Hero | `/urunler` |
| Daha fazla bilgi | Hero | `#features` |

`SiteHeader`: "Zeydem" yazısı logo görseline döner (`alt="Zeydem"`), yine `/`'a bağlanır.

Başka sayfaya giden bağlantılar Next.js `Link` kullanır, bellekteki sepet korunur; sayfa içi
bağlantılar düz `a` kalır.

## Değişmezler

- Ana sayfa aynı görünür; yalnızca bağlantıların gittiği yer değişir.
- Header ve hero'da sayfada olmayan bir bölüme giden bağlantı kalmaz.

## Kontroller

- Ana sayfa açılınca → "Satın al", "Hemen al" ve "Zeytinyağı" `/urunler`'e, "Hakkımızda" ve
  "Daha fazla bilgi" `#features`'a, logo `/`'a gider.
- Ana sayfa açılınca → "İletişim" bağlantısı yoktur.
- Bir mağaza sayfasında `SiteHeader` çizilince → `/`'a giden bağlantı "Zeydem" adlı logo görselidir.

Yorumlar galerisindeki fotoğraflar, ilk Zeydem sitesindeki gibi, imlecin altında 0,5 sn'de %110'a
büyür; işletim sistemindeki "hareketi azalt" ayarı bunu kapatır (`index.css`).

Ürün kartı imlecin altında 12 px yükselir ve sayfanın gölgesini (`--shadow`) düşürür, ilk sitedeki
gibi (`ProductCard`, yani `/urunler`'de de).

Ürün kartları `auto-fit` sütun kullanır (`ProductGrid`, `/urunler`'de de): ürün sütundan azsa
sağda boş sütun kalmaz, satır genişliği doldurur.

## Hâlâ çalışmalı

- `SiteHeader` menüsü (Ürünler, sayılı Sepet) kalır; yalnızca ad logoya döner.
- `npm test`, `npm run lint`; Vercel önizlemesinde elle: `/`'tan her bağlantı.

## Kapsam dışı

Yeni ana sayfa ve bölümleri (ZEY-34); iletişim bölümü; ana sayfanın diğer bölümlerindeki
bağlantılar.

---

# ZEY-34: Ana sayfa bütün çiftliği anlatır, zeytinyağının kendi sayfası olur

Jira: ZEY-34 · GitHub: #50 · Çizim: `docs/features/design/sketches/01-home.png`

Ana sayfa yalnızca zeytinyağını anlatıyor, oysa çiftlik badem de satıyor. Bölümler değişmeden ait
oldukları sayfalara taşınır; ana sayfa ürünleri gösterir; her sayfada aynı header olur. İlk adım:
çiftliğin kendi hero'su, ürün kategorileri ve badem sayfasının içeriği teslimden sonra.

## Kararlar

- **Bölümler taşınır, yeniden yazılmaz.** "Neden Zeydem natürel sızma zeytinyağı?" (`Features`) ve
  "İyi zeytinyağı neden önemli?" (`Tips`) olduğu gibi `/zeytinyagi`'ye gider.
- **Hero görselini ve düzenini korur**; başlığı "Doğal Zeytinyağı ve Badem. Doğrudan
  Çiftliğimizden.", ilk cümlesi "Soğuk sıkım natürel sızma zeytinyağı ve çiğ badem." olur; metin
  iki ürünü de anar. Yeni çiftlik hero'su (çizimdeki) sonra.
- **Ana sayfa `/urunler`'deki kartların aynısını gösterir** (`ProductGrid`): kart ürün sayfasını
  açar, "Sepete ekle" orada. Kartlarda henüz "Sepete ekle" yok.
- **Veride kategori yok.** `/zeytinyagi` bilgi ve `/urunler`'e bir düğme taşır; `/badem` yer tutucu.
  Ürünleri türe göre ayırmak `category` alanı ister: sonra.
- **Her yerde tek header: `SiteHeader`**; Ürünler, Zeytinyağı, Badem ve sepet. Ana sayfanın kendi
  `Header.jsx`'i silinir.
- **Ana sayfa `(magaza)` grubuna girer** (`app/(magaza)/page.tsx`); grubun düzeni her sayfaya
  header'ı, fontları ve tasarım token'larını verir. Bölümlerin renkleri token değerlerine kayabilir;
  ekranda kontrol edilir.

Header için düşünülen yollar: iki header'ı korumak (ekranda hiçbir şey değişmez, ama ana sayfa ürün
gösterirken sepet göstermez) ya da `SiteHeader`'ı ana sayfaya grubun dışında elle eklemek (renkler
kalır, ama sarmalama üç sayfada tekrarlanır). Bütün site tek düzenle açılsın diye grup seçildi.

## Arayüz

| Adres | İçerik |
|---|---|
| `/` | `Hero` (yeni başlık), ürünler (`ProductGrid`), `Testimonials` |
| `/zeytinyagi` | `Features`, `Tips`, sonra "Zeytinyağlarımızı gör" → `/urunler` |
| `/badem` | Başlık "Badem", "Çiğ bademimiz yakında burada; şimdilik tüm ürünlerimize göz atabilirsiniz.", "Ürünleri gör" → `/urunler` |

- `SiteHeader`: logo → `/`, Ürünler → `/urunler`, Zeytinyağı → `/zeytinyagi`, Badem → `/badem`,
  Sepet (sayı) → `/sepet`.
- `Hero`: "Hemen al" → `/urunler`, "Daha fazla bilgi" → `/zeytinyagi`.
- Ana sayfa her ziyarette sunucuda `GET /products` okur (`/urunler` gibi) ve listeyi ürünler
  bölümüne prop olarak verir.

## Hata durumları

- **Backend cevap vermez ya da hata verir** (süre sınırını aşan uyku, 500): yalnızca ürünler bölümü
  "Ürünler şu an yüklenemedi." der ve `/urunler`'e bağlantı verir; hero ve yorumlar görünür.
  (Asistanın kararı: tek bir bölüm yüzünden bütün ana sayfa hata sayfasına dönmesin.)
- **Backend uyuyor:** ana sayfa süre sınırına kadar bekler (`BACKEND_TIMEOUT_MS`), `/urunler` gibi.
  Sunumdan önce siteyi bir kez açmak onu uyandırır.

## Kontroller

- Backend üç ürün dönünce `/` çizilince → hero başlığı yeni, üç ürün kartı kendi sayfasına bağlı,
  yorumlar bölümü var.
- Backend hata verince `/` çizilince → ürünler bölümü "Ürünler şu an yüklenemedi." der, hero durur.
- `/zeytinyagi` açılınca → iki zeytinyağı bölümü ve `/urunler`'e giden "Zeytinyağlarımızı gör".
- `/badem` açılınca → yer tutucu cümle ve `/urunler`'e giden "Ürünleri gör".
- Herhangi bir sayfada → header Ürünler, Zeytinyağı, Badem ve sepete bağlanır.
- Hero'da → "Daha fazla bilgi" `/zeytinyagi`'ye bağlanır.

Hero'nun metni kelime kelime test edilmez: metnin testteki bir kopyası gerçek bir hatayı yakalamaz.
Ana sayfa testi hero başlığının göründüğüne bakar.

Yorumlar galerisindeki fotoğraflar, ilk Zeydem sitesindeki gibi, imlecin altında 0,5 sn'de %110'a
büyür; işletim sistemindeki "hareketi azalt" ayarı bunu kapatır (`index.css`).

Ürün kartı imlecin altında 12 px yükselir ve sayfanın gölgesini (`--shadow`) düşürür, ilk sitedeki
gibi (`ProductCard`, yani `/urunler`'de de).

Ürün kartları `auto-fit` sütun kullanır (`ProductGrid`, `/urunler`'de de): ürün sütundan azsa
sağda boş sütun kalmaz, satır genişliği doldurur.

## Hâlâ çalışmalı

- Mağaza sayfaları (`/urunler`, ürün sayfaları, `/sepet`, `/odeme`, `/siparis`) ve sepet sayısı.
- Bölümler token renkleri dışında eskisi gibi görünür; Vercel önizlemesinde elle kontrol.

## Kapsam dışı

Yeni çiftlik hero'su; `category` alanı ve ürün filtresi; kartlarda "Sepete ekle"; badem sayfasının
içeriği; iletişim bilgili footer (ZEY-36).

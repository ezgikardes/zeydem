# ZEY-13: Ziyaretçi bir ürüne tıklayınca detay sayfasını görür

Issue: #22 · Jira: ZEY-13 · Taslak: `docs/features/design/sketches/03-product-detail.png`

Ziyaretçi `/urunler`'de bir karta tıklar ve o ürünün kendi sayfasına, adından yapılmış bir
adrese gider: `/urunler/naturel-sizma-zeytinyagi-1l`. Sayfa adı, fotoğrafı, fiyatı, miktarı ve
açıklamayı gösterir. Adres tek başına çalışır, yani paylaşılabilir ya da yeni sekmede
açılabilir. İsteğin ve cevabın biçimi `contracts/openapi.yaml`'da durur; bu spec onların ne
anlama geldiğini ve nasıl davrandığını söyler. `docs/features/product-list/spec.md`'nin üstüne
kurulur.

## Arayüz

### Backend: `GET /products`'a `slug` eklenir

Liste cevabı aynı kalır, yalnızca her ürüne `id`'nin hemen arkasına bir alan eklenir:

| Alan | Tip | Örnek | Anlamı |
|---|---|---|---|
| `slug` | string | `"naturel-sizma-zeytinyagi-1l"` | Ürünün sayfa adresindeki parçası |

Liste `description` taşımaz: kartlar onu göstermiyor.

### Backend: `GET /products/{slug}`

Tek bir ürünle `200` döner: liste alanları artı `description`.

| Alan | Tip | Örnek | Anlamı |
|---|---|---|---|
| `id`, `slug`, `name`, `photoUrl`, `price`, `amount`, `unit` | | | Listedeki gibi |
| `description` | string | `"Manisa'daki bahçemizden…"` | Düz metin, Türkçe, satır sonu içerebilir |

Başka alan görünmez.

- **Slug neye benzer:** küçük ASCII harfler, rakamlar ve tek tirelerden oluşur, iki ucunda tire
  olmaz (`^[a-z0-9]+(-[a-z0-9]+)*$`). Addan ve boyuttan yapılır, Türkçe harfler sade
  karşılıklarına çevrilir (ü → u, ı → i, ğ → g): aynı yağın iki şişesi iki ayrı adres ister.
- **Slug neden saklanır, hesaplanmaz:** insanların paylaştığı bir adresin parçası. Addan
  hesaplansa, ad düzeltildiği gün adres de değişirdi. Saklanan slug ancak biri bilerek
  değiştirince değişir.
- **Adres neden id'yi değil slug'ı kullanır:** bilet, ürünün adını taşıyan bir adres istiyor.
  `id` cevapta kalır; sepetin kullanacağı sabit kimlik odur.
- **Eşleşme birebirdir.** `Cig-Badem` ya da `cig-badem/`, `cig-badem-500g`'yi bulmaz; küçük harfe
  çevirme de yönlendirme de yok.

Bilinmeyen bir slug'da backend `ProblemDetail` ile `404` döner
(`Content-Type: application/problem+json`):

```json
{ "title": "Not Found", "status": 404, "instance": "/products/zeytin-ezmesi" }
```

Yukarıdaki kalıba uymayan bir slug da yalnızca bulunamaz: `400` değil, `404`. Kalıp slug yazmanın
kuralıdır, isteğin denetimi değil. Diğer hatalar ZEY-12'deki gibi kalır (`500`, mesaj yok, yığın
izi yok, SQL yok).

### Frontend

- **`/urunler/[slug]` sayfası** (`app/urunler/[slug]/page.tsx`): Next.js sunucusunda çalışır,
  `slug`'ı adresten okur, `${BACKEND_URL}/products/{slug}`'ı çeker ve ürünü `ProductDetail`'e
  verir. `app/urunler/` altında durduğu için tasarım sisteminin layout'u onu zaten sarar.
- **Her istekte çizilir.** Adresinde köşeli parantezli bir parça olan sayfa, adreslerini önceden
  listelemedikçe (`generateStaticParams`) istendiği anda çizilir; bu sayfa listelemiyor, yani
  önceden hiçbir şey üretilmez ve build backend'e ihtiyaç duymaz.
- **Cevap `200` değilse** sayfa boş ad ve fiyatlı bir sayfa göstermek yerine hata fırlatır.
  ZEY-15'ten beri istek listeyle aynı 20 sn sınırını taşır ve sayfanın fırlattığını
  `app/urunler/error.tsx` yakalar (product-list spec'i). "Ürün bulunamadı" sayfası ZEY-16.
- **`ProductDetail({ product })`** yukarıdan aşağıya şunları gösterir (taslak 03):
  - sayfa yolu: `/urunler`'e giden "Ürünler" bağlantısı, ardından ürünün adı ve miktarı, düz
    metin (`Ürünler / Natürel Sızma Zeytinyağı 1 L`), etiketi "Sayfa yolu" olan bir `nav` içinde
  - büyük fotoğraf, `alt`'ı ürünün adı
  - ad, sayfanın tek `h1`'i
  - birimiyle miktar ve fiyat, karttakiyle aynı biçimlerde (`1 L`, `450,00 TL`)
  - "Açıklama" başlığı ve açıklama, satır sonları korunarak
  - ZEY-17'den beri "Adet" seçici ve "Sepete ekle" (`AddToCart`, bkz. sepet spec'i)
  Veri çekmez.
- **`ProductCard`** `/urunler/{slug}`'a giden bir bağlantı olur. Kartın tamamı bağlantıdır,
  yani hem fotoğraf hem ad sayfayı açar. Bağlantılar Next.js'in `Link`'ini kullanır; sayfayı tam
  yeniden yükleme olmadan açar.
- **`Product` tipine** `slug` eklenir; `ProductDetail` tipi ona `description` ekler.
- **Dar ekranlar:** fotoğraf ve metin geniş ekranda yan yana durur, dar ekranda alt alta,
  önce fotoğraf.

### Veri

`products` tablosuna iki yeni sütun:

| Sütun | Tip | Kural |
|---|---|---|
| `slug` | `varchar(255)` | boş olamaz, benzersiz (kısıt `products_slug_key`) |
| `description` | `text` | boş olamaz |

Benzersizlik kısıtının adı sabittir; böylece Hibernate aşağıda elle oluşturulanı tanır ve ikinci
bir tane eklemez.

Örnek satırlar, seed'in yeni bir veritabanına yazdığı haliyle:

| id | slug | description |
|---|---|---|
| 1 | `naturel-sizma-zeytinyagi-1l` | geçici |
| 2 | `naturel-sizma-zeytinyagi-5l` | geçici |
| 3 | `cig-badem-500g` | geçici |

`data.sql`'deki açıklamalar gerçek metinler yazılana kadar geçicidir. Yeni bir metin o zaman
`data.sql`'e ve elle, var olan her veritabanına girer (seed satırları güncellemez).

**Var olan veritabanları** (yerel `zeydem`, yerel `zeydem_test`, Neon) bu satırları yeni
sütunlar olmadan zaten tutuyor. Hibernate sütunları ekler ama doldurmaz; seed de var olan
satırlara dokunmaz. Bu yüzden satırlar bir kez, elle, iki adımda doldurulur:

```sql
-- Adım 1: yeni backend bu veritabanında ilk kez açılmadan önce.
ALTER TABLE products ADD COLUMN slug varchar(255), ADD COLUMN description text;
UPDATE products SET slug = 'naturel-sizma-zeytinyagi-1l', description = '…' WHERE id = 1;
UPDATE products SET slug = 'naturel-sizma-zeytinyagi-5l', description = '…' WHERE id = 2;
UPDATE products SET slug = 'cig-badem-500g',              description = '…' WHERE id = 3;
ALTER TABLE products ADD CONSTRAINT products_slug_key UNIQUE (slug);

-- Adım 2: yeni backend bu veritabanında bir kez açıldıktan sonra.
ALTER TABLE products ALTER COLUMN slug SET NOT NULL, ALTER COLUMN description SET NOT NULL;
```

- **Neden iki adım:** yeni kod yayınlanana kadar Render'da eski backend çalışmaya devam eder ve
  uykudan her uyandığında yeniden açılır. Onun seed'i satırları slug'sız ekler. `NOT NULL`
  önceden konmuşsa bu ekleme hata verir ve eski backend açılmaz.
- **Başka bir satır** (elle eklenmiş bir ürün) varsa, adım 1'de ona da slug ve açıklama verilir;
  yoksa adım 2 hata verir.
- Yerelde iki adım arka arkaya çalıştırılabilir.

## Ön koşullar ve son koşullar

**Önce:**
- Backend açılmıştır ve `products`'taki her satırın bir slug'ı ve açıklaması vardır.
- `BACKEND_URL` Next.js sunucusunda tanımlıdır.

**Sonra:**
- `GET /products/{slug}` hiçbir veriyi değiştirmemiştir.

## Değişmezler

- Her ürünün tam olarak bir slug'ı vardır ve iki ürün aynı slug'ı paylaşamaz: veritabanı
  reddeder.
- Liste cevabında `description` yok, yalnızca tek ürün cevabında var; hiçbir cevap kontratında
  sayılmayan bir alan taşımaz.
- Tarayıcı backend'i hiç çağırmaz: detay sayfası da liste gibi veriyi sunucuda çeker.
- Controller'lar servisleri, servisler repository'leri çağırır (ArchUnit, karar 004).

## Hata durumları

- **Bilinmeyen slug:** backend yukarıdaki gibi `404` döner. Sayfa hata fırlatır ve ZEY-15'ten
  beri ziyaretçi "Ürünler şu an yüklenemedi." görür (`app/urunler/error.tsx`). Eksik bir ürün
  için bu metin yanlış; "Ürün bulunamadı" sayfası ZEY-16.
- **Veritabanı cevap vermiyor:** `ProblemDetail` ile `500`, yeniden deneme yok. Sayfa hata
  fırlatır ve ziyaretçi aynı mesajı görür.
- **Backend cevap vermiyor:** ZEY-15'ten beri istek 20 sn sonra iptal edilir, sayfa hata fırlatır
  ve ziyaretçi aynı mesajı görür. Product-list spec'indeki "Hata durumları"na bakın.

## Kontroller

Backend:
- Örnek ürünler varken `GET /products/naturel-sizma-zeytinyagi-1l` çağrılınca → cevap `200`
  olur; tam olarak `id`, `slug`, `name`, `photoUrl`, `price`, `amount`, `unit`, `description`
  alanlarını ve örnek ürün 1'in değerlerini taşır.
- Örnek ürünler varken `GET /products` çağrılınca → her ürün tam olarak `id`, `slug`, `name`,
  `photoUrl`, `price`, `amount`, `unit` alanlarını örnek slug'larla taşır; `description` olmaz.
- `zeytin-ezmesi` slug'lı bir ürün yokken `GET /products/zeytin-ezmesi` çağrılınca → cevap `404`,
  `Content-Type: application/problem+json`, title `Not Found`, status `404` ve instance
  `/products/zeytin-ezmesi` olur.
- `cig-badem-500g` slug'lı bir ürün varken aynı slug'la ikinci bir satır eklenince → veritabanı
  reddeder.
- Backend bir kez açılmışken seed yeniden çalışınca → tabloda hâlâ üç örnek ürün vardır
  (ZEY-12'den değişmeyen kontrol).

Frontend:
- Bir ürün listesi varken `ProductGrid` çizilince → her kart `/urunler/{kendi slug'ı}`'na giden
  bir bağlantı olur.
- Bir ürün verilmişken `ProductDetail` çizilince → adı başlık olarak, `1 L`, `450,00 TL`,
  açıklamayı, `alt`'ı ad olan bir görseli ve `/urunler`'e giden "Ürünler" bağlantısını gösterir.
- Adres `/urunler/cig-badem-500g` ve backend ürünle cevap verirken sayfa çizilince →
  `${BACKEND_URL}/products/cig-badem-500g` çağrılmış olur ve sayfa ürünü gösterir.
- Backend `404` dönerken sayfa çizilince → sayfa hata fırlatır.
- Adres `/urunler/cig-badem-500g` iken sayfa çizilince → istek 20 sn sınırını taşır (ZEY-15).

Yayında:
- Yayındaki sitede `/urunler`'de bir karta tıklayınca → ürünün sayfası `/urunler/{slug}`
  adresinde açılır.
- O adresi yeni bir sekmede açınca → aynı sayfa gelir.

## Çalışmaya devam etmesi gerekenler

- `/urunler` önceki üç kartı aynen gösterir: mevcut testleri ve gözle.
- Ana sayfa `/`'ye dokunulmaz.
- `backend/`'de `./mvnw test`; `frontend/`'de `npm test`, `npm run lint` ve `npm run build`.

## Kapsam dışı

"Ürün bulunamadı" sayfası (ZEY-16), adet alanı ve "Sepete ekle" (ZEY-17), stok ve "Tükendi"
(ZEY-19), birden fazla fotoğraf, aynı ürünün boyutları arasında geçiş, taslaktaki üst ve alt
bölüm ile ana sayfanın zeytinyağı bölümleri (ZEY-34), ürüne özel sayfa başlığı, slug'ı sonradan
değiştirme (ve eski adresi yönlendirme).

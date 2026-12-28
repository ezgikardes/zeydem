# Sepet

Sepet biletleri (ZEY-17..22) bu spec'i paylaşır; her biri bir bölüm ekler. Sepet tarayıcıda
yaşar. İçindeki fiyatlar yalnızca gösterim içindir: sipariş verilirken sunucu onları yeniden
hesaplar (ZEY-25).

# ZEY-17: Ziyaretçi ürün sayfasından sepete ekler, header'daki sayı artar

Issue: #28 · Jira: ZEY-17 · Çizim: `docs/features/design/sketches/03-product-detail.png`

Ziyaretçi bir ürün sayfasında adet seçer ve "Sepete ekle"ye basar. Her `/urunler` sayfasının
üstündeki header "Sepet (n)" gösterir; `n` sepette kaç ürün olduğudur. Sepet yalnızca bellekte
tutulur: site içi bağlantılarla sayfalar arasında gezmek onu korur, sayfa yenilemek boşaltır
(korumak ZEY-18).

## Arayüz

### Sepet satırı

Sepet, her ürün için bir satır olan bir listedir. Satır, sepet sayfasının (ZEY-20) göstereceği
bilgileri kopyalar; o sayfa backend'e yeniden sormak zorunda kalmaz.

| Alan | Tip | Örnek | Anlamı |
|---|---|---|---|
| `id` | number | `1` | Ürünün id'si. Satırları ayırır, sipariş (ZEY-25) bunu gönderir |
| `slug` | string | `"naturel-sizma-zeytinyagi-1l"` | Ürün sayfasına geri bağlantı için |
| `name` | string | `"Natürel Sızma Zeytinyağı"` | Üründeki gibi |
| `photoUrl` | string | `"/products/zeytinyagi-1l.png"` | Üründeki gibi |
| `amount`, `unit` | number, string | `1`, `"L"` | Üründeki gibi |
| `price` | string | `"450.00"` | Üründeki gibi; yalnızca gösterim, ödeme için toplanmaz |
| `quantity` | number | `2` | Bu üründen kaç tane; 1 ile 10 arası tam sayı |

- **Neden `slug` değil `id`:** id hiç değişmez; slug bir gün düzeltilebilir (product-detail
  spec). product-detail spec'i de id'yi sepetin kimliği olarak anıyor.
- Tipin adı `CartLine`, reducer'ın yanında `src/lib/cart.ts` içinde.

### Reducer

`src/lib/cart.ts` içinde `cartReducer(lines, action)`: React'siz düz bir fonksiyon, bu yüzden
hiçbir şey render etmeden test edilir. Kendisine verilen listeyi değiştirmez; yenisini döner.

Bu bilette tek eylem var:

```ts
{ type: "add", product: Product, quantity: number }
```

- **Sepette olmayan ürün:** sona verilen adetle yeni bir satır eklenir.
- **Sepette olan ürün** (aynı `id`): yeni satır açılmaz; adet toplanır ama 10'u geçmez. Satırın
  diğer alanları olduğu gibi kalır.
- `cartCount(lines)` adetlerin toplamını döner: header'ın gösterdiği sayı.

### `CartProvider` ve `useCart()`

- `CartProvider` (`src/components/CartProvider.tsx`, `"use client"`) satırları
  `useReducer(cartReducer, [])` ile tutar ve onları, bir de `add(product, quantity)`
  fonksiyonunu, altındaki bileşenlere React Context ile verir.
- Kök layout'ta (`app/layout.tsx`) `body`'nin içeriğini sarar, çünkü sepet sayfası (ZEY-20)
  `/urunler` dışında olacak. Ziyaretçi `Link` ile sayfa değiştirdiğinde layout yeniden render
  edilmez, sepet de bu geçişte korunur.
- `useCart()` `{ lines, count, add }` döner. `CartProvider` dışında çağrılırsa hata fırlatır:
  eksik provider sessizce 0'da kalan bir sepet olarak değil, hemen bir hata olarak görünür.

### `SiteHeader`

`src/components/SiteHeader.tsx`, `"use client"` (sepeti okur). `app/urunler/layout.tsx`
tarafından sayfanın üstünde, tasarım sisteminin içinde render edilir. Çizime göre:

- solda `/`'a giden bağlantı olarak "Zeydem"
- sağda `/urunler`'e giden "Ürünler" bağlantısı, ardından "Sepet (n)"
- "Sepet (n)" sepet sayfası gelene kadar (ZEY-20) düz yazı
- hepsi bir `header` içinde, bağlantılar "Ana menü" etiketli bir `nav` içinde

Tasarım sistemi bu bileşene `Header` diyor. Ana sayfada zaten bir `Header.jsx` var; bu yüzden
ZEY-34 ana sayfayı tasarım sistemine taşıyana kadar bunun adı `SiteHeader`.

### `QuantityInput`

`src/components/QuantityInput.tsx`, `"use client"`. Prop'lar: `value`, `onChange(next)`.

- "Adet" etiketinin altında bir "−" butonu, sayı ve bir "+" butonu.
- "−" 1'de, "+" 10'da pasif. Ekran okuyucular için butonların adı "Azalt" ve "Artır", çünkü
  tek başına "−" ve "+" pek bir şey söylemiyor.
- Durum tutmaz: değeri üst bileşen tutar. Tek başına test edilebilmesini bu sağlar.

### `AddToCart`

`src/components/AddToCart.tsx`, `"use client"`. Prop: `product`.

- Seçilen adedi tutar (1'den başlar), `QuantityInput`'u ve bir "Sepete ekle" butonunu gösterir
  (birincil buton: `--brand` üstünde `--bg`).
- Butona basmak `add(product, quantity)`'yi çağırır. Seçici sonrasında değerini korur.
- `ProductDetail` onu açıklamanın altında render eder (çizim 03). `ProductDetail`'in kendisi
  sunucu bileşeni olarak kalır; tarayıcıda yalnızca `AddToCart` ve içindekiler çalışır.

## Ön koşullar ve son koşullar

**Önce:**
- Ürün sayfası backend'den bir ürün yüklemiştir (ZEY-13).

**`q` adetle "Sepete ekle"ye basıldıktan sonra:**
- Sepette o ürünün `id`'siyle tam bir satır vardır ve adedi `min(eski adet + q, 10)`'dur
  (yeni ürün için eski adet 0).
- Header yeni toplamı gösterir.

## Değişmezler

- Her `id` için en fazla bir satır.
- Ürün başka alanlar taşısa da satırda tam olarak tablonun alanları olur.
- Her satırın adedi 1 ile 10 arası bir tam sayı.
- Bu bilette sepet backend'le hiç konuşmaz ve içindeki hiçbir şey bir yere gönderilmez.
- Bileşenler veri çekmez; ürün `AddToCart`'a prop olarak gelir (frontend kuralları).

## Hata durumları

- **10'u geçecek bir adet:** satır 10'da durur. Bu bilette mesaj yok; header ziyaretçinin
  istediğinden daha az artar.
- **Seçiciden 1–10 dışında bir adet:** olamaz, butonlar sınırlarda pasif. Reducer bunu
  yeniden kontrol etmez.
- **Sayfa yenileme ya da yeni sekme:** sepet boş. ZEY-18'e kadar beklenen bu.
- **Backend cevap vermiyor:** yeni bir durum yok. Ürün sayfası eskisi gibi hata verir (ZEY-15)
  ve "Sepete ekle" görünmez.

## Kontroller

Reducer:
- Sepet boşken 1. üründen 2 tane eklenince → sepette tek satır olur: 1. ürün, adet 2; ürünün
  slug, ad, foto, miktar, birim ve fiyatıyla.
- Sepette 1. üründen 2 tane varken 1 tane daha eklenince → yine tek satır olur, adet 3.
- Sepette 1. üründen 2 tane varken 3. üründen 1 tane eklenince → iki satır olur, `cartCount` 3.
- Sepette 1. üründen 8 tane varken 5 tane daha eklenince → adet 10'da kalır.
- Sepet boşken açıklamasıyla birlikte bir ürün eklenince (ürün sayfası böyle gönderir) → satırda
  yalnızca yukarıdaki tablonun alanları olur, `description` olmaz.
- Sepete bir şey eklenince → reducer'a verilen liste değişmemiş olur.

`QuantityInput`:
- Değer 1'ken → "Azalt" pasif.
- Değer 10'ken → "Artır" pasif.
- Değer 3'ken "Artır"a basılınca → `onChange` 4 alır; "Azalt"a basılınca → 2 alır.

Birlikte (`SiteHeader` ve `AddToCart` aynı `CartProvider` içinde):
- Sepet boşken → header "Sepet (0)" gösterir; "Zeydem" `/`'a, "Ürünler" `/urunler`'e gider.
- Sepet boşken adet 2 yapılıp "Sepete ekle"ye basılınca → header "Sepet (2)" olur; 1 adetle
  yeniden basılınca → "Sepet (3)".
- `CartProvider` yokken `useCart()` çağrılınca → hata fırlatır.

Canlı:
- Yayındaki sitede bir üründen 2, başka birinden 1 tane ekleyip site bağlantılarıyla ürünler
  arasında gezince → header "Sepet (3)" göstermeye devam eder.

## Hâlâ çalışmalı

- `ProductDetail` aynı ad, foto, fiyat, açıklama ve sayfa yolunu gösterir: mevcut testleri,
  artık bir `CartProvider` içinde render ediliyor.
- `/urunler` aynı kartları gösterir, artık header'ın altında.
- Ana sayfa `/` kendi header'ını korur ve aynı görünür: provider hiçbir HTML eklemez.
- `frontend/` içinde `npm test`, `npm run lint` ve `npm run build`.

## Kapsam dışı

Sayfa yenilenince sepetin korunması (ZEY-18), stok ve "Tükendi" (ZEY-19), sepet sayfası ve
"Sepet (n)"in bağlantı olması (ZEY-20), sepette adet değiştirme ve satır çıkarma (ZEY-21,
ZEY-22), 10 sınırına gelindiğinde mesaj, ekledikten sonra onay, Hakkımızda/İletişim bağlantıları
ve header'ın tüm sitede olması (ZEY-34), liste kartından ekleme.

# ZEY-18: Sayfa yenilense de ziyaretçinin sepeti kaybolmaz

Issue: #30 · Jira: ZEY-18

Sepet her değiştiğinde tarayıcının `localStorage`'ına kaydedilir, site açılınca oradan geri
okunur. Sayfayı yenilemek, yeni sekme açmak ya da tarayıcıyı kapatıp açmak sepeti korur. Hiçbir
şey tarayıcıdan dışarı çıkmaz.

## Arayüz

### Kayıt

- **Anahtar:** `zeydem-cart-v1`. `v1`, satırın biçimi ileride değişirse yeni bir anahtar
  kullanılabilsin, eski kayıtlar yanlış okunmak yerine kenarda kalsın diye var.
- **Değer:** sepet satırları JSON dizisi olarak; her satırda tam olarak ZEY-17 tablosunun
  alanları, sepetteki sırayla. Boş sepet `[]` olarak kaydedilir.

```json
[{"id":1,"slug":"naturel-sizma-zeytinyagi-1l","name":"Natürel Sızma Zeytinyağı",
  "photoUrl":"/products/zeytinyagi-1l.png","amount":1,"unit":"L","price":"450.00","quantity":2}]
```

### `loadCart()` ve `saveCart(lines)`

`src/lib/cartStorage.ts` içinde, `CART_KEY` ile birlikte. Düz fonksiyonlar, React yok.

- `loadCart(): CartLine[]` kaydı okur ve satırlarını döner. Kayıt yoksa, değer geçerli JSON
  değilse, dizi değilse ya da satırlardan **herhangi biri** aşağıdaki kurallara uymuyorsa `[]`
  döner. Tek bozuk satır bütün sepeti boşaltır: yarım sepet ziyaretçiye hata gibi görünür, boş
  sepet temiz bir başlangıç gibi.
- Bir satır geçerlidir: `id` ve `amount` sayıysa; `slug`, `name`, `photoUrl`, `unit` ve `price`
  metinse; `quantity` 1'den 10'a tam sayıysa ve aynı `id`'li başka satır yoksa. Tablo dışındaki
  alanlar atılır; okunan satırda tam olarak tablonun alanları olur.
- `saveCart(lines)` satırları `CART_KEY` altına yazar.
- İkisi de hata fırlatmaz. `localStorage`'a ulaşılamazsa ya da reddederse (gizli pencere,
  kapalı site verisi, dolu depo) `loadCart()` `[]` döner, `saveCart()` hiçbir şey yapmaz.

### Reducer

Bir yeni eylem:

```ts
{ type: "load", lines: CartLine[] }
```

Sepeti verilen satırlarla değiştirir. Provider kayıtlı sepeti bununla yerine koyar.

### `CartProvider`

- **Okuma:** ilk çizimden sonra, bir effect içinde provider `loadCart()`'ı çağırır ve `load`
  gönderir. Daha önce değil: sayfa önce `localStorage`'ı olmayan sunucuda çizilir, tarayıcının
  ilk çizimi onunla aynı olmalıdır. Bu yüzden header bir an "Sepet (0)" gösterir, sonra kayıtlı
  sayıya geçer. Bu kabul edildi.
- **Yazma:** satırlar her değiştiğinde provider `saveCart(lines)`'ı çağırır, ama yalnızca
  okumadan sonra. Daha önce yazmak, başlangıçtaki boş sepeti kayıtlı olanın üzerine yazardı.
- Okumanın hemen ardından sepet bir kez yazılır; böylece bozuk bir kayıt hemen `[]` olur.

## Ön koşullar ve son koşullar

**Önce:**
- ZEY-17'deki provider kök layout'ta.

**Sepetteki her değişiklikten sonra (kayıtlı sepet okunduktan sonra):**
- `localStorage` kullanılabiliyorsa `zeydem-cart-v1` sepetle aynı satırları tutar.

**Site açıldıktan sonra:**
- Kayıt geçerliyse sepette kayıtlı satırlar olur; değilse sepet boştur ve kayıtta `[]` yazar.

## Değişmezler

- ZEY-17'deki her şey, depodan okunan sepet için de geçerli: her `id` için bir satır, yalnızca
  tablonun alanları, 1–10 arası adetler.
- Kayıt okunmadan asla yazılmaz.
- `localStorage`'daki bir sorun sayfada asla hata olarak görünmez.

## Hata durumları

- **Kayıt yok** (ilk ziyaret): sepet boş başlar.
- **Bozuk kayıt** (JSON değil, dizi değil, kurala uymayan satır): sepet boş başlar, kaydın
  üzerine `[]` yazılır.
- **`localStorage` kullanılamıyor:** sepet ZEY-17'deki gibi bellekte çalışır; yenileme boşaltır.
- **Depo dolu:** yazma atlanır; bellekteki sepet doğrudur, kayıtlı olan eskidir.

## Bilinen sınırlar

- **İki sekme:** her sekme kaydı açılırken bir kez okur. İki sekme açıkken birinin eklediğini
  diğerinin bir sonraki değişikliği ezer. Sekmeler arası anlık eşleme kapsam dışı.
- **Eski fiyatlar:** kayıtlı satır eklendiği andaki fiyatı tutar. Yalnızca gösterim içindir;
  sipariş fiyatını sunucu hesaplar (ZEY-25).
- **Süre yok:** kayıtlı sepet, ziyaretçi değiştirene ya da site verisini silene kadar kalır.
- **İlk an:** yukarıda dendiği gibi header okumaya kadar "Sepet (0)" gösterir.

## Kontroller

`loadCart()` ve `saveCart()`:
- Kayıt yokken → `loadCart()` `[]` döner.
- Sepet `saveCart()` ile kaydedilmişken → `loadCart()` aynı satırları döner.
- Kayıt geçerli JSON değilken → `loadCart()` `[]` döner.
- Kayıt JSON olup dizi değilken → `loadCart()` `[]` döner.
- Kayıtta bir geçerli satır ve adedi 11 olan bir satır varken → `loadCart()` `[]` döner. Adedin
  0 olması, eksik alan, sayı olan fiyat ve aynı `id`'li iki satır için de aynısı.
- Geçerli bir satırda fazladan bir alan varken → geri okunan satırda o alan olmaz.
- `localStorage` hata fırlatırken → `loadCart()` `[]` döner, `saveCart()` hata fırlatmaz.

Reducer:
- Sepette bir satır varken iki başka satırla `load` gönderilince → sepet o iki satır olur.

`CartProvider` (ZEY-17'deki gibi `SiteHeader` ve `AddToCart` ile):
- Bir üründen 2 tane kayıtlıyken provider açılınca → header "Sepet (2)" gösterir.
- `localStorage` boşken 2 tane eklenince → kayıtta adedi 2 olan o tek satır olur.
- Kayıt bozukken provider açılınca → header "Sepet (0)" gösterir, kayıt `[]` olur.

Canlı:
- Yayındaki sitede 2 ürün ekleyip sayfayı yenileyince → header "Sepet (2)" gösterir; tarayıcıyı
  kapatıp siteyi yeniden açınca da öyle.
- Yayındaki sitede geliştirici araçlarında `zeydem-cart-v1` bozulup yenilenince → sayfa hata
  göstermez, "Sepet (0)" görünür.

## Hâlâ çalışmalı

- ZEY-17 kontrolleri. Testleri her testten önce `localStorage`'ı temizler; böylece bir testin
  sepeti sonrakine sızmaz.
- `frontend/` içinde `npm test`, `npm run lint` ve `npm run build`.

## Kapsam dışı

Sekmeler arası anlık eşleme, sepetin hesaba ya da sunucuya kaydedilmesi, kayıtlı fiyatların
güncellenmesi (ZEY-25), süresi dolan sepet, bozuk kayıt atıldığında mesaj.

# ZEY-20: Ziyaretçi sepet sayfasında ürünleri, adetleri ve toplamı görür

Issue: #32 · Jira: ZEY-20 · Çizim: `docs/features/design/sketches/04-cart.png`

`/sepet` sepette ne olduğunu gösterir: her satır için bir sıra, altta toplam. Header'daki
"Sepet (n)" bu sayfaya bağlantı olur. Sayfada henüz bir şey değiştirilemez (ZEY-21, ZEY-22).
Fiyatlar kaydedilmiş sepetten gelir; sayfa backend'e sormaz.

## Arayüz

### Route group `(magaza)`

Ürünler sayfasıyla sepet sayfası aynı header'ı paylaşsın diye ikisi, adrese eklenmeyen ortak
bir klasöre konur.

- **Neden:** Next.js'te klasör adresin bir parçasıdır, klasördeki `layout.tsx` de altındaki
  bütün sayfaları sarar. Header `app/urunler/layout.tsx`'te olduğu için `app/sepet/`'teki bir
  sayfa onu almazdı. Header'ı kök layout'a koymak ana sayfaya ikinci bir header verirdi; layout'u
  kopyalamak aynı kodu iki yerde tutardı.
- **Nasıl:** adı parantez içinde olan klasör bir *route group*'tur: Next.js onu adrese eklemez.
  `magaza` yalnızca alışveriş sayfalarının etiketi; ziyaretçi onu hiç görmez.
- **Refactor:** ayrı commit'te, davranış değişmeden.

```
app/
├── layout.tsx              her sayfayı sarar (CartProvider), değişmez
├── page.tsx                /  (grubun dışında, ZEY-34'e kadar kendi header'ı)
└── (magaza)/               adrese eklenmez
    ├── layout.tsx          tasarım sistemi + SiteHeader (eskiden app/urunler/layout.tsx)
    ├── urunler/            /urunler, /urunler/<slug>  (aynı adresler)
    └── sepet/page.tsx      /sepet  (yeni)
```

### Para: `src/lib/money.ts`

Fiyat en çok iki ondalıklı bir metindir (karar 005). Sayfa fiyatları toplamak için onları tam
kuruşa çevirir, tam sayılarla toplar ve çarpar, sonucu yeniden metne çevirir.

- `PRICE_PATTERN`: rakamlar, isteğe bağlı bir nokta ve bir ya da iki rakam. `"450.00"`, `"400.5"`
  ve `"400"` uyar; `"abc"`, `"4.5.0"`, `"-1"` ve `""` uymaz.
- `toKurus(price: string): number`: `"450.00"` → `45000`, `"400.5"` → `40050`, `"400"` →
  `40000`. Rakamlardan metin olarak kurulur; `parseFloat` ya da `Number(price) * 100` kullanılmaz
  (`Number("4.35") * 100` = `434.99999999999994`). `PRICE_PATTERN`'e uymayan fiyatta hata
  fırlatır: burada bozuk fiyat bir hatadır, sesli olanı daha çabuk bulunur.
- `fromKurus(kurus: number): string`: `304000` → `"3040.00"`, backend'in gönderdiği biçimde;
  böylece sonuç mevcut `formatPrice`'tan geçer. Sitedeki her fiyat için tek biçimleyici.

JavaScript'te tam sayılar 2^53'e (yaklaşık 9 × 10^15) kadar kesindir. En büyük satır
10 × 99.999.999,99 TL (karar 005) = yaklaşık 10^11 kuruş, bunun çok altında.

### Toplamlar: `src/lib/cart.ts`

- `lineTotal(line): number` = `toKurus(line.price) × line.quantity`, kuruş olarak.
- `cartTotal(lines): number` = satır toplamlarının toplamı, kuruş olarak; boş sepette `0`.

### Kayıtlı fiyat: `loadCart()`

ZEY-18'in satır kurallarına bir kural eklenir: `price` `PRICE_PATTERN`'e uymalı. `"abc"` gibi
fiyatlı bir satır, her bozuk satır gibi sepeti boşaltır. Böylece `toKurus`'a gelen her fiyat
geçerlidir.

### `CartProvider` ve `useCart()`

`useCart()` `loaded`'ı da döndürür: kaydedilmiş sepet okunana kadar (ZEY-18) `false`, sonra
`true`. Sayfa "henüz okunmadı" ile "boş"u ayırmak için buna ihtiyaç duyar.

### `CartContents`

`src/components/CartContents.tsx`, `"use client"` (sepeti okur). Sayfa,
`app/(magaza)/sepet/page.tsx`'teki `CartPage`, onu bir `main` içinde gösterir: sayfalar `…Page` diye
adlandırılır (`ProductsPage`, `ProductPage`), içlerindeki bileşenler ne gösterdiklerine göre. Çizime göre:

- Her zaman bir "Sepetim" başlığı (`h1`).
- **Okumadan önce** (`loaded` `false`): yalnızca başlık. Sunucu da bunu üretir; ziyaretçi bir an
  bile yanlış sepet görmez.
- **Okuduktan sonra, sepet boş:** yalnızca başlık. "Sepetiniz boş" mesajı ZEY-22'de.
- **Okuduktan sonra, satır var:** "Ürün", "Birim fiyat", "Adet", "Toplam" sütunlu bir tablo.
  Sepet sırasıyla her satır için bir sıra:
  - **Ürün:** foto (`alt` = ad), `/urunler/<slug>`'a bağlantı olarak ad, altında miktar
    (`formatAmount`, ör. `1 L`).
  - **Birim fiyat:** `formatPrice(line.price)`.
  - **Adet:** sayı olarak adet ("−"/"+" düğmeleri ZEY-21'de).
  - **Toplam:** `formatPrice(fromKurus(lineTotal(line)))`.
- Tablonun altında "Toplam" ve `formatPrice(fromKurus(cartTotal(lines)))`.
- Tablo, çünkü içerik bir tablo: birbirine ait sıralar ve sütunlar. Ekran okuyucular her hücreyi
  sütun adıyla okur.

### `SiteHeader`

"Sepet (n)" `/sepet`'e giden bir `Link` olur; metin ve stil aynı.

## Ön koşullar ve son koşullar

**Önce:**
- Sepet provider'ı (ZEY-17) ve kayıtlı sepet (ZEY-18) eskisi gibi çalışır.

**Sepet okunduktan sonra, `/sepet`'te:**
- Her sepet satırı için o satırın değerleriyle bir sıra vardır.
- Gösterilen toplam, bütün satırların adet × fiyat toplamına tam olarak eşittir.

## Değişmezler

- Hiçbir fiyat ondalıklı sayıyla hesaplanmaz; `Number()` hâlâ yalnızca `formatPrice` içinde,
  göstermek için kullanılır.
- Sayfa backend'le hiç konuşmaz.
- Sepet okunmadan sepete dair bir şey gösterilmez.

## Hata durumları

- **Kayıtlı sepette bozuk fiyat:** `loadCart()` sepeti boşaltır (yukarıdaki kural); sayfa
  yalnızca başlığı gösterir.
- **`toKurus`'a uymayan fiyat gelir:** hata fırlatır. Site üzerinden olamaz: fiyatlar backend'den
  ya da denetlenmiş kayıttan gelir.
- **Yüklenmeyen foto:** tarayıcı `alt` metnini gösterir; sıra kalır.
- **`localStorage` kullanılamaz:** sayfa, ZEY-18'deki gibi bellekteki sepeti gösterir.

## Bilinen sınırlar

- **Kayıttaki fiyatlar:** sayfa, satırın kaydedildiği fiyatı gösterir. Kayıt elle
  değiştirildiyse ziyaretçi o fiyatı ve ondan çıkan toplamı görür. Sipariş fiyatını sunucu
  hesaplar (ZEY-25); bu yalnızca o tarayıcıda görüneni değiştirir.
- **İlk an:** okumaya kadar yalnızca başlık görünür; header ZEY-18'deki gibi "Sepet (0)" gösterir.

## Kontroller

`toKurus()` ve `fromKurus()`:
- `"450.00"` verilince → `toKurus` `45000` döner; `"400.5"` → `40050`; `"400"` → `40000`;
  `"4.35"` → `435`.
- `"abc"`, `"4.5.0"`, `"-1"` ya da `""` verilince → `toKurus` hata fırlatır.
- `304000` verilince → `fromKurus` `"3040.00"` döner; `5` → `"0.05"`; `0` → `"0.00"`.

Toplamlar:
- `"450.00"` × 1, `"1950.00"` × 1 ve `"320.00"` × 2 varken → bademin `lineTotal`'ı `64000`,
  `cartTotal` `304000` olur ve `3.040,00 TL` diye gösterilir.
- Sepet boşken → `cartTotal` `0` olur.

`loadCart()`:
- Kayıtta fiyatı `"abc"` olan bir satır varken → `loadCart()` `[]` döner.
- Kayıtta fiyatı `"400"` olan bir satır varken → satır okunur.

`CartContents` (bir `CartProvider` içinde, sepet çizimden önce `localStorage`'a kaydedilmiş):
- Yukarıdaki üç satır varken → tabloda üç sıra olur; badem sırası "Çiğ Badem", `500 g`,
  `320,00 TL`, `2` ve `640,00 TL` gösterir; sayfada "Toplam" ve `3.040,00 TL` görünür.
- Üç satır varken → "Çiğ Badem" `/urunler/<slug'ı>`'na bağlanır, fotosunun alt metni "Çiğ Badem"
  olur.
- Sepet boşken → sayfa "Sepetim" gösterir, tablo olmaz.

`SiteHeader`:
- Sepet ne olursa olsun → "Sepet (n)" `/sepet`'e bağlantıdır.

Canlı:
- Yayındaki sitede 1 L zeytinyağı, 5 L zeytinyağı ve 2 badem ekleyip "Sepet (4)"e tıklayınca →
  `/sepet` aynı header'ın altında üç sıra ve "Toplam 3.040,00 TL" gösterir.
- Yayındaki sitede `/sepet` yenilenince → aynı sıralar geri gelir, öncesinde başka bir sepet
  görünüp kaybolmaz.

## Hâlâ çalışmalı

- `/urunler` ve `/urunler/<slug>`: aynı adresler, aynı header, aynı sayfalar. Testleri klasörle
  taşınır ve import yolları dışında değişmeden geçer.
- ZEY-17 ve ZEY-18 kontrolleri.
- `frontend/` içinde `npm test`, `npm run lint` ve `npm run build`; build `/sepet`, `/urunler` ve
  `/urunler/[slug]`'ı listeler.

## Kapsam dışı

Adet değiştirmek (ZEY-21), "Çıkar" ve boş sepet mesajı (ZEY-22), "Ödemeye geç" ve ödeme (F3),
kargo ücreti, indirim, kayıtlı fiyatların güncellenmesi (sipariş fiyatını sunucu hesaplar,
ZEY-25), site footer'ı, ana sayfadaki header (ZEY-34).

# ZEY-21: Ziyaretçi sepetteki bir ürünün adedini artırır ya da azaltır

Issue: #35 · Jira: ZEY-21 · Çizim: `docs/features/design/sketches/04-cart.png`

`/sepet`'te her sıranın adedi ZEY-17'deki "−"/"+" seçicisine dönüşür. Değişiklik sıranın
toplamına, sepet toplamına ve header'a hemen yansır, sepetteki her değişiklik gibi kaydedilir
(ZEY-18). Sınırlar ürün sayfasındakiyle aynı: 1–10.

## Arayüz

### Reducer

Bir yeni işlem:

```ts
{ type: "setQuantity", id: number, quantity: number }
```

- O `id`'li satırın adedi verilen değer olur. Diğer satırlar ve satırın diğer alanları olduğu
  gibi kalır.
- **1–10 arası tam sayı olmayan bir adet:** sepet değişmeden döner. Seçici böyle bir değer
  gönderemez; reducer yine de reddeder, böylece sepetin kuralı onu kim çağırırsa çağırsın korunur.
- **Sepette olmayan bir `id`:** sepet değişmeden döner. Satır eklemez; eklemek `add`'in işi.
- **Adedi verilen sayıya ayarlar, üstüne eklemez.** Örnek: bademden 2 tane varken "+"ya
  basılınca reducer'a "3 yap" gider, "1 ekle" gitmez. Seçici yeni sayıyı zaten biliyor; böylece
  "+" ve "−" aynı işlemi kullanır.

### `CartProvider` ve `useCart()`

`useCart()` ayrıca `setQuantity(id, quantity)` döner; bu işlemi gönderir. Kaydetmek için yeni bir
şey gerekmez: provider zaten her değişiklikten sonra sepeti yazıyor.

### `QuantityInput`

Seçiciye isteğe bağlı bir `label` ayarı eklenir. Bu ayar seçicinin üstündeki başlığın (`legend`)
metnini belirler.

- **Ürün sayfasında** `label` verilmez. Her şey eskisi gibi: seçicinin üstünde "Adet" yazar.
- **Sepet sayfasında** her sıraya ürünün adıyla bir `label` verilir, örneğin
  "Çiğ Badem 500 g adedi". Bu yazı ekranda görünmez, çünkü sütunun başında zaten "Adet" yazıyor ve
  çizimde sıralarda başlık yok. Ama ekran okuyucu bu yazıyı okur.
- **Neden gerekli:** sepette her sırada bir "Azalt" ve bir "Artır" düğmesi var. Ekran okuyucu
  yalnızca "Artır" deseydi, görme engelli biri hangi ürünü artırdığını bilemezdi. Şimdi
  "Çiğ Badem 500 g adedi, Artır" der.
- Yalnızca ekran okuyucunun okuduğu metin için kullanılan bilinen CSS ile gizlenir
  (`position: absolute`, 1 px boyut, `clip`); `display: none` ile değil, o ekran okuyucudan da
  gizlerdi.
- Seçicinin grubu `position: relative`'dir, böylece gizli başlık onun içinde kalır. Bu olmadan
  başlık sayfaya göre yerleşir; telefonda tablonun kaydırma kutusunun dışına taşar ve bütün
  sayfayı yana kaydırır.

### `CartContents`

- "Adet" hücresi satırın adediyle `QuantityInput` gösterir; `onChange`'i
  `setQuantity(line.id, next)`'i çağırır.
- `label`'ı ad, miktar ve "adedi"dir: `Çiğ Badem 500 g adedi`. Miktar içinde, çünkü iki ürünün adı
  aynı (1 L ve 5 L zeytinyağı).
- **Sabit sütun genişlikleri:** tabloda `table-layout: fixed` var; "Birim fiyat", "Adet" ve
  "Toplam" 160'ar px, `19.500,00 TL` (5 L × 10) ve seçici için yeterli; "Ürün" kalan yeri alır.
  Varsayılan düzende tarayıcı sütunları içeriğe göre ölçer; en geniş satır toplamı değişince
  (`1.920,00 TL` → `2.240,00 TL`) adet değişirken bütün sütunlar birkaç piksel kayıyordu. Tablo en
  az 720 px genişliktedir; daha dar ekranda ZEY-20'deki gibi kendi kutusunda kayar.

## Ön koşullar ve son koşullar

**Önce:**
- Sepet okunmuş (ZEY-18), sayfa sıralarını gösteriyor (ZEY-20).

**Bir sırada "+" ya da "−"ye basılınca:**
- O satırın adedi bir artar ya da bir azalır, hiçbir zaman 1–10 dışına çıkmaz.
- Sıranın toplamı, sepet toplamı ve "Sepet (n)" yeni adedi gösterir.
- `localStorage` kullanılabiliyorsa `zeydem-cart-v1` yeni adedi tutar.

## Değişmezler

- ZEY-17 ve ZEY-18'deki her şey geçerli: her `id` için tek satır, adetler 1–10.
- Adet değiştirmek hiçbir zaman satır eklemez, silmez ya da satırların sırasını değiştirmez.
- Para hâlâ kuruşla hesaplanır (ZEY-20).

## Hata durumları

- **1'de "−", 10'da "+":** düğme pasif; bir şey olmaz.
- **Reducer'a 1–10 dışı bir adet gelirse:** yok sayılır, sepet olduğu gibi kalır.
- **`localStorage` kullanılamıyorsa:** değişiklik sayfada görünür; yenileyince kaybolur, ZEY-18'deki
  gibi.

## Bilinen sınırlar

- **Yerleşim için otomatik test yok:** Jest CSS uygulamaz; sütunların kaydığını ya da sayfanın
  genişlediğini göremez. İkisi de düzeltmeden önce ve sonra tarayıcıda ölçüldü. Bunları koruyan
  tarayıcı testi ZEY-39'da.

## Kontroller

Reducer (sepette 1 L zeytinyağı × 1 ve badem × 2 varken):
- `setQuantity` bademi 3'e ayarlayınca → bademin adedi 3 olur, zeytinyağı satırı değişmez.
- `setQuantity` bademi 1'e ayarlayınca → adedi 1 olur.
- `setQuantity` 0, 11 ya da 2.5 gönderince → sepet değişmez.
- `setQuantity` sepette olmayan bir `id` gönderince → sepet değişmez.

`QuantityInput`:
- `label` verilmemişken → eskisi gibi "Adet" görünür.
- `label` "Çiğ Badem 500 g adedi" verilmişken → grubun adı "Çiğ Badem 500 g adedi" olur.

`CartContents` (`SiteHeader` ile, ZEY-20'deki sepet çizimden önce kaydedilmiş: 1 L × 1, 5 L × 1,
badem × 2):
- "Çiğ Badem 500 g adedi" grubunda "Artır"a basılınca → badem sırası `3` ve `960,00 TL` gösterir,
  sayfada `3.360,00 TL` görünür, header "Sepet (5)" der, kayıtta bademin adedi 3 olur.
- Badem 2'deyken "Azalt"a basılınca → badem sırası `1` gösterir, o gruptaki "Azalt" pasif olur.
- Badem 10'dayken → o gruptaki "Artır" pasif olur.

Canlı:
- Yayındaki sitede sepette badem × 2 varken `/sepet`'te 3'e çıkarınca → sıra `960,00 TL` gösterir,
  toplam ve header artar; sayfa yenilenince → adet hâlâ 3.

## Hâlâ çalışmalı

- ZEY-17, ZEY-18 ve ZEY-20 kontrolleri; ürün sayfası hâlâ görünen bir "Adet" gösterir.
- `frontend/` içinde `npm test`, `npm run lint` ve `npm run build`.

## Kapsam dışı

Satırı çıkarmak, "Çıkar" ve boş sepet mesajı (ZEY-22), adedi klavyeyle yazmak, adedi stokla
sınırlamak (ZEY-27), bir sınıra ulaşınca mesaj göstermek.

# ZEY-22: Ziyaretçi ürünü sepetten çıkarır; sepet boşsa "Sepetiniz boş" görür

Issue: #37 · Jira: ZEY-22 · Çizim: `docs/features/design/sketches/04-cart.png`

`/sepet`'teki her sıraya bir "Çıkar" düğmesi gelir. Basınca satır sorulmadan hemen gider; toplamlar,
header ve saklanan sepet her değişiklikte olduğu gibi güncellenir (ZEY-18). Sepet boşken sayfa
bunu söyler ve ürünlere geri bağlantı verir.

## Arayüz

### Reducer

Yeni bir işlem:

```ts
{ type: "remove", id: number }
```

- O `id`'li satır çıkarılır; diğer satırlar sıralarını ve alanlarını korur.
- **Sepette olmayan bir `id`:** sepet değişmeden döner.

### `CartProvider` ve `useCart()`

`useCart()` ayrıca `remove(id)` döndürür; işlemi gönderir. Kaydetmek için yeni bir şey gerekmez.

### `CartContents`: "Çıkar" düğmesi

- Çizimdeki gibi "Toplam"dan sonra beşinci bir sütun. Başlığı ekranda bir şey göstermez; ekran
  okuyucular için gizli "Sepetten çıkar" metnini taşır, böylece sütunun yine bir adı olur.
- Tablonun `min-width`'i 800 px, yeni sütun 96 px olur. 720 px'te "Ürün" sütununa 144 px kalırdı;
  foto ve ad için dar.
- Her sırada görünen metni "Çıkar" olan bir `button`, çizimdeki gibi metin bağlantısı görünümünde
  (`--brand`, çerçevesiz). Bağlantı değil düğme: bir iş yapar, bir yere gitmez.
- **Ekran okuyucu için adı:** "Çıkar" ve ardından ekranda gizli ürün adı ve miktarı:
  "Çıkar Çiğ Badem 500 g". Her sırada bir "Çıkar" var ve tek başına hangi ürünün gideceğini
  söylemez (ZEY-21'deki "Artır" sorunu). Görünen kelime adın başında kalır; sesli komut kullanan
  ziyaretçi yine "Çıkar'a tıkla" diyebilir.
- Gizli metin ZEY-21'deki gizli legend ile aynı CSS'i kullanır (`position: absolute`, 1 px,
  `clip`). Düğme `position: relative` olur; seçicinin grubundaki gerekçeyle: gizli metin telefonda
  sayfayı genişletmesin.

### `CartContents`: odak nereye gider

Bir sıra çıkınca düğmesi de onunla gider ve tarayıcı odağı sayfanın başına taşır. Klavye
kullanan biri sonraki sıraya ulaşmak için header'ı yeniden Tab'la geçmek zorunda kalırdı. Bu
yüzden çıkarmadan sonra:

- **Çıkan sıradan sonra bir sıra varsa:** odak o sıranın "Çıkar"ına gider.
- **Çıkan sıra sonuncuysa** (üstünde sıralar kalsa da, sepet boşalsa da): odak "Sepetim"
  başlığına gider. Başlık `tabIndex={-1}` alır: kod odaklayabilir, Tab tuşu yine atlar.
- Yalnızca çıkarmadan sonra. Sayfa açılınca ya da adet değişince odak taşınmaz.
- Nasıl: düğmenin işleyicisi işlemi göndermeden önce odağın nereye gideceğini not eder (sonraki
  satırın `id`'si ya da başlık). React yeni sıraları çizdikten sonra bir effect onu odaklar.
  Düğmeler satır `id`'sine göre ref tutan bir `Map` ile bulunur.

### `CartContents`: boş sepet

- **Okumadan sonra, sepet boşken:** "Sepetim" başlığı, ardından "Sepetiniz boş" ve `/urunler`'e
  giden "Ürünlere göz atın →" bağlantısı olan bir kutu. Tablo yok, toplam yok. ZEY-20'deki
  "yalnızca başlık"ın yerini alır.
- Kutu çizimdeki gibi: çerçeveli (`--line`), metin ortada. Bağlantı bir `Link`.
- **Okumadan önce:** yine yalnızca başlık (ZEY-20). Yoksa dolu sepeti olan ziyaretçi her girişte
  bir an "Sepetiniz boş" görürdü.

## Ön ve son koşullar

**Önce:**
- Sepet okunmuş (ZEY-18), sayfa sıraları gösteriyor (ZEY-20).

**Bir sırada "Çıkar"a basınca:**
- O satır artık sepette yok; diğer satırlar değişmemiş ve aynı sırada.
- Sepet toplamı ve "Sepet (n)" onu artık saymıyor.
- `localStorage` kullanılabiliyorsa `zeydem-cart-v1` onu artık tutmuyor.
- Odak sonraki sıranın "Çıkar"ında, sonraki sıra yoksa "Sepetim"de.

**Son satır çıkınca:**
- Sayfa "Sepetiniz boş" ve bağlantıyı gösterir; header "Sepet (0)" der; kayıt `[]` olur.

## Değişmezler

- ZEY-17, ZEY-18 ve ZEY-20'deki her şey hâlâ geçerli.
- Çıkarmak başka bir satırı da, kalan satırların sırasını da değiştirmez.
- "Sepetiniz boş" yalnızca sepet okunduktan sonra ve boşken görünür.

## Hata durumları

- **Reducer'a sepette olmayan bir `id` gelirse:** sepet değişmez. Sayfadan olamaz: her düğme kendi
  sırasının `id`'sini gönderir.
- **`localStorage` kullanılamıyorsa:** sıra sayfada gider; yenileyince geri gelir (ZEY-18'deki gibi).
- **Aynı "Çıkar"a hızlıca iki kez basılırsa:** ilk basış sırayı ve düğmesini kaldırır; ikinci kez
  basılacak düğme kalmaz.

## Bilinen sınırlar

- **Geri alma ve onay yok:** yanlışlıkla çıkan satır ürün sayfasından yeniden eklenir.
- **İki sekme:** ZEY-18'deki gibi, bir sekmede çıkarılan satır diğer sekme kaydedince geri gelebilir.

## Kontroller

Reducer (sepette 1 L zeytinyağı × 1 ve badem × 2 varken):
- Badem için `remove` gönderilince → yalnızca zeytinyağı satırı kalır, değişmeden.
- Sepette olmayan bir `id` için `remove` gönderilince → sepet değişmez.

`CartContents` (`SiteHeader` ile, ZEY-20'deki sepet çizimden önce kaydedilmiş: 1 L zeytinyağı × 1,
5 L zeytinyağı × 1, badem × 2):
- Sepet bu haldeyken → her sırada "Çıkar <ad> <miktar>" adlı bir düğme var, ör. "Çıkar Çiğ Badem 500 g".
- "Çıkar Çiğ Badem 500 g"ye basılınca → iki sıra kalır, sayfada `2.400,00 TL` görünür, header
  "Sepet (2)" der, kayıtta badem yok.
- 1 L sırasında "Çıkar"a basılınca → odak "Çıkar Natürel Sızma Zeytinyağı 5 L"de.
- Badem sırasında (sonuncu) "Çıkar"a basılınca → odak "Sepetim" başlığında.
- Sepette tek satır varken "Çıkar"a basılınca → sayfa "Sepetiniz boş" gösterir, tablo ve "Toplam"
  yok; "Ürünlere göz atın →" `/urunler`'e gider; header "Sepet (0)" der.
- Kayıtlı sepet boşken sayfa açılınca → "Sepetiniz boş" ve bağlantı görünür.

Canlı:
- Yayındaki sitede üç satır varken bademde "Çıkar"a basınca → sıra gider, toplam ve header azalır;
  sayfa yenilenince → badem geri gelmez.
- Yayındaki sitede bütün satırlar çıkarılınca → "Sepetiniz boş" görünür; "Ürünlere göz atın →"a
  tıklayınca → `/urunler`'deyim.
- Yayındaki sitede Tab ile "Çıkar"a gelip Enter'a basınca → odak sonraki sıranın "Çıkar"ına geçer.

## Hâlâ çalışmalı

- ZEY-17, ZEY-18, ZEY-20 ve ZEY-21 kontrolleri. ZEY-20'deki "boş sepette başlık var, tablo yok"
  hâlâ geçerli; mesaj başlığın altına eklenir.
- Telefonda sayfa yine yana kaymaz (ZEY-21).
- `frontend/` içinde `npm test`, `npm run lint` ve `npm run build`.

## Kapsam dışı

Çıkarmadan önce onay, "Geri al", sepeti tek tuşla boşaltmak, çıkarınca mesaj ("… sepetten
çıkarıldı").

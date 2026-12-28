# ZEY-12: Ziyaretçi ürünlerin listesini adı, fotoğrafı ve fiyatıyla görür

Issue: #20 · Jira: ZEY-12 · Taslak: `docs/features/design/sketches/02-product-list.png`
ZEY-14 (issue #24) ile genişletildi: ürün yokken ziyaretçinin gördüğü.
ZEY-15 (issue #26) ile genişletildi: ürünler yüklenemediğinde ziyaretçinin gördüğü.

Backend'i olan ilk bilet. Ziyaretçi `/urunler` sayfasını açar ve satıştaki ürünleri
veritabanından okunmuş haliyle görür. İsteğin ve cevabın tam hali OpenAPI kontratında durur
(`contracts/openapi.yaml`; iki tarafın ortak dosyası, her uç nokta için tek dosya); bu spec
onların ne anlama geldiğini ve nasıl davranmaları gerektiğini söyler. Cevapları bu dosyaya karşı
denetleyen bir kütüphane yok: backend testi alanların tam listesini ve tiplerini denetler, ikisi
elle uyumlu tutulur.

## Arayüz

### Backend: `GET /products`

Parametre yok. `200` ile, `id` sırasına dizilmiş tüm ürünlerin JSON dizisini döner.

| Alan | Tip | Örnek | Anlamı |
|---|---|---|---|
| `id` | tam sayı | `1` | Değişmeyen kimlik |
| `name` | metin | `"Natürel Sızma Zeytinyağı"` | Görünen ad, Türkçe |
| `photoUrl` | metin | `"/products/zeytinyagi-1l.png"` | Fotoğrafın sitedeki yolu (aşağıya bakın) |
| `price` | metin | `"450.00"` | TL, her zaman iki ondalık, ayırıcı `.` |
| `amount` | sayı | `1`, `0.5` | Pakette ne kadar olduğu, en çok iki ondalık |
| `unit` | metin | `"L"` | `L`, `g`, `kg` değerlerinden biri |

Başka alan gelmez. Özellikle veritabanı sütun adı, `createdAt` ya da benzeri bir alan yoktur.

- **`price` neden metin:** JavaScript JSON'daki bir sayıyı kayan noktalı sayı olarak okur; bu
  tip her ondalığı tam tutamaz. Metin, değeri yazıldığı gibi taşır; frontend onu yalnızca
  görüntülemek için biçimlendirir, onunla hesap yapmaz. 005 numaralı kararda yazılı.
- **`photoUrl` neden tam adres değil de yol:** fotoğraflar sitenin dosyalarıdır,
  `frontend/public/products/` altında durur. Backend yalnızca yolu saklar; böylece aynı veritabanı
  yerelde de canlıda da çalışır.
- **`amount` neden şimdiden ondalıklı:** zeytinyağında 0,5 L şişe yaygındır. Hibernate eksik
  tabloları ve sütunları ekler ama var olan bir sütunun tipini hiç değiştirmez; sonradan tam
  sayıdan ondalığa geçmek canlı tabloyu elle değiştirmek demek olurdu. Veritabanında
  `NUMERIC(8,2)`, Java'da `BigDecimal`, JSON'da düz sayıdır: onunla kimse hesap yapmaz.
- **Boş liste geçerli bir cevaptır** (`[]`): satışta ürün yok demektir. Sayfa bunu söyler
  (Frontend altında "Boş liste"ye bakın).

Hata olursa backend uygun HTTP durum koduyla ve bir `ProblemDetail` gövdesiyle cevap verir
(`Content-Type: application/problem+json`):

```json
{ "title": "Internal Server Error", "status": 500, "instance": "/products" }
```

`type` yok: RFC 9457 eksik bir type'ı `about:blank` olarak okur. Başka bir şey yok: istisna
mesajı, stack trace ya da SQL gelmez.

### Frontend

- **`/urunler` sayfası** (`app/urunler/page.tsx`): Next.js sunucusunda çalışır,
  `${BACKEND_URL}/products` adresinden veriyi çeker, listeyi `ProductGrid`'e verir.
  `BACKEND_URL` yalnızca sunucuda bulunan bir ortam değişkenidir (`NEXT_PUBLIC_` öneki yok);
  tarayıcı adresi hiç öğrenmez.
- **Sayfa her istekte oluşturulur** (`export const dynamic = "force-dynamic"`). İstekten hiçbir
  şey okumayan bir sayfa (çerez yok, URL parametresi yok) aksi halde `npm run build` sırasında bir
  kez oluşturulur ve bir sonraki deploy'a kadar o dosya olarak gönderilir: yeni bir ürün
  görünmez, build için de backend'in uyanık olması gerekir. Bedeli: her ziyaret backend'e sorar,
  uyuyan bir Render sunucusu ilk ziyaretçiyi bekletir.
- **`ProductGrid({ products })`** kartları dizer; **`ProductCard({ product })`** fotoğrafı, adı,
  birimiyle miktarı ve fiyatı gösterir. İkisi de veri çekmez.
- **Boş liste:** `[]` verilince `ProductGrid` liste yerine "Henüz ürün yok" ve altında "Yeni
  hasat ürünleri yakında burada olacak." yazar. Sayfa başlığı "Ürünlerimiz" kalır. Mesaj sayfada
  değil `ProductGrid`'de durur, çünkü listenin boş olduğunu bilen o ve yalnızca props ile test
  edilebiliyor; sayfa yalnızca veriyi çekip teslim etmeye devam eder.
- **Ürünler yüklenemezse** sayfa çizmek yerine hata fırlatır. İstek başarısız olduğunda
  (bağlantı yok ya da 20 sn içinde cevap yok), cevap `200` olmadığında ve gövde bir JSON dizisi
  olmadığında fırlatır. 20 sn sınırı isteğin kendisine konur (`AbortSignal.timeout(20_000)`);
  süre dolunca istek iptal edilir ve kopan bir bağlantı gibi başarısız olur. Neden 20 sn, daha az
  değil: uyuyan bir Render sunucusu 30–60 sn'de uyanır; daha kısa bir sınır neredeyse her ilk
  ziyaretçiye hatayı gösterir, daha uzunu onu boş ekranda bekletir. Her üründeki alanlar tek tek
  denetlenmez.
- **`app/urunler/error.tsx`** `/urunler` altındaki sayfaların (liste ve detay) fırlattığını
  yakalar ve sayfanın yerine şunları gösterir:
  - sayfanın başlığı olarak "Ürünler şu an yüklenemedi."
  - altında "Birazdan tekrar deneyin."
  - bir "Tekrar dene" butonu
  Layout etrafında kalır, yani tasarım sisteminin renkleri ve yazı tipleri geçerlidir. Mesaj
  hatanın metnini hiç göstermez: canlı sitede Next.js onu zaten gizler, ayrıca yalnızca bize bir
  şey ifade eder.
- **"Tekrar dene"** sayfayı sunucudan yeniden ister (`router.refresh()`), sonra hatayı temizler
  (`reset()`). Yalnızca `reset()` çağırmak aynı başarısız sayfayı backend'e sormadan yeniden
  çizer. Hiçbir şey kendiliğinden yeniden denemez.
- **Görüntüleme biçimleri:**
  - miktar Türkçe biçimde, gereksiz sıfırlar olmadan, birime bir boşlukla eklenir: `1 L`,
    `0,5 L`, `500 g`
  - fiyat Türkçe biçimde, iki ondalıkla: `"450.00"` → `450,00 TL`,
    `"1950.00"` → `1.950,00 TL`
  - fotoğrafın `alt` metni ürünün adıdır
- **Renkler ve yazı tipleri** tasarım sisteminden gelir: renkler tek bir token dosyasında CSS
  değişkeni olarak, başlıklar için Fraunces, metin için Inter, `next/font` ile. Hiçbir bileşen
  bir renk değerini doğrudan yazmaz.
- **Şimdilik yalnızca yeni sayfalar kullanır.** Ana sayfanın stil dosyasında zaten bir `--brand`
  (zeytin yeşili) var; tasarım sistemindeki `--brand` (ceviz kahvesi) onun yerine geçerdi. Bu
  yüzden token'lar ve yazı tipleri sitenin tamamına değil, `/urunler`'in dış öğesine koyduğu bir
  sınıfa tanımlanır; ana sayfa görünümünü korur. Ana sayfa tasarım sistemine geçince (ZEY-34)
  sınıf layout'a taşınır.

### Veri

Ürün tablosunu Hibernate `Product` entity'sinden oluşturur. Fiyatlar veritabanında
`NUMERIC(10,2)`, Java'da `BigDecimal` (005 numaralı karar).

Örnek veri her açılışta çalışan bir seed SQL dosyasından gelir:

| id | ad | miktar | birim | fiyat | fotoğraf |
|---|---|---|---|---|---|
| 1 | Natürel Sızma Zeytinyağı | 1 | L | 450.00 | `/products/zeytinyagi-1l.png` |
| 2 | Natürel Sızma Zeytinyağı | 5 | L | 1950.00 | `/products/zeytinyagi-5l.png` |
| 3 | Çiğ Badem | 500 | g | 320.00 | `/products/badem-500g.jpg` |

Satırların id'leri sabittir; id'si zaten var olan bir satırı eklemek hiçbir şey yapmaz. Böylece
backend'i yeniden başlatmak satırları hiç çoğaltmaz, veritabanına elle eklenen bir ürüne de
dokunulmaz. Aynı kuralın öbür yüzü: seed dosyasındaki bir örnek satırı sonradan değiştirmek,
zaten var olan satırı değiştirmez. Böyle bir değişiklik veritabanında da yapılır.

Henüz badem fotoğrafı yok. `badem-500g.jpg` son adıyla duran bir yer tutucu görsel; gerçek
fotoğraf dosyanın yerine geçer, hiçbir satırın değişmesi gerekmez.

## Ön koşullar ve son koşullar

**Önce:**
- Veritabanına ulaşılabiliyor ve backend açılmış (şema kurulmuş, seed çalışmış).
- Next.js sunucusunda `BACKEND_URL` tanımlı.

**Sonra:**
- `GET /products` hiçbir veriyi değiştirmemiş.
- Tablodaki her ürün cevapta var; seed'den sonra eklenenler de.

## Değişmezler

- Cevapta yalnızca kontrattaki alanlar var.
- Fiyatlar backend'in hiçbir yerinde `double` ya da `float` değil.
- Seed bir örnek ürünün ikinci kopyasını hiç oluşturmaz.
- Controller'lar service'leri, service'ler repository'leri çağırır; controller hiçbir zaman bir
  repository kullanmaz. ArchUnit testiyle denetlenir (004 numaralı karar).
- Tarayıcı backend'i hiç çağırmaz.

## Hata durumları

- **Geçersiz girdi:** girdi yok. Bilinmeyen sorgu parametreleri yok sayılır.
- **Veritabanı cevap vermiyor:** backend yukarıdaki gibi bir `ProblemDetail` ile `500` döner.
  Tekrar denemez.
- **Backend cevap vermiyor:** sayfa en çok 20 sn bekler, sonra hata fırlatır. Hiç bağlantı
  yoksa hemen fırlatır. Ziyaretçi "Ürünler şu an yüklenemedi." mesajını ve "Tekrar dene"
  butonunu görür, Next.js'in İngilizce hata sayfasını asla görmez. Otomatik yeniden deneme yok.
- **Backend hata dönüyor** (`200` dışındaki her durum): sayfa hata fırlatır, ziyaretçi aynı
  mesajı görür.
- **Cevap bir liste değil** (bir nesne, `null` ya da hiç JSON değil): sayfa hata fırlatır,
  ziyaretçi bozuk bir sayfa yerine aynı mesajı görür.
- **Beklemenin kendisi:** backend uyanırken ekran en çok 20 sn boş kalır. Yükleniyor ekranı
  ZEY-38. Dışarıdaki bir zamanlayıcı on dakikada bir
  `GET /health`'e istek atar, böylece backend nadiren uyur (karar 009); yeniden başlatma sonrası
  bekleme yine olabilir.
- **Bir fotoğraf dosyası eksik:** kartta kırık bir görsel görünür. Yollar veritabanından
  geldiği için build bunu yakalayamaz; seed'deki yollar canlı sitede bir kez gözle kontrol edilir.

## Kontroller

Backend:
- Üç örnek ürün varken `GET /products` çağrılınca → cevap `200`, id sırasına dizilmiş üç
  elemanlı bir dizi olur; her birinde tam olarak `id`, `name`, `photoUrl`, `price`, `amount`,
  `unit` alanları vardır ve ilkinin fiyatı `"450.00"`'dır.
- Backend bir kez açılmışken aynı veritabanıyla yeniden açılınca → tabloda hâlâ üç örnek ürün
  vardır.
- Tabloya elle bir ürün eklenmişken `GET /products` çağrılınca → o ürün cevapta olur.
- Veritabanı okunamazken `GET /products` çağrılınca → cevap `500` ve
  `Content-Type: application/problem+json` olur; gövdede istisna mesajı, stack trace ya da SQL
  olmaz.
- Controller paketinde repository paketini doğrudan kullanan bir sınıf varken backend testleri
  çalışınca → ArchUnit testi kırmızıya döner ve o sınıfın adını söyler.

Frontend:
- Prop olarak bir ürün listesi verilmişken `ProductGrid` çizilince → her kartta ad, `1 L`,
  `450,00 TL` ve `alt` metni ürünün adı olan bir görsel olur.
- Liste boşken `ProductGrid` çizilince → "Henüz ürün yok" ve "Yeni hasat ürünleri yakında burada
  olacak." görünür, hiç liste öğesi olmaz.
- `1`, `0.5` ve `500` miktarları birimleriyle biçimlendirilince → `1 L`, `0,5 L` ve `500 g` olur.
- `"1950.00"` fiyatı biçimlendirilince → `1.950,00 TL` olur.
- Backend liste dönerken `/urunler` sayfası çizilince → `${BACKEND_URL}/products` 20 sn
  sınırıyla çağrılmış ve her ürün için bir kart olur.
- Backend `500` dönerken `/urunler` sayfası çizilince → sayfa hata fırlatır.
- Backend `200` ile dizi olmayan bir şey dönerken sayfa çizilince → sayfa hata fırlatır.
- İstek başarısız olurken (bağlantı yok ya da süre doldu) sayfa çizilince → sayfa hata fırlatır.
- Bir hata varken `error.tsx` çizilince → "Ürünler şu an yüklenemedi.", "Birazdan tekrar
  deneyin." ve "Tekrar dene" butonu görünür; hatanın metni görünmez.
- Hata ekranındayken "Tekrar dene"ye basılınca → sayfa yeniden istenir (`router.refresh()`) ve
  hata temizlenir (`reset()`).

Canlı:
- Yayındaki sitede `/urunler`'i açınca → üç örnek ürünü görürüm.
- Neon veritabanına bir ürün eklenmişken `/urunler`'i yenileyince → onu görürüm.

Yerelde, elle (canlı backend bilerek durdurulamaz):
- Backend durdurulmuşken `/urunler`'i açınca → İngilizce hata sayfası değil, "Ürünler şu an
  yüklenemedi." ve "Tekrar dene" görürüm.
- O ekrandayken backend yeniden açılıp "Tekrar dene"ye basınca → ürünleri görürüm.

## Çalışmaya devam etmesi gerekenler

- Ana sayfa `/` bugünkü gibi görünüyor: var olan testleriyle ve gözle kontrol edilir.
- `frontend/` içinde `npm test`, `npm run lint` ve `npm run build`; `npm run build` backend'e
  ihtiyaç duymamalı.

## Kapsam dışı

Ürün detay sayfası (ZEY-13), "Ürün bulunamadı" sayfası (ZEY-16), beklerken yükleniyor ekranı
(ZEY-38), otomatik yeniden deneme, "Sepete ekle" butonu ve başlıktaki sepet sayısı (ZEY-17), stok ve "Tükendi" (ZEY-19),
yeni ana sayfa ve başlık (ZEY-34), yerelde Docker (ZEY-37), ürünleri arayüzden ekleyip düzenlemek,
litre ya da kilo fiyatı.

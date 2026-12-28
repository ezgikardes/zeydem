# Ödeme

Ödeme biletleri (ZEY-23 ve sonrası) bu spec'i paylaşır; her biri bir bölüm ekler. Ziyaretçi
sepetten `/odeme`'ye geçer, teslimat bilgilerini girer ve öder. Sipariş verilene kadar sepet
tarayıcıda kalır; burada gösterilen fiyatlar yalnızca gösterim içindir, sipariş fiyatını sunucu
hesaplar (ZEY-25).

# ZEY-23: Müşteri iletişim ve adres bilgilerini girer, sipariş özetini görür

Issue: #40 · Jira: ZEY-23 · Çizim: `docs/features/design/sketches/05-checkout.png`

Sepet sayfasına `/odeme`'ye giden bir "Ödemeye geç" bağlantısı gelir. Orada müşteri teslimat
formunu doldurur ve sepetinin sipariş özetini görür. Henüz hiçbir şey bir yere gönderilmez:
"Siparişi tamamla" düğmesi ve ödeme ZEY-25'te, alan hataları ZEY-24'te.

## Arayüz

### Adres

`app/(magaza)/odeme/page.tsx`; mağaza route group'unun içinde, böylece sepet sayfasıyla aynı
header'ı alır. `CheckoutPage`, `CheckoutContents`'i bir `main` içinde gösterir; `CartPage`'in
`CartContents`'i gösterdiği gibi. Hiçbir şey çekmez.

### `DeliveryForm`

`src/components/DeliveryForm.tsx`. Props yok.

| Sayfadaki etiket | Giriş | `autocomplete` |
|---|---|---|
| Ad soyad | metin | `name` |
| Telefon | `type="tel"` | `tel` |
| E-posta | `type="email"` | `email` |
| İl | metin | `address-level1` |
| İlçe | metin | `address-level2` |
| Açık adres | `textarea` | `street-address` |

- **Neden `autocomplete`:** tarayıcı kayıtlı bir adresi doldurabilir, telefonda doğru klavye
  açılır (`tel`, `email`).
- **Neden E-posta burada:** sipariş özeti her durumda e-postayla gönderilecek (T3.6); bu yüzden
  baştan zorunlu.
- İl ve İlçe serbest metin; il listesi yok.
- **Alanlar yazılanı kendileri tutar** (kontrolsüz input): bu bilette değerleri okuyan bir şey
  yok. ZEY-24, alan kuralları için gerekince değerleri tek bir `DeliveryDetails` nesnesi olarak
  sayfaya taşır; ZEY-25 o nesneyi siparişle gönderir.
- "Teslimat bilgileri" başlıklı (`h2`) bir `form`; `noValidate`, böylece tarayıcı kendi
  balonlarını göstermez (ZEY-24 bizimkileri gösterir).
- Her alan için görünür bir `label`, girişine `htmlFor`/`id` ile bağlı.
- Çizimdeki sıra: Ad soyad, Telefon, E-posta, sonra yan yana İl ve İlçe, sonra Açık adres.
  Dar ekranda İl ve İlçe alt alta.
- Gönder düğmesi yok (ZEY-25).

### `OrderSummary`

`src/components/OrderSummary.tsx`. Props: `lines: CartLine[]`. Gösterir, değiştirmez.

- "Sipariş özeti" başlığı (`h2`).
- Sepetin sırasıyla her satır için bir öğe olan bir liste: solda `"<ad> <miktar> × <adet>"`
  (ör. "Çiğ Badem 500 g × 2", miktar `formatAmount` ile), sağda satır toplamı
  (`formatPrice(fromKurus(lineTotal(line)))`).
- Altında "Toplam" ve `formatPrice(fromKurus(cartTotal(lines)))`.
- Sepet sayfasıyla aynı yardımcılar; iki sayfa farklı tutar gösteremez.

### `CheckoutContents`

`src/components/CheckoutContents.tsx`, `"use client"` (sepeti okur).

- Her zaman "Siparişi tamamla" başlığı (`h1`).
- **Okumadan önce** (`loaded` `false`): sepet sayfasındaki gibi yalnızca başlık.
- **Okuduktan sonra, sepet boşsa:** "Sepetiniz boş" ve `/sepet`'e giden "Sepete dön"
  bağlantısı. Form yok, özet yok.
- **Okuduktan sonra, satır varsa:** `DeliveryForm` ve `OrderSummary`; geniş ekranda yan yana
  (çizimdeki gibi form solda), dar ekranda önce form.
- Form değerleri saklanmaz: sayfa yenilenince form boşalır (kişisel bilgi tarayıcıda tutulmaz).

### `CartContents`: "Ödemeye geç"

Toplamın altında, sepette satır varken: `/odeme`'ye giden bir "Ödemeye geç" bağlantısı.
Düğme değil bağlantı, çünkü başka bir sayfaya gider.

## Ön koşullar ve son koşullar

**Önce:**
- Sepet provider'ı, kalıcı sepet (ZEY-18) ve sepet sayfası (ZEY-20) eskisi gibi çalışır.

**Sepet okunduktan sonra, dolu sepetle `/odeme`'de:**
- Altı alanın her biri müşterinin ona yazdığını gösterir.
- Özette her sepet satırı için bir öğe vardır; satır toplamları ve toplam sepet sayfasındakiyle
  aynıdır.

## Değişmezler

- Ödeme sayfası backend'le hiç konuşmaz ve sepeti hiç değiştirmez.
- Form değerleri `localStorage`'a ya da başka bir yere hiç yazılmaz.
- Hiçbir fiyat kayan noktalı sayıyla hesaplanmaz (sepet sayfasının kuralı).

## Hata durumları

- **Boş sepet** (hiç dolmamış ya da kayıt bozuk olduğu için boşaltılmış, ZEY-18): boş mesajı ve
  geri dönüş bağlantısı; sipariş edilecek bir şey yok.
- **`localStorage` kullanılamıyorsa:** sayfa, sepet sayfasındaki gibi bellekteki sepeti gösterir.
- **Müşteri sayfayı yenilerse:** form yine boş. Bilerek (bkz. Değişmezler).

## Bilinen sınırlar

- **Kayıttaki fiyatlar:** sepet sayfası gibi özet de satırların kaydedildiği fiyatları gösterir.
  Sipariş fiyatını ZEY-25'te sunucu hesaplar.
- **Henüz hiçbir şey kontrol edilmiyor:** ZEY-24'e kadar her alana her metin kabul edilir.

## Kontroller

`CartContents` (bir `CartProvider` içinde, sepet render'dan önce `localStorage`'a kaydedilmiş):
- Sepette satır varken → sayfada `/odeme`'ye giden "Ödemeye geç" bağlantısı olur.
- Sepet boşken → "Ödemeye geç" bağlantısı olmaz.

`CheckoutContents` (aynı hazırlık; sepet ZEY-20'deki gibi `"450.00"` × 1, `"1950.00"` × 1,
bademler `"320.00"` × 2):
- Üç satır varken → sayfada "Siparişi tamamla" başlığı, "Teslimat bilgileri" ve "Sipariş özeti"
  bölümleri ile Ad soyad, Telefon, E-posta, İl, İlçe ve Açık adres alanları olur; her biri
  etiketiyle bulunur.
- Üç satır varken müşteri bir alana yazınca (altısının her biri) → o alan yazılanı gösterir.
- Üç satır varken → özette üç öğe olur; biri `640,00 TL` ile "Çiğ Badem 500 g × 2"; "Toplam"
  `3.040,00 TL` gösterir.
- Sepet boşken → sayfada "Sepetiniz boş" ve `/sepet`'e giden "Sepete dön" bağlantısı olur,
  form alanı olmaz.

## Bozulmamalı

- Sepet sayfasındaki ZEY-20, ZEY-21 ve ZEY-22 kontrolleri.
- `frontend/`'de `npm test`, `npm run lint` ve `npm run build`; build `/sepet`, `/urunler` ve
  `/urunler/[slug]`'ın yanında `/odeme`'yi listeler.

## Kapsam dışı

"Siparişi tamamla" düğmesi, kart alanı ve ödeme (ZEY-25); alan kuralları ve hata mesajları
(ZEY-24); e-postanın gönderilmesi (T3.6); form değerlerinin saklanması; il listesi; kargo
ücreti; site footer'ı.

# ZEY-24: Müşteri eksik ya da hatalı alanlarda hata mesajı görür

Issue: #42 · Jira: ZEY-24 · Çizim: `docs/features/design/sketches/05-checkout.png` (Alan hataları)

ZEY-23'ün formu her şeyi kabul ediyor. Bu bilette her alanın bir kuralı olur ve müşteri bir
alandan yanlış çıkar çıkmaz altında bir mesaj görür. Kurallar sade bir fonksiyon; böylece
ZEY-25'teki "Siparişi tamamla" düğmesi bütün alanları aynı kodla kontrol eder.

## Arayüz

### `src/lib/delivery.ts` (React yok)

```ts
export type DeliveryDetails = {
  name: string; phone: string; email: string;
  city: string; district: string; address: string;
};
export const EMPTY_DELIVERY: DeliveryDetails; // altı boş metin
export type DeliveryErrors = Partial<Record<keyof DeliveryDetails, string>>;
export function deliveryErrors(details: DeliveryDetails): DeliveryErrors;
```

`deliveryErrors` her yanlış alan için bir mesaj döner, doğru alan için hiçbir şey; boş nesne
bütün alanların doğru olduğu demek. `details`'i değiştirmez.

| Alan | Kural | Boş | Yanlış |
|---|---|---|---|
| `name` | boş değil | "Ad soyad gerekli." | – |
| `phone` | boşluk, tire, parantez atılınca `5xxxxxxxxx`, `05xxxxxxxxx` veya `+905xxxxxxxxx` | "Telefon numarası gerekli." | "Telefon numarası 05xx xxx xx xx biçiminde olmalı." |
| `email` | içinde boşluk yok, bir "@", ondan sonra en az bir nokta, her birinin iki yanında metin | "E-posta gerekli." | "E-posta adresi eksik görünüyor." |
| `city` | boş değil | "İl gerekli." | – |
| `district` | boş değil | "İlçe gerekli." | – |
| `address` | boş değil | "Açık adres gerekli." | – |

- **Boş**, yalnızca boşluktan oluşan demek. Baştaki ve sondaki boşluklar her kuralda yok sayılır
  (adres defteri ya da yapıştırma çoğu zaman bir tane ekler).
- **Kısa ve uzun numaraya neden tek mesaj:** fazla rakamlı numara için "eksik" yanlış olur;
  beklenen biçim ikisine de uyar. Yazarken fazla rakam engellenmez, çünkü kesilmiş bir
  yapıştırma doğru görünen ama yanlış bir numara bırakır.
- **E-posta kuralı bilerek gevşek:** adresin var olup olmadığı ancak e-posta gidince anlaşılır
  (T3.6); kural yalnızca yarım yazılmış adresi yakalar.
- **Değerler temizlenmez:** form müşterinin yazdığını tutar. Numarayı gönderim için temizlemek
  ZEY-25'in işi.

### `CheckoutContents`: değerler yukarı taşınır

`CheckoutContents` altı değeri tek bir `DeliveryDetails` olarak tutar (`useState`,
`EMPTY_DELIVERY`'den başlar) ve `DeliveryForm`'a verir. ZEY-25 bu nesneyi siparişle gönderir.
Değerler yine hiçbir yere kaydedilmez (ZEY-23 değişmezi).

### `DeliveryForm`: kontrollü alanlar ve mesajlar

Prop'lar: `details: DeliveryDetails`, `onChange: (details: DeliveryDetails) => void`. Her alan
değerini `details`'ten gösterir ve yalnızca o alanı değişmiş haliyle `onChange`'i çağırır.

- **Hangi alanlardan çıkıldı:** `DeliveryForm`, müşterinin en az bir kez çıktığı her alanı
  hatırlar (`onBlur`). Bu veri değil, gösterim durumu; bu yüzden formda kalır. Düğmenin bütün
  mesajları birden göstermesi gerektiğinde ZEY-25 bunu yukarı taşıyabilir.
- **Gösterilen mesaj** = alandan çıkılmış **ve** `deliveryErrors(details)` o alan için mesaj
  veriyor. Hatalar her render'da değerlerden hesaplanır; böylece çıkılmış alan her
  değişiklikte yeniden kontrol edilir: alan doğru olunca mesaj hemen kaybolur, hatanın türü
  değişince mesaj da değişir.
- **Mesajı gösterilen alanın işaretlemesi:**
  - input'ta `aria-invalid="true"` ve mesajı gösteren `aria-describedby` olur;
  - mesaj input'un altında bir `p`, id'si `<input id>-error` (ör. `delivery-phone-error`);
  - input'un çerçevesi kırmızı, mesaj kırmızı metin.
- Mesajı gösterilmeyen alanda bu iki öznitelik de mesaj elemanı da olmaz.
- Etiketlerde yıldız yok: altı alanın altısı da zorunlu, işaret hiçbir şeyi ayırt etmez.

### Renk

`src/styles/tokens.css` içinde `--error: #b3261e`: alan hatasının metni ve çerçevesi.
`--surface` ve `--bg` üzerinde küçük metin için gereken 4.5:1 kontrastın üstünde.

## Ön ve son koşullar

**Önce:** ZEY-23 sayfası çalışıyor: boş sepet mesajı, form, özet.

**Müşteri bir alandan çıkınca:**
- Değer kuralı bozuyorsa mesajı altında olur ve alan geçersiz işaretlenir.
- Değer kurala uyuyorsa mesaj olmaz.

**Müşteri çıkılmış bir alanı değiştirince:** mesaj yeni değere uyar.

## Değişmezler

- Müşterinin çıkmadığı alan, değeri ne olursa olsun mesaj göstermez.
- Bir alan için gösterilen mesaj her zaman `deliveryErrors(details)`'in o alan için verdiğidir:
  sayfada kuralların tek kaynağı var.
- Form değerleri `localStorage`'a ya da başka bir yere hiç yazılmaz (ZEY-23).

## Hata durumları

- **Müşteri alandan hiç çıkmazsa** (yazıp doğrudan başka sekmeye geçerse): mesaj olmaz;
  ZEY-25'teki düğme zaten bütün alanları kontrol eder.
- **Adres defteri bütün alanları birden doldurursa:** alandan çıkılana kadar mesaj olmaz; yanlış
  doldurulmuş değer, müşteri o alandan geçince mesajını gösterir.
- **Mesaj sayfayı pencereden uzun yaparsa:** kaydırma çubuğu belirir ve ortalanmış sayfa bu
  yüzden yana kaymamalı. `html` kaydırma çubuğunun yerini her zaman ayırır
  (`scrollbar-gutter: stable`); sepetten satır çıkarmak da aynı şeyi yaptığı için bütün
  sayfalarda.

## Bilinen sınırlar

- **Sabit hat ve yabancı numaralar reddedilir:** kargo firması cep telefonuna mesaj atar.
- **E-posta yine de geri dönebilir:** biçimi doğru bir adres kimseye ait olmayabilir.
- **Henüz siparişi hiçbir şey durdurmuyor:** mesajlar yalnızca bilgi verir; yanlış formun
  gönderilmesini ZEY-25'teki düğme engeller.

## Kontroller

`deliveryErrors` (`src/lib/delivery.test.ts`), doğru bir bilgi setinden başlayarak
(`"Ayşe Yılmaz"`, `"0532 123 45 67"`, `"ayse@ornek.com"`, `"Manisa"`, `"Akhisar"`,
`"Zeytinli Mah. 12. Sok. No: 4"`):
- Bilgiler doğruyken → hata olmaz.
- Ad soyad, İl, İlçe ya da Açık adres boş ya da yalnızca boşlukken → o alanın "… gerekli."
  mesajı olur, başkası olmaz.
- Telefon boşken → "Telefon numarası gerekli."
- Telefon `"5321234567"`, `"05321234567"`, `"+90 532 123 45 67"`, `"(0532) 123-45-67"` iken →
  telefon hatası olmaz.
- Telefon `"0532 12"`, `"0532 123 45 678"`, `"0212 123 45 67"` (sabit hat) iken →
  "Telefon numarası 05xx xxx xx xx biçiminde olmalı."
- E-posta boşken → "E-posta gerekli."
- E-posta `"ayse@ornek"`, `"ayseornek.com"`, `"ayse @ornek.com"` iken → "E-posta adresi eksik
  görünüyor."; `" ayse@ornek.com "` iken → e-posta hatası olmaz.

`CheckoutContents` (ZEY-23'ün üç satırlı sepeti):
- Müşteri Ad soyad'ı boş bırakıp çıkınca → altında "Ad soyad gerekli." olur, alanda
  `aria-invalid="true"` olur ve alan mesajla tanımlanır.
- Müşteri Telefon'a yazıp alandan çıkmayınca → mesaj olmaz.
- Müşteri Telefon'a `"0532 12"` yazıp çıkınca → "Telefon numarası 05xx xxx xx xx biçiminde
  olmalı."; sonra `"0532 123 45 67"`'ye tamamlayınca → mesaj kaybolur, alan geçersiz
  işaretlenmez.
- Müşteri E-posta'ya `"ayse@ornek"` yazıp çıkınca → "E-posta adresi eksik görünüyor."

## Bozulmamalı

- ZEY-23 kontrolleri: her alan yazılanı gösterir (artık `details` üzerinden), özet, boş sepet.
- Sepet sayfası kontrolleri (ZEY-20, ZEY-21, ZEY-22).
- `frontend/`'de `npm test`, `npm run lint` ve `npm run build`.

## Kapsam dışı

Düğmeye basınca bütün alanların kontrolü ve ilk hatalı alana odak, düğmenin kendisi (ZEY-25);
sunucu tarafı doğrulama ve 400 hata şekli (ZEY-25 kontratı); numaranın gönderim için
temizlenmesi (ZEY-25); e-postanın gönderilmesi (T3.6); il/ilçe listesi; sabit hat numaraları;
yazarken fazla rakamın engellenmesi.

# ZEY-25: Müşteri siparişi tamamlar ve sipariş numarasıyla "Siparişiniz alındı" sayfasını görür

Issue: #44 · Jira: ZEY-25 · Çizimler: `docs/features/design/sketches/05-checkout.png`,
`06-order-confirmation.png` · Kontrat: `contracts/openapi.yaml` içinde `POST /orders`,
`GET /orders/{id}`

"Siparişi tamamla" düğmesi sepeti ve teslimat bilgilerini backend'e gönderir. Backend siparişi
kaydeder, fiyatı kendisi hesaplar ve ödemeyi bir `PaymentGateway` üzerinden alır. Bu bilette
gateway her zaman ödeyen sahte bir uygulamadır; ZEY-41'de yerine iyzico gelir ve sipariş kodu
değişmez. Başarıda sepet boşaltılır ve onay sayfası açılır.

## Sipariş akışı

Tarayıcı backend'i hiç çağırmaz (`docs/architecture.md`, "Boundaries"): düğme bir Server Action
çağırır; o Next.js sunucusunda çalışır ve `POST /orders` çağırır.

```mermaid
sequenceDiagram
    actor C as Müşteri
    participant B as CheckoutContents (tarayıcı)
    participant A as placeOrder (Next.js sunucusu)
    participant O as OrderController / OrderService
    participant P as PaymentGateway (sahte)
    participant D as PostgreSQL

    C->>B: "Siparişi tamamla"ya basar
    B->>B: deliveryErrors(details)
    alt bir alan hatalı
        B-->>C: bütün mesajlar görünür, odak ilk hatalı alanda, hiçbir şey gitmez
    else bütün alanlar doğru
        B-->>C: düğme pasif, "Gönderiliyor…"
        B->>A: placeOrder(details, lines)
        A->>O: POST /orders {customer, lines: productId + quantity}
        O->>D: ürünleri ve fiyatlarını oku
        O->>O: satır toplamları ve toplam (BigDecimal)
        O->>P: pay(total)
        P-->>O: ödendi
        O->>D: siparişi (PAID) ve satırlarını kaydet
        alt kaydedildi
            O-->>A: 201 Order
            A-->>B: { ok, id }
            B->>B: sepeti boşalt
            B-->>C: /siparis/<id>: "Siparişiniz alındı", "Sipariş no: 1001"
        else 400, 500 ya da cevap yok
            O-->>A: ProblemDetail ya da zaman aşımı
            A-->>B: { ok: false }
            B-->>C: genel hata mesajı, sepet ve form kalır
        end
    end
```

İki son da geride net bir durum bırakır: ya kaydedilmiş, ödenmiş bir sipariş ve boş bir sepet,
ya da sipariş yok ve her şey olduğu gibi.

## Arayüz: backend

Katmanlar `decisions/004-layers.md`'deki gibi; ödeme sağlayıcısı için bir yeni paket.

```
controller/  OrderController           POST /orders, GET /orders/{id}
service/     OrderService              sipariş kuralları
             PaymentGateway            arayüz: service'in bir ödeme sağlayıcısından istediği
             UnknownProductException   → 400, alan lines[i].productId
             OrderNotFoundException    → 404, loglanmaz (ProductNotFoundException gibi)
payment/     AlwaysPaidGateway         sahte uygulama; iyzico'nunkini ZEY-41 buraya ekler
repository/  OrderRepository
domain/      Order, OrderLine, OrderStatus (PAID)
dto/         PlaceOrderRequest, CustomerRequest, OrderLineRequest, OrderResponse, OrderLineResponse
```

### `PaymentGateway`

```java
public interface PaymentGateway {
    PaymentResult pay(BigDecimal total);   // PaymentResult: ödendi ya da ödenmedi; ret ZEY-26'da
}
```

- **Arayüz neden `service`'te:** neye ihtiyacı olduğunu service söyler, sağlayıcı ona uyar.
  `OrderService` `payment`'ı hiç import etmez; sahteyi iyzico ile değiştirmek yalnızca
  `payment`'a ve Spring ayarına dokunur.
- **Yeni ArchUnit kuralı** (`LayerRulesTest` içinde): `service` içindeki hiçbir sınıf
  `payment` içindeki bir sınıfı import etmez; böylece `OrderService` yalnızca arayüzü bilir.
  `payment` içindeki bir sınıf `service`'i import edebilir (`PaymentGateway`'i uygulamak için)
  ama bizim diğer paketlerimizi edemez; iyzico'nunki gibi dış kütüphaneler serbest.
- `AlwaysPaidGateway` tek uygulama olduğu için Spring onu ek ayar olmadan kullanır.

### Sipariş kaydı

`OrderService.place(PlaceOrderRequest)`, tek transaction içinde:
1. Her `productId` aranır. Olmayan biri → `UnknownProductException`, hiçbir şey kaydedilmez.
2. Her satır ürünün **o andaki adını, miktarını, birimini ve fiyatını** alır; satır toplamı =
   fiyat × adet, toplam = toplamların toplamı, hepsi iki ondalıklı `BigDecimal`.
3. `PaymentGateway.pay(total)`. Ödendiyse → durum `PAID`.
4. Sipariş müşteri bilgileriyle (ad, telefon, e-posta, il, ilçe, adres) ve satırlarıyla
   kaydedilir.

- **Kimlik** rastgele bir UUID, backend üretir.
- **Numara** **1001**'den başlayan bir veritabanı sequence'inden gelir: ilk siparişten itibaren
  dört basamak, çizimdeki gibi; ilk müşteriye ilk olduğu söylenmez.
- **Telefon** ZEY-24 kuralıyla kontrol edilir ve müşteri nasıl yazarsa yazsın (`+90 532 …`,
  `(0532) …`) tek biçimde kaydedilir: `05xxxxxxxxx`. Üretici (F4) her numarayı aynı biçimde
  okur.
- **Diğer metinler** baştaki ve sondaki boşluklar silinerek kaydedilir.

### Doğrulama (Bean Validation)

Yeni bağımlılık `spring-boot-starter-validation`. Kurallar DTO'larda (`@NotBlank`, `@Pattern`,
`@Size(min = 1)`, `@Min(1) @Max(10)`, iç parçalarda `@Valid`). Kurallar ZEY-24 tablosu;
mesajlar tekrarlanmaz, çünkü 400 yalnızca alanı söyler.

`ProblemDetailHandler` başarısız doğrulamayı kontrattaki `BadRequest`'e çevirir: `errors` her
hatalı alanı istekteki yoluyla sayar (`customer.phone`, `lines`, `lines[1].quantity`);
bilinmeyen ürün `lines[i].productId`'dir. JSON olmayan bir gövde `errors`'suz 400'dür. 400 hata
olarak loglanmaz: o bir cevaptır, arıza değil.

### Tablolar

`orders` (id UUID, number sequence'ten gelen benzersiz BIGINT, status, altı müşteri alanı, total
`NUMERIC(10,2)`, created_at) ve `order_lines` (id, order_id, product_id, name, amount, unit,
quantity, unit_price ve line_total `NUMERIC(10,2)`). Hibernate oluşturur (`ddl-auto=update`);
ikisi de yeni tablo, elle adım gerekmez.

`order_lines.product_id` ürüne bağlantıyı tutar ama satır onun üzerinden okumaz: ad ve fiyat
kopyalanır, böylece sonraki bir fiyat değişikliği verilmiş siparişi değiştirmez.

## Arayüz: frontend

### `placeOrder` (Server Action)

`app/(magaza)/odeme/actions.ts`, `"use server"`.

```ts
export async function placeOrder(
  details: DeliveryDetails,
  lines: { productId: number; quantity: number }[],
): Promise<{ ok: true; id: string } | { ok: false }>;
```

- `BACKEND_TIMEOUT_MS` ile `POST ${BACKEND_URL}/orders` çağırır, gövde
  `{ customer: details, lines }`.
- 201 → `{ ok: true, id }`. Başka her şey (400, 500, zaman aşımı, bağlantı yok) →
  `{ ok: false }`. Tarayıcı fazlasını öğrenmez: ayrıntı sunucuda kalır (orada loglanır).
- Fiyat göndermez: `CartLine`'da fiyat var ama yalnızca `id` ve `quantity` kopyalanır.

### `CheckoutContents`: düğme

- Özetin altında bir "Siparişi tamamla" düğmesi (teslimat formunun `type="submit"`'i), çizimdeki
  gibi.
- **Hatalı bir alanla basılınca:** her hatalı alan mesajını birden gösterir ("çıkılan" küme
  bütün alanlar olur), odak formun sırasındaki ilk hatalı alana gider, hiçbir şey gitmez. Bu
  yüzden "çıkılan" küme, ZEY-24 spec'inin öngördüğü gibi `DeliveryForm`'dan
  `CheckoutContents`'e taşınır.
- **Bütün alanlar doğruyken basılınca:** cevap gelene kadar düğme pasif ve "Gönderiliyor…";
  tekrar basmak bir şey yapmaz.
- **`{ ok: true, id }`:** sepet boşaltılır (sepet reducer'ının yeni `clear` eylemi, kayıtlı
  kaydı da temizler), sonra `router.push("/siparis/<id>")`.
- **`{ ok: false }`:** düğmenin altında, `role="alert"`: "Siparişiniz alınamadı. Lütfen biraz
  sonra tekrar deneyin." Düğme yeniden aktif; sepet ve form değişmez.

### Onay sayfası

`app/(magaza)/siparis/[id]/page.tsx`, ürün sayfası gibi bir server component: her ziyarette
`GET /orders/{id}` çağırır, böylece yenileme ya da paylaşılan bağlantı aynı siparişi gösterir.

- ✓, "Siparişiniz alındı" (`h1`), "Sipariş no: 1001".
- Satırlar `OrderSummary`'deki gibi (`"<ad> <miktar> × <adet>"`, satır toplamı) ve "Toplam",
  **sunucunun** fiyatlarıyla. `OrderSummary` bugün sepet satırı alıyor; sayfa, işaretlemeyi
  kopyalamak yerine sipariş satırlarını gösterdiği biçime çevirir (refactor adayı, bu biletin
  değil).
- `/`'ya giden "Ana sayfaya dön" bağlantısı.
- Header "Sepet (0)" gösterir: sepet sayfa açılmadan boşaltıldı.
- Backend'den 404 → Next.js `notFound()`. Başka bir hata → ürün sayfasındaki gibi hata sayfası.

## Ön ve son koşullar

**Önce:** ZEY-24 sayfası çalışıyor; sepetteki ürünler ürün tablosunda var.

**Başarılı siparişten sonra:**
- `orders`'ta bir yeni satır var, `PAID`, sıradaki numarayla; `order_lines`'ta her sepet satırı
  için bir satır var, fiyat ürün tablosundan okunmuş.
- Sepet boş, hem bellekte hem `localStorage`'da.
- Tarayıcı `/siparis/<id>`'de.

**Başarısız siparişten sonra:** satır eklenmedi, sepet ve form olduğu gibi, mesaj görünüyor.

## Değişmezler

- Tarayıcıdan backend'e fiyat geçmez; kaydedilen tek toplam backend'inkidir.
- Sipariş yalnızca ödendiyse kaydedilir: ödemesiz sipariş, siparişsiz ödeme olmaz (tek
  transaction; sahte uygulama henüz başarısız olamaz, reddi ZEY-26 test eder).
- `OrderService` `PaymentGateway`'in arkasında hangi sağlayıcının olduğunu bilmez (ArchUnit).
- Onay sayfası ve `GET /orders/{id}` ad, telefon, e-posta ya da adres göstermez.
- Sepet yalnızca 201'den sonra boşaltılır.

## Hata durumları

- **Backend uyuyor** (Render ücretsiz plan): istek bir dakikaya kadar sürebilir; sayfa
  `BACKEND_TIMEOUT_MS` kadar bekler, sonra mesajı gösterir. Sayfa vazgeçtikten sonra sipariş
  yine de kaydedilebilir; müşteri o zaman iki kez sipariş verebilir. MVP için kabul: canlıdan
  önceki ücretli plan uzun uykuyu kaldırır (ZEY-15 notu).
- **Bir ürün sepete konduktan sonra kaldırıldı:** `lines[i].productId` ile 400; müşteri genel
  mesajı görür. Hangi ürün olduğunu söylemek kapsam dışı.
- **Sepet sayfası eski bir fiyat gösteriyor:** sipariş güncel fiyatı kullanır; onay sayfası
  alınan tutarı gösterir. Fark için uyarı kapsam dışı.
- **Çift basma:** pasif düğme aynı sayfadan ikinci isteği durdurur.

## Bilinen sınırlar

- Genel mesaj neyin yanlış gittiğini söylemez: frontend alanları önce kontrol eder, yani bir 400
  yazım hatası değil, bir hata ya da eski bir sepet demektir.
- Onay bağlantısına sahip herkes ürünleri ve toplamı görür, ama kişisel hiçbir şey görmez.
- Tabloları `ddl-auto` oluşturur; Flyway canlıya hazırlıkta gelir.

## Kontroller

Backend, `OrderControllerTest` (`zeydem_test`'e karşı; örnek ürünler: id 1 `450.00`, id 3
`320.00`):
- Ürün 1 × 2 ve ürün 3 × 1 ile doğru bir istekle `POST /orders` yapılınca → 201, `/orders/<id>`
  `Location`'ı, durum `PAID`, satır toplamları `900.00` ve `320.00`, toplam `1220.00`, gövdede
  tam olarak kontratın alanları.
- Art arda iki sipariş verilince → ikinci numara birincinin bir fazlası.
- Verilmiş bir sipariş için `GET /orders/<id>` yapılınca → aynı numara, satırlar ve toplamla 200,
  müşteri alanı yok.
- Rastgele bir UUID ya da `1001` ile `GET /orders/…` yapılınca → 404.
- Her müşteri alanı boş ya da yalnızca boşlukken → `errors`'ta o alanla 400.
- Telefon `0212 123 45 67` iken → 400, `customer.phone`; `+90 532 123 45 67` iken → 201 ve
  kaydedilen telefon `05321234567`.
- E-posta `ayse@ornek` iken → 400, `customer.email`.
- Satır yokken → 400, `lines`; adet 0 ya da 11 iken → 400, `lines[0].quantity`.
- `customer` yokken, ya da bir satırda `productId` veya `quantity` yokken → 400, `customer`,
  `lines[0].productId` ya da `lines[0].quantity`: kontrat bunları zorunlu tutar, eksik olan kural
  ihlalidir, 500 değil.
- Ürün id'si 999 iken → 400, `lines[0].productId`, sipariş kaydedilmez.
- Bir satırda `price: 1.00` gönderilince → 201 ve toplam yine ürün tablosununki: bilinmeyen alan
  görmezden gelinir (Spring'in varsayılanı), kontratın istediğinden fazlasını gönderen bir
  istemci hiçbir şeyi değiştiremez.

Backend, `OrderServiceTest` (`zeydem_test`'e karşı `@SpringBootTest`, `@Transactional`;
`PaymentGateway` yerine, kendisinden ne istendiğini kaydeden `@MockitoBean`):
- Ürün 1 × 2 iken → gateway'den `900.00` ödemesi istenmiş olur.

Backend, `LayerRulesTest`:
- `service` `payment`'a bağlı değil.

Frontend, `CheckoutContents` (ZEY-23 sepeti; `placeOrder` yerine test dublörü):
- Alanlar boşken müşteri "Siparişi tamamla"ya basınca → altı "… gerekli." mesajının hepsi, odak
  Ad soyad'da, `placeOrder` çağrılmamış.
- Telefon dışında alanlar doğruyken basınca → odak Telefon'da.
- Alanlar doğruyken basınca → `placeOrder` bilgileri ve yalnızca `productId` ile `quantity`
  taşıyan satırları alır; beklerken düğme "Gönderiliyor…" ve pasif.
- `placeOrder` `{ ok: true, id }` dönünce → sepet boş, router `/siparis/<id>`'ye gitmiş.
- `placeOrder` `{ ok: false }` dönünce → mesaj görünür, düğme aktif, sepette hâlâ üç satır var,
  alanlar değerlerini korur.

Frontend, `placeOrder`, `fetch` yerine dublörle:
- 201 gelince → `{ ok: true, id }`; 400, 500 ya da reddedilen fetch'te → `{ ok: false }`.

Frontend, onay sayfası, `fetch` yerine dublörle:
- Bir sipariş varken → "Siparişiniz alındı", "Sipariş no: 1001", her satır, sunucunun toplamıyla
  "Toplam" ve `/`'ya giden "Ana sayfaya dön" bağlantısı.

## Bozulmamalı

- ZEY-23 ve ZEY-24 kontrolleri (form, özet, alandan çıkınca alan mesajları).
- Sepet sayfası kontrolleri (ZEY-20, ZEY-21, ZEY-22) ve kayıtlı sepet (ZEY-18).
- `GET /products` ve `GET /products/{slug}`, ve `LayerRulesTest`.
- `backend/`'de `./mvnw test`; `frontend/`'de `npm test`, `npm run lint` ve `npm run build`;
  build `/siparis/[id]`'yi listeler.

## Kapsam dışı

iyzico, kart alanı, "Ödeme yapılıyor…" (ZEY-41); reddedilen ödeme (ZEY-26); stok (ZEY-27);
e-posta gönderimi (ZEY-40); Flyway; üreticinin sipariş listesi (F4); müşteriye hangi ürünün
bilinmediğini söylemek; sepetin fiyatı sunucununkinden farklıysa uyarı; sepet, ödeme ve onay
sayfaları için ortak tek özet bileşeni (refactor adayı).

# ZEY-41: Müşteri test kartıyla iyzico üzerinden öder

Jira: ZEY-41 · GitHub: #46 · Çizim: `05-checkout.png`

ZEY-25'in sahte ödemesinin yerine aynı `PaymentGateway`'in arkasına iyzico sandbox'ı gelir.
Müşteri iyzico'nun kendi ödeme sayfasında öder ve siteye döner; kart numarası Zeydem'e hiç
ulaşmaz. Site bir deneme sitesi olduğunu söyler: ödeme alınmaz.

## Kararlar

- **iyzico'nun kendi ödeme sayfası** (`paymentPageUrl`), `/odeme`'ye gömülü kart alanı
  (`checkoutFormContent`) değil: React'e yabancı script gerekmez. Gömülü alan sonraya.
- **Dönüş Next.js sunucusuna gelir** (`POST /odeme/sonuc`), o backend'den doğrulamasını ister.
  Tarayıcı yine backend'i çağırmaz, backend'in yönlendirme için sitenin adresini bilmesi gerekmez.
- **Reddedilen kartta sipariş `PENDING` kalır.** Yeni durum yok; yeniden denemek yeni sipariş
  açar. Diğer hatalar (cevap yok, geç cevap, kopan bağlantı) ZEY-26'nın.

## iyzico dokümanı ne diyor

Koddan önce okunan beş soru (Checkout Form, https://docs.iyzico.com/en/):

1. **Ne isteyebilirim?** `POST /payment/iyzipos/checkoutform/initialize/auth/ecom` ödemeyi
   başlatır; `POST /payment/iyzipos/checkoutform/auth/ecom/detail` sonucu token ile okur.
2. **Ne göndermeliyim?** `price`, `paidPrice`, `currency`, `basketId`, `callbackUrl`, `buyer`
   (id, name, surname, gsmNumber, email, identityNumber, registrationAddress, ip, city, country),
   `shippingAddress` ve `billingAddress` (contactName, city, country, address), `basketItems`
   (id, name, category1, itemType, price). Sepet kalemlerinin toplamı `price`'a eşit olmalı. Her
   istek API anahtarı ve gizli anahtarla imzalanır.
3. **Ne döner?** `status`, `token`, `paymentPageUrl`, `checkoutFormContent`, `tokenExpireTime`,
   `signature`. Sonuç çağrısı `paymentStatus` (`SUCCESS` ya da `FAILURE`), `basketId`,
   `paidPrice` verir.
4. **Başarısız olunca ne olur?** `status: "failure"` ile `errorCode`, `errorMessage`,
   `errorGroup`, `errorName`. Doküman kodları listeler ama ödeme sayfasında reddedilen kartın
   hangisini verdiğini söylemez: istek gönderilerek öğrenilir.
5. **Sınırlar neler?** Initialize dakikada 8000 istek; aşılınca `errorCode` 50000 "Request Limit
   Exceeded". Maliyet dokümanda yok.

**Dokümanın cevaplamadıkları:** reddedilen test kartının tam hatası ve maliyet. Gerçek bir
sandbox isteği gönderilince "Kaydedilen sandbox cevabı"na yazılır.

## Ödeme akışı

```mermaid
sequenceDiagram
    actor C as Müşteri
    participant B as CheckoutContents (tarayıcı)
    participant N as Next.js sunucusu
    participant O as Backend
    participant I as iyzico (sandbox)

    C->>B: "Siparişi tamamla"ya basar, bütün alanlar doğru
    B->>N: placeOrder(details, lines)
    N->>O: POST /orders
    O->>O: fiyatlar, toplam, sipariş PENDING kaydedilir
    O->>I: initialize (basketId = sipariş id, callbackUrl = SITE_URL/odeme/sonuc)
    I-->>O: token, paymentPageUrl
    O-->>N: 201 sipariş (PENDING) ve paymentPageUrl
    N-->>B: { ok, paymentPageUrl }
    B-->>C: iyzico'nun sayfasına gider, sepet kalır
    C->>I: kart bilgileri (Zeydem'den hiç geçmez)
    I-->>C: token ile SITE_URL/odeme/sonuc'a döner (form POST)
    C->>N: POST /odeme/sonuc token
    N->>O: POST /payments {token}
    O->>I: sonucu token ile okur
    I-->>O: paymentStatus, basketId
    alt SUCCESS
        O->>O: sipariş PAID olur (iki kez sorulsa da bir kez)
        O-->>N: 200 {id, status: PAID}
        N-->>C: 303 ile /siparis/<id>?yeni=1, sepet orada boşalır
    else FAILURE ya da backend hatası
        O-->>N: 200 {id, status: PENDING} ya da hata
        N-->>C: 303 ile /odeme?odeme=basarisiz, mesaj, sepet kalır
    end
```

## Arayüz: backend

Kontrat (`contracts/openapi.yaml`):
- `Order.status` `PENDING` ya da `PAID`.
- `POST /orders` 201 ile siparişi (`PENDING`) ve iyzico'nun sayfası `paymentPageUrl`'i döner.
  iyzico ödemeyi başlatamazsa 500 ve hiçbir şey kaydedilmez.
- `POST /payments`, `{ token }` ile: sonucu iyzico'ya sorar. 200 `{ id, status }`: iyzico
  `SUCCESS` derse `PAID`, reddettiyse `PENDING`. Boş ya da iyzico'nun tanımadığı token için 400,
  `errors: [{ field: "token" }]`. İki kez sorulursa sipariş `PAID` kalır, cevap aynıdır.
- `GET /orders/{id}` değişmez; artık `PENDING` bir sipariş de dönebilir.

`PaymentGateway` iki adımlı olur:

```java
String start(PaymentStart start);              // bu siparişin iyzico sayfası
PaymentConfirmation confirm(String token);     // sipariş id'si ve PAID ya da REFUSED
```

`PaymentStart` sipariş id'sini, toplamı, müşteriyi ve her satırın adını, ürün id'sini, satır
toplamını taşır. `PaymentResult`'a `REFUSED` eklenir; service'teki `switch` onu ele almak zorunda.
iyzico'nun tanımadığı token bir `UnknownPaymentException`'dır (400).

`IyzicoGateway` (`payment` paketi, iyzipay-java 2.0.142, yeni bağımlılık) isteği kurar:
- `basketId` ve `conversationId`: sipariş id'si. `callbackUrl`: `SITE_URL` + `/odeme/sonuc`.
- `buyer`: ad ve soyad son boşluktan bölünür; `gsmNumber` `+905xxxxxxxxx`; `identityNumber`
  `11111111111` (sandbox kabul eder; canlı hesap gerçeğini ister); `ip` sabit bir adres
  (müşterinin adresi henüz taşınmıyor).
- İki adres de teslimat bilgilerinden; `basketItems`: satır başına bir tane, `PHYSICAL`,
  kategori "Gıda", fiyat = satır toplamı.
- Ayarlar: `IYZICO_API_KEY`, `IYZICO_SECRET_KEY`, `IYZICO_BASE_URL`
  (`https://sandbox-api.iyzipay.com`), `SITE_URL` (yerelde `http://localhost:3000`, canlıda
  Vercel adresi). Yerelde `backend/.env`'de, Render'da; asla git'te değil.

Sahte uygulama testlere taşınır (`FakePaymentGateway`, `test` profili): `start`
`https://pay.test/<sipariş id>` döner; `confirm("paid:<id>")` `PAID`, `confirm("refused:<id>")`
`REFUSED`, başka her token tanınmaz. `IyzicoGateway` diğer bütün profillerde çalışır.

## Arayüz: frontend

- `placeOrder` `{ ok: true, paymentPageUrl } | { ok: false }` döner.
- `CheckoutContents`: `ok` gelince `goTo(paymentPageUrl)` (`src/lib/navigate.ts`,
  `window.location.assign`'ı saran tek satır; testler onu değiştirebilsin diye). Sepet burada
  **boşalmaz**.
- Düğmenin üstünde not: "Bu bir deneme sitesidir; ödeme alınmaz. iyzico test kartlarıyla
  deneyebilirsiniz."
- `app/(magaza)/odeme/sonuc/route.ts`, `POST`: formdan `token`'ı okur,
  `POST ${BACKEND_URL}/payments` çağırır. `PAID` → 303 ile `/siparis/<id>?yeni=1`; başka her şey
  (red, 400, 500, cevap yok) → 303 ile `/odeme?odeme=basarisiz`.
- `/odeme?odeme=basarisiz`: `role="alert"`: "Ödeme tamamlanamadı. Kartınız onaylanmadı ya da bir
  sorun oldu; lütfen tekrar deneyin." Sepet kalır; alanlar yeniden boş başlar (hiç saklanmazlar).
- `/siparis/[id]`: `PENDING` bir sipariş bulunamaz (henüz "alındı" değil). `?yeni=1` ile sepeti
  bir kez boşaltan küçük bir istemci bileşeni, `ClearCart`, çizilir.

## Değişmezler

- Kart numarası Next.js sunucusuna da backend'e de ulaşmaz.
- Sipariş ancak backend iyzico'dan `SUCCESS`'i kendisi okuduktan sonra `PAID` olur; dönüşün kendi
  verisine güvenilmez.
- Sepet yalnızca ödenmiş bir siparişin onay sayfasında boşalır.

## Hata durumları

- **Reddedilen kart:** iyzico kendi sayfasında reddi gösterir, başka kartla denemeye izin verir;
  sipariş `PENDING` kalır, sepet durur. iyzico müşteriyi başarısız ödemeyle geri gönderirse
  `/odeme` mesajı gösterir.
- **iyzico ödemeyi başlatamaz** (yanlış anahtar, kapalı): `POST /orders` 500, hiçbir şey
  kaydedilmez; ödeme sayfası ZEY-25'in genel mesajını gösterir.
- **Müşteri iyzico'nun sayfasını kapatır:** sipariş `PENDING` kalır; başka bir şey olmaz.
- **Aynı dönüş iki kez** (sayfa yenileme): sipariş bir kez `PAID` olur; ikinci cevap aynıdır.

## Bilinen sınırlar

- Hiç ödenmemiş `PENDING` siparişler tabloda kalır; temizliği sonraya.
- Alıcının IP'si sabit bir adres, kimlik numarası sandbox'ınki.
- Reddedilen ödemeden sonra alanlar yeniden boştur.

## Kontroller

Backend, `OrderControllerTest` (sahte gateway):
- Doğru istek gelince `POST /orders` → 201, durum `PENDING`, `paymentPageUrl`
  `https://pay.test/<id>`, gerisi ZEY-25'teki gibi.
- Verilmiş bir siparişte `POST /payments {token: "paid:<id>"}` → 200 `{id, status: PAID}`, ve
  `GET /orders/<id>` `PAID` der.
- Aynı token iki kez gelince → iki cevap da aynı id ile `PAID`.
- `refused:<id>` gelince → 200 `{id, status: PENDING}`, sipariş `PENDING` kalır.
- Boş ya da gateway'in tanımadığı token gelince → 400, `errors` `token`.

Backend, `OrderServiceTest` (`@MockitoBean`): gateway'in `start`'ı siparişin id'sini ve toplam
`900.00`'ı alır.

Frontend:
- `placeOrder`: 201 → `{ ok: true, paymentPageUrl }`.
- `CheckoutContents`: `ok` gelince `goTo` sayfayı aldı ve sepet satırlarını koruyor; deneme sitesi
  notu görünür; başarısız ödeme prop'uyla uyarı görünür.
- `odeme/sonuc/route.ts`: `PAID` → 303 ile `/siparis/<id>?yeni=1`; `PENDING`, 400 ya da
  reddedilen fetch → 303 ile `/odeme?odeme=basarisiz`.
- `/siparis/[id]`: `PENDING` → bulunamadı; `?yeni=1` kaydedilmiş sepeti boşaltır.

Elle, sandbox'ta: iyzico'nun başarılı test kartıyla bir ödenmiş, reddeden bir test kartıyla bir
reddedilmiş sipariş; yerelde ve canlı sitede.

## Kaydedilen sandbox cevabı

29 Kasım 2026'da yerelde, sandbox anahtarlarıyla gönderildi.

- **Çağrılar:** `initialize` (başlat) ve `detail` (token ile sonuç), iyzipay-java üzerinden.
- **Gönderilen alanlar:** teslimat bilgilerinden alıcı ve iki adres (ad son boşluktan bölünür,
  telefon `+90…`); siparişten `price`, `paidPrice`, `basketId` (sipariş id'si) ve her satır için bir
  `basketItems`. Elimizde olmadığı için sabit: `identityNumber` `11111111111` ve alıcının IP'si.
- **Başarılı kart** (`5528790000000008`): iyzico token'ı `/odeme/sonuc`'a gönderdi, `detail`
  bizim `basketId` ile `SUCCESS` dedi, sipariş `PAID` oldu (1003), onay sayfası açıldı, sepet boşaldı.
- **Dokümanın hazırlamadığı:** reddedilen kart (`4111111111111129`, "Kart limiti yetersiz") siteye
  geri dönmüyor. iyzico hatayı kendi sayfasında gösteriyor, müşteriyi başka kartla denemek için
  orada tutuyor, callback göndermiyor. Sipariş `PENDING` kalıyor. Sitenin kendi hata yolu
  (`/odeme?odeme=basarisiz`) görülmedi; başarısız ödemeyle gelen bir callback için (ör. başarısız
  3D adımı) duruyor, denenmesi ZEY-26'nın.
- **Veri:** Hibernate `orders_status_check` kısıtını yalnızca `PAID`'e izin verecek şekilde kurmuştu;
  `ddl-auto` var olan bir kısıtı değiştirmiyor. `zeydem`, `zeydem_test` ve Neon'da elle
  değiştirildi: `CHECK (status IN ('PENDING','PAID'))`.

## Kapsam dışı

Cevap gelmemesi, geç cevap, kopan bağlantı (ZEY-26); gömülü kart alanı; iade, taksit; canlı
hesap; e-posta (ZEY-40); ödenmemiş siparişlerin temizliği.

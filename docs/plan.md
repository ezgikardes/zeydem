# Zeydem planı

Projenin haritası: hangi feature'lar var, her biri hangi biletlerden oluşuyor. Durum,
sprint'ler ve bilet ayrıntıları Jira'daki `ZEY` projesinde, davranışların ayrıntısı
`docs/features/` içindeki spec'lerde tutulur. Yeni bir bilet açılınca buraya bir satır eklenir.

## Hedef

Yeni bir müşteri ürünleri görür, sepete ekler, sipariş verip test modunda öder. Üretici giriş yapar,
siparişleri tek listede görür ve ürünlerini düzenler. Site internette yayındadır.

## Verilen kararlar

- Frontend Next.js, backend aynı repoda ayrı bir Java + Spring Boot servisidir (karar 003).
- Ödeme, sağlayıcının test modunda (sandbox) çalışır. Tek bir üretici hesabı vardır, müşteri hesabı
  yoktur.
- Diğer her teknoloji seçimi, ona ihtiyaç duyan bilet açılınca yapılır; o biletin spec'ine ya da
  `decisions/` altına yazılır.

**Kapsam dışı:** ceviz, İngilizce sürüm, müşteri hesapları, gerçek ödeme, kargo, siparişin
"gönderildi" olarak işaretlenmesi.

## İş nasıl bölünür

Feature (Jira'da epik) → gerekirse alt-feature (etiket) → bilet (Jira'da hikaye, tek kullanıcı
çıktısı) → biletin içinde, BE ve FE satırlarına ayrılmış uygulama adımları. Kurallar `CLAUDE.md`
içinde.

## Hazırlık · epik ZEY-1

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-7 | H1 Temizlik commit'i | – |
| ZEY-8 | H2 Kodu frontend/ altına taşı | FE |
| ZEY-9 | H3 CLAUDE.md'yi kök ve frontend olarak böl | – |
| ZEY-10 | H4 Planı Jira'ya ve docs/plan.md'ye aktar | – |
| ZEY-11 | H5 Sayfa taslakları ve mimari | FE |
| ZEY-39 | Tarayıcı testleri: ana akış her PR'da, kısa kontrol canlı sitede | FE+BE |

## F1 · Ürünleri keşfetmek · epik ZEY-2

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-12 | T1.1 Ziyaretçi ürünlerin listesini adı, fotoğrafı ve fiyatıyla görür | FE+BE |
| ZEY-13 | T1.2 Ziyaretçi bir ürüne tıklayınca detay sayfasını görür | FE+BE |
| ZEY-14 | T1.3 Satışta ürün yoksa ziyaretçi "Henüz ürün yok" mesajını görür | FE |
| ZEY-15 | T1.4 Ürünler yüklenemezse ziyaretçi hata mesajı görür | FE |
| ZEY-16 | T1.5 Var olmayan bir ürün adresinde ziyaretçi "Ürün bulunamadı" mesajını görür | FE |

## F2 · Sepet oluşturmak · epik ZEY-3

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-17 | T2.1 Ziyaretçi ürün sayfasından sepete ekler, header'daki sayı artar | FE |
| ZEY-18 | T2.2 Sayfa yenilense de ziyaretçinin sepeti kaybolmaz | FE |
| ZEY-19 | T2.3 Stokta olmayan ürün sepete eklenemez | FE+BE |
| ZEY-20 | T2.4 Ziyaretçi sepet sayfasında ürünleri, adetleri ve toplamı görür | FE |
| ZEY-21 | T2.5 Ziyaretçi sepetteki bir ürünün adedini artırır ya da azaltır | FE |
| ZEY-22 | T2.6 Ziyaretçi ürünü sepetten çıkarır; sepet boşsa "Sepetiniz boş" görür | FE |

## F3 · Sipariş verip ödemek · epik ZEY-4

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-23 | T3.1 Müşteri iletişim ve adres bilgilerini girer, sipariş özetini görür | FE |
| ZEY-24 | T3.2 Müşteri eksik ya da hatalı alanlarda hata mesajı görür | FE |
| ZEY-25 | T3.3a Müşteri siparişi tamamlar ve sipariş numarasıyla "Siparişiniz alındı" sayfasını görür | FE+BE |
| ZEY-41 | T3.3b Müşteri test kartıyla iyzico üzerinden öder | FE+BE |
| ZEY-26 | T3.4 Ödeme reddedilir ya da iyzico'dan cevap gelmezse müşteri anlaşılır bir cümle görür ve sepeti kaybolmaz | FE+BE |
| ZEY-27 | T3.5 Bu arada stok bittiyse sipariş verilemez, müşteri bilgilendirilir | FE+BE |
| ZEY-40 | T3.6 Müşteri sipariş özetini e-postayla alır | FE+BE |
| ZEY-50 | T3.7 Müşteri ödedikten sonra siteye dönemese de sipariş ödenmiş sayılır | BE |

## F4 · Siparişleri takip etmek · epik ZEY-5

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-28 | T4.1 Üretici kullanıcı adı ve şifreyle giriş yapar | FE+BE |
| ZEY-29 | T4.2 Üretici yanlış bilgi girerse hata mesajı görür | FE+BE |
| ZEY-30 | T4.3 Giriş yapmamış biri sipariş sayfasını açamaz, giriş sayfasına yönlendirilir | FE+BE |
| ZEY-31 | T4.4 Üretici çıkış yapar | FE+BE |
| ZEY-32 | T4.5 Üretici ödenmiş siparişleri en yeniden en eskiye doğru bir listede görür | FE+BE |
| ZEY-33 | T4.6 Üretici bir siparişin detayını görür: ürünler, adres, telefon | FE+BE |
| ZEY-49 | T4.7 Üretici bir ürünün fiyatını ve bilgisini düzenler | FE+BE |

## F5 · Çiftliği tanımak · epik ZEY-6

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-34 | T5.1 Ziyaretçi ana sayfada çiftliği ve ürün kategorilerini görür | FE+BE |
| ZEY-35 | T5.2 Header ve Hero'daki bağlantılar doğru yerlere gider | FE |
| ZEY-36 | T5.3 Ziyaretçi iletişim bilgilerini görür (footer'da, ayrı bölüm yok) | FE |

## F6 · Tasarım yenileme · epik ZEY-43

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-48 | T6.1 Ziyaretçi her sayfada yeni yazı tipini, renkleri, header'ı ve footer'ı görür | FE |
| ZEY-44 | T6.2 Ana sayfa çiftliği ve Manisa'yı anlatır | FE |
| ZEY-45 | T6.3 Ürün listesi ve ürün sayfası yeni tasarımla görünür | FE |
| ZEY-46 | T6.4 Zeytinyağı ve badem sayfaları yeni tasarımla ve doğru bilgiyle görünür | FE |
| ZEY-47 | T6.5 Sepet, ödeme ve sipariş sonucu yeni tasarımla görünür | FE |

## Epiğe bağlı olmayan işler

| Anahtar | Bilet | Taraf |
|---|---|---|
| ZEY-37 | Docker ile yerel veritabanı ve testler | BE |
| ZEY-38 | Portfolyoda ilk açılış beklemesin | FE+BE |
| ZEY-42 | Hata: Mobilde sayfa ekrandan geniş, yana kayıyor | FE |

## Doğrulama

- Her bilet: spec'teki kontroller testle yazılır. `frontend/` içinde `npm test`, `npm run lint` ve
  `npm run build`; `backend/` içinde testler.
- Ana akış her PR'da gerçek tarayıcıyla denenir (`npm run test:e2e`, karar 011). Her yayından sonra
  canlı sitede kısa bir kontrol kendiliğinden çalışır; sipariş vermez, elle denemenin yerini tutmaz.
- Kullanıcının gördüğü bir şeyi ya da backend'in davranışını değiştiren her bilet, merge'den sonra
  yayındaki sitede denenir: biletin kabul kriterleri ve dokunduğu akış. Yalnızca doküman ya da test
  değiştiyse gerekmez.
- Her sprint sonunda ana akış baştan sona bir kez denenir: ürün → sepet → test kartıyla ödeme →
  üreticinin sipariş listesi.

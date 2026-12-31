# ZEY-39: Ana akış her PR'da, kısa kontrol canlı sitede gerçek tarayıcıyla denenir

Gerekçeler `decisions/011-browser-tests.md` içinde.

## Arayüz

| Komut (`frontend/` içinde) | Ne yapar |
|---|---|
| `npm run test:e2e` | iki uygulamayı açar, ana akışı dener, kapatır |
| `npm run test:e2e:live` | canlı siteyi dener; hiçbir şey başlatmaz |

| Dosya | Ne tutar |
|---|---|
| `frontend/playwright.config.ts` | ana akışın ayarları: boyutlar, rapor, iki sunucu |
| `frontend/playwright.live.config.ts` | canlı kontrolün ayarları: adres `https://zeydem.vercel.app` |
| `frontend/e2e/*.spec.ts` | ana akış testleri |
| `frontend/e2e/live/*.spec.ts` | canlı kontrol |
| `.github/workflows/ci.yml` | üçüncü iş: `e2e` |
| `.github/workflows/live-check.yml` | canlı kontrol: yayından sonra ve elle |

- **Boyutlar:** her test iki kez çalışır, bilgisayar ve telefon. İkisi de Chromium. Telefonda
  Playwright'ın mobil taklidi (`isMobile`) ZEY-42 düzelene kadar kapalıdır: sayfa ekrandan geniş
  olduğu için tıklamalar yanlış yere gidiyor. Ekran boyutu ve dokunma telefonunkidir.
- **Portlar:** frontend 3100, backend 8099. Açık olan `npm run dev` ve 8080'deki backend etkilenmez.
- **Build klasörü:** testler `.next-e2e` kullanır, `npm run dev`'in `.next` klasörüne dokunmaz.
- **Veritabanı:** CI'da işle birlikte silinen bir PostgreSQL. Yerelde `zeydem_test`; verilen test
  siparişleri orada kalır, `zeydem`'e dokunulmaz.
- **Üretici hesabı:** `application-test.yaml`'daki test hesabı.
- **Rapor:** `frontend/playwright-report/`; her adımın ekran görüntüsü içindedir. CI'da "Artifacts"
  altından indirilir, kırmızı çalışmada da oluşur.

## Ön koşullar ve son koşullar

- **Önce:** yerelde PostgreSQL açık, `backend/.env` dolu, Chromium bir kez kurulmuş
  (`npx playwright install chromium`).
- **Sonra:** testlerin açtığı iki sunucu kapanır.

## Değişmezler

- iyzico hiç çağrılmaz.
- Canlı kontrol sipariş oluşturmaz: "Siparişi tamamla"ya basmaz ve sayfadan çıkan, `GET` dışındaki
  her isteği durdurur.
- Canlı kontrol giriş yapmaz; üreticinin şifresi GitHub'a konmaz.
- `src/main` içine test için kod girmez.
- `npm test` yalnızca Jest testlerini çalıştırır.

## Hata durumları

- **Sunuculardan biri açılmazsa:** testler başlamaz, komut hangi sunucunun açılmadığını yazar.
- **Bir test kalırsa:** iş kırmızı olur, yeniden denenmez; kararsız bir test gizlenmez, düzeltilir.
- **Canlı backend uyuyorsa:** canlı kontrol ilk sayfayı 90 saniyeye kadar bekler.
- **Canlı kontrol kırmızıysa:** yayın geri alınmaz; GitHub'da kırmızı görünür, kararı kişi verir.

## Akış

```mermaid
flowchart TD
  A["Tarayıcı: ürün sayfası, Sepete ekle"] --> B["Tarayıcı: sepet, Ödemeye geç"]
  B --> C["Tarayıcı: form, Siparişi tamamla"]
  C --> D["Next.js sunucusu: placeOrder"]
  D --> E["Backend: FakePaymentGateway, pay.test adresini döner"]
  E --> F["Tarayıcı: pay.test, sayfayı Playwright oynar"]
  F --> G["Next.js sunucusu: POST /odeme/sonuc"]
  G --> H["Backend: POST /payments"]
  H -->|ödendi| I["Tarayıcı: Siparişiniz alındı, sepet boş"]
  H -->|reddedildi| J["Tarayıcı: ödeme sayfası, sepet duruyor"]
```

## Kontroller

Bir satır bir test. Numara testin adına girer; böylece spec ile test dosyası yan yana okunur.

**Ana akış, `frontend/e2e/`** (her PR'da; her test bilgisayar ve telefon boyutunda):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| E1 | bir ürün sepette, teslimat formu dolu | "Siparişi tamamla"ya basılır, sahte ödeme onaylanır | "Siparişiniz alındı" ve sipariş numarası; header "Sepet (0)" |
| E2 | E1 gibi | "Siparişi tamamla"ya basılır, sahte ödeme reddedilir | ödeme sayfasında "Ödeme tamamlanamadı" mesajı; ürün sepette durur |
| E3 | üretici giriş sayfasında | doğru kullanıcı adı ve şifreyle "Giriş yap"a basılır | "Siparişler" başlığı, header'da kullanıcı adı |
| E4 | sepette 2 adet badem | adet "Artır" ile 10'a çıkarılır | tablo sütunlarının yatay yeri değişmez |
| E5 | üretici giriş yapmış, "Siparişler"de | "Çıkış yap"a basılır, sonra `/yonetim/siparisler` açılır | ikisinde de giriş sayfası (ZEY-31) |
| E6 | bir sipariş E1'deki gibi ödenmiş | üretici giriş yapar | o siparişin numarası listede, aynı satırda "Ödendi"; sayfa yana kaymaz (ZEY-32) |
| E7 | bir sipariş E1'deki gibi ödenmiş, üretici giriş yapmış | listede o siparişin tarihine tıklanır, sonra "← Siparişler"e basılır | siparişin numarası, ürünü, telefonu ve adresi; sayfa yana kaymaz; sonra yeniden liste (ZEY-33) |

**Canlı kontrol, `frontend/e2e/live/`** (yayından sonra; aynı iki boyutta):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| C1 | – | `/urunler` açılır | en az bir ürün, adı ve fiyatıyla |
| C2 | ilk ürün sepette | sepetten "Ödemeye geç"e basılır | teslimat formu ve "Siparişi tamamla" düğmesi |
| C3 | – | `/yonetim/giris` açılır | kullanıcı adı ve şifre alanları |

**Elle** (ZEY-39'un kabul kriterleri):

| # | Yap | Gör |
|---|---|---|
| L1 | ZEY-21'in düzeltmesini geçici olarak sil (`table-layout: fixed` ve `.fixedCol` genişliği, ikisi birden), `npm run test:e2e` çalıştır | E4 kırmızı |
| L2 | PR aç | `e2e` üçüncü kontrol; GitHub'da zorunlu yapıldıktan sonra kırmızıyken merge düğmesi kapalı |
| L3 | CI'daki raporu indir | her adımın ekran görüntüsü |
| L4 | merge et, yayının bitmesini bekle | canlı kontrol kendiliğinden başlar |

## Çalışmaya devam etmesi gerekenler

- `npm test`, `npm run lint`, `npx tsc --noEmit` ve `./mvnw test`: hepsi yine geçer.
- `npm run dev`, `npm run build` ve Vercel yayını: build klasörü ayarlanmadıkça `.next` kalır.

## Kapsam dışı

Gerçek iyzico sayfası, diğer tarayıcılar, piksel karşılaştırması, ZEY-42'nin düzeltilmesi (telefonda
yana kayma), canlıda üretici girişi yapmak.

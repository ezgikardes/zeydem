# Frontend notları

Next.js sitesi. Tüm repo için geçerli kurallar `../CLAUDE.md` içinde.

## Kurallar

- **Bileşenler veri çekmez.** Prop alırlar. Veri yükleme bileşenlerin dışında yaşar; böylece bir
  bileşen veritabanı ya da backend olmadan test edilebilir.
- **Arayüz metinleri Türkçedir.** İkinci dil olarak İngilizce planlanıyor; bileşenlere İngilizce
  metin gömme.
- **Backend'le yalnızca sayfalar konuşur.** Sayfa `${BACKEND_URL}/…` adresine sunucuda istek atar,
  sonucu prop olarak aşağı verir. `BACKEND_URL`'in başında `NEXT_PUBLIC_` yok, bu yüzden tarayıcıya
  hiç ulaşmaz. Yerelde `.env.local` içindedir (`BACKEND_URL=http://localhost:8080`, git yok sayar).
- **Renkler tasarım token'larından gelir.** `src/styles/tokens.css` onları
  `.design-system` sınıfında tanımlar; `(magaza)` ve `yonetim` layout'ları bu sınıfı her sayfanın
  çevresine koyar. `src/index.css` hâlâ taşınan ana sayfa bölümlerinin global sınıflarını (hero,
  section-title, btn) ve kendi `:root` renklerini tutar; `.design-system` içinde token'lar kazanır.
  Bileşenler `var(--…)` kullanır, hiçbir zaman renk değeri yazmaz; stilleri CSS Modules'tır.
- **Testler test ettikleri kodun yanında durur** (`format.ts` / `format.test.ts`).
- **Sepet tarayıcıda yaşar.** Onu kök layout'taki `CartProvider` tutar; bileşenler `useCart()` ile
  okur, provider dışında çağrılırsa hata fırlatır. Kurallar `src/lib/cart.ts` ve
  `docs/features/cart/spec.md` içinde. Provider sepeti `localStorage`'da `zeydem-cart-v1`
  altında tutar (`src/lib/cartStorage.ts`): ilk çizimden sonra okur, o okumadan önce asla yazmaz.
  Onu çizen testler önce `localStorage`'ı temizler.
- **Para tam kuruşla toplanır.** Fiyat metin olarak kalır (`"450.00"`, karar 005);
  `src/lib/money.ts` onu hesaplamak için kuruşa, göstermek için `formatPrice`'a gidecek metne
  çevirir. Asla `parseFloat` ya da `Number(price) * 100` kullanılmaz.

## Yapı

```
app/                Next.js girişi: layout.tsx (HTML iskeleti, CartProvider'ı tutar, index.css'i
                    import eder)
app/(magaza)/       mağazanın bütün sayfaları; layout.tsx tasarım sistemini, fontları ve header'ı (SiteHeader)
                    kurar. Klasör adı adrese eklenmez
  page.tsx          ana sayfa: Hero, ürünler (çekilir; hata yalnızca o bölümde görünür),
                    Testimonials
  zeytinyagi/       zeytinyağı sayfası: Features ve Tips, veri çekmez
  badem/            badem sayfası: şimdilik yer tutucu
  urunler/          ürün listesi: page.tsx veriyi çeker
  urunler/[slug]/   tek ürünün sayfası: page.tsx adreste adı geçen ürünü çeker
  sepet/            sepet sayfası: veri çekmez, sepeti CartContents okur
app/yonetim/        üretici ekranı, düz klasör (yonetim adreste); layout.tsx tasarım sistemini ve
                    fontları kurar, mağaza header'ı olmadan
  actions.ts        logout: backend'deki oturumu bitiren ve zeydem_admin çerezini silen Server Action
  giris/            giriş sayfası; actions.ts'teki login, oturum numarasını zeydem_admin
                    çerezinde tutan Server Action (karar 008)
  siparisler/       siparişler sayfası: çerezdeki numarayla GET /admin/me'ye, sonra GET /admin/orders'a
                    sorar, listeyi OrderList çizer; oturum yoksa giriş sayfasına yönlendirir
  siparisler/[no]/  tek siparişin sayfası: aynı oturumla GET /admin/orders/{number}'a sorar, OrderDetail
                    çizer; 404'te not-found.tsx. İki sayfanın isteği src/lib/askAsProducer.ts'te
src/components/     görsel React bileşenleri
src/lib/            bileşenlerin paylaştığı düz fonksiyonlar ve tipler (biçimlendirme, Product, cart.ts'teki
                    sepet reducer'ı); React yok
src/styles/         tokens.css, docs/features/design/design-system.md'deki renkler
public/products/    ürün fotoğrafları; veritabanı yalnızca yollarını tutar
tests/              Jest kurulumu, stiller ve görseller için mock'lar
e2e/                Playwright tarayıcı testleri (`*.spec.ts`); e2e/live/ canlı sitenin kısa kontrolü
```

## Komutlar

`frontend/` içinde çalıştır.

```bash
npm test          # Jest
npm run dev       # Next.js geliştirme sunucusu, port 3000
npm run build     # production build
npm run lint      # ESLint
npm run test:e2e       # tarayıcı testleri; iki uygulamayı kendisi açar, PostgreSQL açık olmalı
npm run test:e2e:live  # canlı sitenin kısa kontrolü, sipariş vermez
```

`npm run dev` ve `npm run build` aynı `.next` klasörüne yazar: build'den önce dev sunucusunu durdur,
yoksa `.next` silinene kadar stiller bozulur. `npm run test:e2e` ayrı bir klasör (`.next-e2e`) ve
ayrı portlar kullanır, dev sunucusu açık kalabilir.

## Next.js notları

- Bir dosya `"use client"` ile başlamadıkça bileşenler sunucuda çalışır. Bunu yalnızca state,
  effect veya olay yöneticisi gereken bileşenlere ekle.
- Next.js'te import edilen bir görsel bir nesnedir: `<img>`'ye `photo` değil `photo.src` ver.
- Hiçbir klasöre `pages` adını verme. Next.js bunu eski yönlendirme sistemi olarak okur.
- Klasör adresin bir parçasıdır, `page.tsx` oradaki sayfadır. Köşeli parantezli bir klasör
  (`[slug]`) her değerle eşleşir; sayfa değeri `params`'tan okur, Next.js 15 onu `await`
  edilecek bir promise olarak verir.
- Parantezli bir klasör (`(magaza)`) bir route group'tur: içindeki sayfalar onun layout'unu
  paylaşır, adı adrese eklenmez.

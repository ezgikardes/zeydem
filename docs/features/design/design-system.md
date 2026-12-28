# Tasarım sistemi

Sitenin görünümü, sayfalar yapılmadan önce kararlaştırıldı. Sayfa yerleşimleri `sketches/`
klasöründe; bu dosya onların nasıl renklendirileceğini ve hangi yazı tipiyle dizileceğini
söyler. ZEY-12 bunu koda çevirir: renkler tek bir token dosyasında CSS değişkeni olur, hiçbir
bileşen rengi doğrudan yazmaz.

## Renkler

| Token | Değer | Kullanım |
|---|---|---|
| `--ink` | `#2A211A` | Metin |
| `--brand` | `#4A3524` | Ceviz kahvesi: başlıklar, birincil butonlar, logo |
| `--sage` | `#8A9A6B` | İkincil: çerçeveler, ikonlar |
| `--sage-deep` | `#5E6F43` | Sage tonunda olması gereken metin |
| `--honey` | `#C99B52` | Sıcak vurgu: rozetler |
| `--surface` | `#FFFFFF` | Kartlar |
| `--bg` | `#F6F3EC` | Sayfa zemini |
| `--bg-warm` | `#F3E3C8` | Öne çıkan bantlar |
| `--line` | `#DCD3C2` | Ayraçlar |
| `--error` | `#B3261E` | Alan hatası: mesaj metni ve alan çerçevesi (ZEY-24) |

## Kontrast

Hedef: WCAG AA; gövde metni için 4.5:1, büyük metin için 3:1 ister.

| Zemin üstünde metin | Oran | Kural |
|---|---|---|
| `--bg` üstünde `--ink` | 14.2 | Gövde metni |
| `--surface` üstünde `--ink` | 15.8 | Kart üstündeki metin |
| `--brand` üstünde `--bg` | 10.4 | Birincil butonlar |
| `--bg` üstünde `--sage-deep` | 4.9 | Sage tonlu metin, yalnızca açık zeminde |
| `--honey` üstünde `--ink` | 6.2 | Honey yalnızca koyu metin taşır |
| `--honey` üstünde beyaz | 2.5 | Asla |
| `--sage` üstünde beyaz | 3.0 | Asla; sage çerçeve ve ikon içindir, metin zemini değil |
| `--surface` üstünde `--error` | 6.5 | Alan hata mesajları (küçük metin) |
| `--bg` üstünde `--error` | 5.9 | Sayfa zemininde alan hata mesajları |

`--bg` üstünde `--line` 1.3: yalnızca ayraç; ziyaretçinin formu kullanmak için görmesi
gereken bir alan çerçevesi asla. Yeni bir metin–zemin çifti kullanılmadan önce ölçülür ve bu
tabloya eklenir.

## Yazı

- Başlıklar: Fraunces (serif). Gövde: Inter (sans). İkisi de `next/font` ile sitenin
  kendisinden sunulur, çalışırken Google'dan yüklenmez.
- Boyutlar: display 40–56px, başlıklar 24–32px, gövde 16–18px, etiketler 11–12px geniş harf
  aralıklı.
- Gövde satırları 60–75 karakter arasında kalır.

## Logo

Şimdiki sitenin logosu kalır: zeytin yeşili el yazısı "Zeydem", Y harfi zeytin yaprağı olarak
çizilmiş. `frontend/src/assets/logos/` içinde iki dosya: `zeydem-logo.png` (yeşil) ve
`zeydem-koyu-logo.png` (koyu). Tek bir `Logo` bileşeninin arkasında durur, yeni bir çizim tek
dosyayı değiştirir.

## MVP'deki bileşenler

Her biri onu gerektiren ilk biletle gelir.

| Bileşen | İlk bilet |
|---|---|
| `Button`, `ProductCard`, `ProductGrid` | ZEY-12 |
| Sepet sayaçlı `Header` (`SiteHeader`, ZEY-34'ten beri her sayfada), iletişim bilgili `Footer` | ZEY-17, ZEY-35, ZEY-36 |
| `QuantityInput` | ZEY-17 |
| Hata mesajlı `Input` | ZEY-23, ZEY-24 |
| `Logo` (şimdiki logo bir bileşene taşınır) | ZEY-34 |

MVP dışında: dil seçici, boyut seçici, galeri, iletişim formu.

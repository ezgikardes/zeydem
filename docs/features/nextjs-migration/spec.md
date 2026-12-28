# Siteyi Vite'tan Next.js'e taşımak: spec

Issue: #3 · Teknik iş: kullanıcı için hiçbir şey değişmez.

Bir sonraki bilet ürünleri veritabanından okuyor. Next.js'te bu kod sunucuda çalışır; Vite'ta
tarayıcıda çalışırdı. Önce taşımak, veri kodunun bir kez yazılması demek.

---

## 1. Bu değişiklik ne yapar, neye dokunmaz

### Yapar

- Siteyi çalıştıran ve build eden araç olarak Vite'ın yerine Next.js'i koyar.
- Sayfa girişini `index.html` + `src/main.jsx` + `src/App.jsx` üçlüsünden Next.js'in `app/`
  klasörüne taşır: bir layout, bir sayfa.
- Mevcut her bileşeni olduğu gibi çalışır tutar: Header, Hero, Features, Tips, Products,
  Testimonials.
- Ana sayfanın HTML'ini sunucuda oluşturur; böylece ürün adları, herhangi bir JavaScript
  çalışmadan önce sayfa kaynağında bulunur.

### Dokunmaz

| Dokunulmayan | Neden |
|---|---|
| Yeni sayfalar veya route'lar | Yönlendirme mümkün hale gelir ama burada yeni bir URL eklenmez |
| Ürünleri veritabanından okumak | Sonraki bilet |
| İngilizce sürüm | İleriki bir bilet |
| Yeni renkler, fontlar, logo | İleriki bir bilet; site aynı görünmeli |
| `next/image` | Boyutlandırmayı ve CSS'i değiştirir; site aynı görünmeli. İleride kendi bileti olacak |
| `.jsx` dosyalarını TypeScript'e çevirmek | Taşıma için gerekli değil |

---

## 2. Arayüz: ne girer, ne çıkar

Yeni bir fonksiyon ya da bileşen yok. Arayüz, projenin şeklidir.

### Giren: bugün

```
index.html          HTML iskeleti, Rubik font bağlantısı, <div id="root">
src/main.jsx        React'i #root'a bağlar, index.css'i import eder
src/App.jsx         Header + Home
vite.config.js      Vite ayarları
```

### Çıkan: sonra

```
app/layout.tsx      HTML iskeleti: <html lang="tr">, Rubik font bağlantısı, index.css
app/page.tsx        Header + Home; App.jsx'in yaptığı iş
next.config.mjs     Next.js ayarları
```

`src/components/`, `src/data/`, `src/utils.ts` ve `src/index.css` oldukları yerde kalır.

`src/pages/Home.jsx`, `src/components/Home.jsx` olarak taşınır. Next.js'te `pages` adlı bir klasör
sadece bir isim değildir: eski yönlendirme sistemini işaret eder ve varlığı, Next.js'in uygulamayı
proje kökü yerine `src/` içinde aramasına yol açtı. İlk build sırasında fark edildi.

### Komutlar

| Komut | Önce | Sonra |
|---|---|---|
| `npm run dev` | 5173 portunda Vite geliştirme sunucusu | 3000 portunda Next.js geliştirme sunucusu |
| `npm run build` | Vite build | Next.js build |
| `npm start` | — | build edilmiş siteyi sunar |

### Görseller

Statik bir görsel import'u her araçta farklı bir değer verir:

| | Vite | Next.js |
|---|---|---|
| `import hero from './hero.png'` | bir metin yolu: `"/assets/hero-abc123.png"` | bir nesne: `{ src, width, height }` |

Bu yüzden import edilmiş bir görseli `<img>`'ye veren her yer ondan `.src` okur: `src={hero}`,
`src={hero.src}` olur. Bu, 5 bileşende 15 yer ve `src/data/products.ts` içindeki iki görsel demek.

`Product.image` bir `string` olarak kalır. Mock veri `bottledOliveOil.src` geçirir, böylece
`ProductList` değişmez.

Görselleri metin yolu olarak `public/` klasörüne taşımak yerine import kalır, çünkü var olmayan bir
dosyanın import'u build'i bozar. Yanlış bir metin yolu ise ancak canlı sitede kırık bir görsel
olarak ortaya çıkardı.

---

## 3. Önce ne doğru olmalı, sonra ne garanti edilir

### Önce

1. Hiçbir bileşen state, effect veya olay yöneticisi kullanmıyor. Her bileşen `"use client"`
   işareti olmadan sunucuda çalışabilir.
2. Her görsel `src/assets/` içinden statik bir import.

### Sonra

1. Ana sayfa öncekiyle aynı görünür: aynı bölümler, aynı sıra, aynı font, aynı görseller, aynı
   fiyatlar.
2. Sunucunun `/` için gönderdiği HTML, ürün adlarını ve fiyatlarını zaten içerir.
3. `npm run build` başarılı olur.
4. `vite.config.js`, `index.html`, `src/main.jsx`, `src/App.jsx` yoktur ve `package.json` içinde
   Vite paketi yoktur.
5. Sayfa başlığı "Vite + React" yerine "Zeydem" olur. Görünen tek fark budur ve bilerek yapılmıştır.

---

## 4. Ne ters gidebilir, gittiğinde ne olur

| Ne ters gidebilir | Nasıl fark ederiz | Ne yaparız |
|---|---|---|
| Bir görsel `<img>`'ye `.src` olmadan verilir | Görsel görünmez; HTML'de `src="[object Object]"` yazar | `.src` okunur. Taşımadan sonra her `<img>` gözle kontrol edilir |
| `index.html` kalkınca Rubik font bağlantısı kaybolur | Metin sistem fontuna düşer | Bağlantı `app/layout.tsx` dosyasının `<head>` kısmına taşınır |
| `index.css` bir bileşenden import edilir | Next.js reddeder: global CSS yalnızca layout'ta import edilebilir | Yalnızca `app/layout.tsx` içinde import edilir |
| Next.js'in route aradığı herhangi bir yerde `pages` adlı bir klasör vardır | Build bozulur: `Cannot find module '../../src/app/page.js'` | Hiçbir klasöre `pages` adı verilmez. `src/pages/` yeniden adlandırıldı |
| ESLint ayarı hâlâ Vite eklentisini yüklüyor | `npm run lint` bozulur | Yalnızca Vite'a ait kural ayardan çıkarılır |
| Bir görsel dosyası yeniden adlandırılır ya da silinir | — | Build, eksik dosyanın adını vererek bozulur. Bu istenen bir şey: import'ların tutulma sebebi bu |

### Burada bilerek ele alınmayanlar

- Görsel optimizasyonu. `next/image` sayfaları hızlandırırdı ama görsel bir değişiklik.
- Sunucu tarafında veri yükleme. Henüz hiçbir şey veri yüklemiyor; bunu sonraki bilet yapacak.

---

## Çalıştırılabilir kontroller

**Kontrol 1 · normal yol**
- **Verilen:** Next.js üzerinde çalışan site
- **Ne zaman:** sunucudan `/` istendiğinde
- **O zaman:** geri gönderdiği HTML "Natürel Sızma Zeytinyağı · 1 L" ve "400,00 TL" içerir

**Kontrol 2 · bir şey ters gider**
- **Verilen:** yeniden adlandırılmış, import edilmiş bir görsel dosyası
- **Ne zaman:** site build edildiğinde
- **O zaman:** build bozulur ve eksik dosyanın adını verir

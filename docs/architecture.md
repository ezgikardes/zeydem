# Mimari

MVP'nin nasıl kurulduğu: kimler kullanıyor, hangi parçalar nerede çalışıyor, veri neye
benziyor. Henüz açık olan noktalar **⚑** ile, onları belirleyecek biletle birlikte
işaretlidir. Sayfa yerleşimleri `docs/features/design/sketches/` klasöründe.

## Bağlam

Dükkânı kimler kullanıyor ve dükkân hangi dış sistemlere bağlı.

```mermaid
flowchart LR
    customer(["Müşteri<br/>ürünlere bakar, sipariş verir, öder"])
    producer(["Üretici<br/>siparişleri okur"])
    shop["Zeydem dükkânı"]
    payment["Ödeme sağlayıcısı<br/>test modu ⚑ ZEY-25"]

    customer -- "ürünler, sepet, ödeme" --> shop
    producer -- "giriş, sipariş listesi" --> shop
    shop -- "kartla ödemeyi alır" --> payment
```

Müşteri hesabı ve kargo entegrasyonu yok (bkz. `docs/plan.md`); sipariş e-postası ZEY-40'ta gelecek.

## Konteynerler

Ayrı ayrı çalışan parçalar ve birbirleriyle nasıl konuştukları.

```mermaid
flowchart LR
    browser["Tarayıcı"]
    subgraph vercel["Vercel"]
        next["Next.js frontend<br/>sayfalar sunucuda oluşturulur"]
    end
    subgraph render["Render"]
        api["Spring Boot backend<br/>Java 17, REST + JSON"]
    end
    subgraph neon["Neon"]
        db[("PostgreSQL")]
    end
    payment["Ödeme sağlayıcısı ⚑ ZEY-25"]

    browser -- "HTTPS" --> next
    next -- "REST, kontrat OpenAPI'de" --> api
    api -- "JPA" --> db
    api -- "ödeme isteği" --> payment
```

| Konteyner | Tuttuğu | Tutmadığı |
|---|---|---|
| Next.js frontend | Sayfalar, bileşenler, sepet (tarayıcının deposunda) | Güvendiği fiyatlar, stok, siparişler |
| Spring Boot backend | Ürünler, siparişler, üretici girişi, ödeme çağrısı | HTML, ekran metinleri |
| PostgreSQL | Ürünler, siparişler, sipariş satırları | Kart bilgileri (sağlayıcıda kalır) |

Yerelde backend EDB kurulum programıyla kurulmuş PostgreSQL 18 kullanır; canlıdaki Neon'da. Şemayı
Hibernate entity'lerden oluşturur, örnek ürünler tekrar çalıştırılabilir bir seed SQL'den
gelir (ZEY-12).

## Sınırlar

- **Tarayıcı backend'i çağırmaz.** Sayfalar veriyi Next.js sunucusunda çeker; böylece backend
  adresi gizli kalır ve CORS ayarı gerekmez. Tek istisna, sağlayıcı gerektirirse, ödeme
  sağlayıcısının backend'e geri dönüşüdür (ZEY-25).
- **Önce kontrat.** Her endpoint'in isteği, cevabı ve hataları iki taraftan önce OpenAPI'de
  yazılır. Frontend yalnızca kontrattaki alanları okur.
- **Entity'ler backend'in içinde kalır.** Controller'lar DTO döner; kolon adları, SQL ve stack
  trace sınırı geçmez. Hatalar tek biçimdedir, `ProblemDetail`, doğru HTTP koduyla.
- **Hata boş liste değildir.** Boş liste "ürün yok", hata "bilmiyoruz" demektir. Frontend
  ikisini farklı gösterir (ZEY-14, ZEY-15).
- **Fiyata sunucu karar verir.** Sipariş ürün id'lerini ve adetleri taşır; fiyatları backend
  bulur ve toplamı hesaplar (ZEY-25).
- **Katmanlar tek yönlüdür.** Backend'de: controller → service → repository. Controller
  repository'yi doğrudan çağırırsa ArchUnit build'i kırar (ZEY-12).
- **Bileşenler veri çekmez.** Frontend bileşenleri props alır; backend olmadan test edilebilir.
- **Sırlar sunucuda kalır.** Ödeme anahtarları ve üretici şifresinin hash'i backend'in ortam
  değişkenlerinde durur, asla `NEXT_PUBLIC_` önekli bir değişkende değil.

## Alan modeli

```mermaid
classDiagram
    class Product {
        id
        slug : benzersiz, okunur
        name
        description
        category : zeytinyağı | badem
        amount : sayı, 1 ya da 500
        unit : L | g | kg
        price : TL, iki ondalık
        photo
        stock
    }
    class Order {
        id
        orderNumber
        status : PENDING | PAID | FAILED
        customerName
        phone
        city
        district
        address
        total : TL
        createdAt
    }
    class OrderLine {
        productName : kopya
        unitPrice : kopya
        quantity
        lineTotal
    }
    class ProducerAccount {
        username
        passwordHash
    }

    Order "1" *-- "1..*" OrderLine
    OrderLine "*" --> "1" Product
```

- **Her boyut ayrı bir ürün.** "Naturel Sızma Zeytinyağı 1 L" ve "… 5 L" kendi slug'ı, fiyatı
  ve stoğu olan ayrı ürünlerdir. Aynı sayfada boyut değiştirmek MVP'de yok.
- **Fiyatlar iki ondalıklı TL'dir:** veritabanında `NUMERIC(10,2)`, Java'da `BigDecimal`.
- **Miktar ve birim ayrı alanlardır,** "1 L" gibi tek bir metin değil. Sayfa ikisini birleştirip
  gösterir; ayrı durdukları için litre ya da kilo fiyatı gösterilmesi gerekirse kontrat
  değişmeden hesaplanabilir.
- **Sipariş satırı ürünün adını ve fiyatını kopyalar.** Sonradan değişen bir fiyat geçmiş bir
  siparişi değiştirmemeli.
- **Sipariş durumu** PENDING → PAID ya da PENDING → FAILED ilerler. Durumlar ve ödeme akışı
  ZEY-25 spec'inde çizilir.
- **ProducerAccount** tek giriş hesabıdır. Nerede tutulacağı ve oturumun nasıl çalışacağı:
  ⚑ ZEY-28.

Hangi bilet hangi alanı ekliyor:

| Alan | Bilet |
|---|---|
| `Product`: name, photo, price, amount, unit | ZEY-12 |
| `Product`: slug, description | ZEY-13 |
| `Product`: stock | ZEY-19 (sipariş anında ZEY-27'de düşülür) |
| `Product`: category | ZEY-34 |
| `Order`, `OrderLine`, status | ZEY-25 |
| `ProducerAccount` | ZEY-28 |

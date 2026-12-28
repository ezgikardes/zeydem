# 003 · Ayrı bir Java + Spring Boot backend

**Durum:** Kabul edildi

**Bağlam:** Mağaza, kendine ait verisi olmayan bir Next.js sitesi: önceki ürün listesi bir
örnek dosyadan okuyordu ve MVP planından önce kaldırıldı. ZEY-12'den itibaren MVP'nin
veritabanında ürünlere, sonra siparişlere, bir ödeme çağrısına ve bir üretici girişine ihtiyacı
var (`docs/plan.md`). Bu veriyi ve bu kuralları bir şeyin tutması gerekiyor; proje aynı zamanda
Java ve Spring Boot'un öğrenildiği yer.

**Seçenekler:**
- **Yalnızca Next.js:** aynı uygulamadaki route handler'lar ve sunucu kodu veritabanıyla konuşur.
  Tek dil, tek deploy.
- **Hazır bir backend hizmeti** (API'si kendiliğinden oluşan, girişi hazır gelen bir veritabanı).
  Az kod, ama kurallar başkasının ürününde yaşar.
- **Ayrı bir Spring Boot servisi:** `frontend/`'in yanında `backend/` içinde, Next.js sunucusu
  tarafından REST ile çağrılır.

**Karar:** Ayrı bir Spring Boot servisi, şu parçalarla:

| Parça | Seçim |
|---|---|
| Dil, framework | Java 17, Spring Boot (Java 17'de çalışan güncel sürüm hattı; tam sürüm Spring Initializr'dan) |
| Build | Maven, Maven wrapper (`./mvnw`) üzerinden; ayrıca kurulum gerekmez |
| Veritabanı | PostgreSQL 18: yerelde EDB kurulum programı, canlıda Neon |
| Şema | Hibernate entity'lerden kurar (`ddl-auto=update`) |
| Örnek veri | Her açılışta çalışan ve hiçbir satırı çoğaltmayan tek bir seed SQL dosyası |
| Testler | JUnit; Testcontainers gelene kadar (ZEY-37) ayrı bir yerel test veritabanına karşı |
| Deploy | Render, bir `Dockerfile`'dan build edilir |

**Neden bu seçenek:**
- Java ve Spring Boot öğrenmek projenin bir yan etkisi değil, hedefi.
- İkinci bir servis sınırı gerçek kılar: frontend yalnızca kontratın (OpenAPI) verdiğini
  görebilir, böylece entity'ler ve sütun adları kazara sızamaz.
- Maven build'i tek, sade bir XML dosyasında anlatır ve Spring kaynaklarının çoğu onu kullanır;
  wrapper sürümünü repoda sabitler.
- Neon'un ücretsiz PostgreSQL'i süresi dolmaz ve kullanılmadığında uyur; Render'ın ücretsiz
  veritabanı süreli, oysa site teslimden sonra da açık kalmalı.
- Render'da yerleşik bir Java ortamı yok; orada bir Java servisini çalıştırmanın yolu bir
  `Dockerfile`.

**Kanıt:** Java 17 kurulu; Maven, PostgreSQL ve Docker kurulu değil (3 Kasım 2026'da kontrol
edildi). Mimari (`docs/architecture.md`) backend'i zaten ayrı bir container olarak çiziyor ve
tarayıcıyı ondan uzak tutuyor.

**Kabul edilen bedel:**
- İki dil (TypeScript ve Java) ve iki deploy (Vercel ve Render); her birinin kendi ayarları ve
  logları var. Yeni bir ürün alanı gibi iki tarafa da dokunan bir değişiklik iki kez yapılır ve
  iki kez yayına alınır, önce backend.
- Tek uygulamada olmayacak bir ağ çağrısı. Sayfanın verisi Next.js sunucusu (Vercel) → internet
  → backend (Render) → veritabanı (Neon) yolunu izler ve her adım yavaşlayabilir ya da düşebilir;
  ziyaretçinin bir hata durumuna (ZEY-15) ihtiyacı olmasının nedeni bu.
- Hibernate her açılışta entity'leri veritabanıyla karşılaştırır. Eksik bir tabloyu oluşturur,
  eksik bir sütunu ekler, ama var olanı hiç değiştirmez ya da silmez: bir alanın tipi değişirse
  sütun eski tipte kalır; `photo` alanının adı `photoUrl` olursa yeni, boş bir sütun eklenir ve
  veri eskisinde kalır. Şemanın geçmişini de tutmaz; yerelde elle yapılan bir değişikliğin Neon'da
  da yapılması hatırlanmalıdır. `amount`'un baştan ondalıklı olmasının nedeni bu (ZEY-12 spec'i).
- `Dockerfile` yerelde denenemez: Docker kurulu değil. Onu Render build eder, yani bir hata
  yalnızca Render build'inde ortaya çıkar. Docker iki nedenle teslime kadar dışarıda kalır
  (ZEY-37): geliştirme bilgisayarının 8 GB RAM'i var ve Docker Mac'te editörün, Next.js'in,
  Spring Boot'un ve testlerin yanında 2 GB ya da daha fazla yer kaplayan bir sanal makine
  çalıştırır; onu öğrenmek de ilk backend sprint'iyle yarışır. `Dockerfile` Render'da düşmeye
  devam ederse, yalnızca onu yerelde bir kez build etmek için daha hafif bir Docker uygulaması
  (OrbStack) kurulabilir.
- Render'ın ücretsiz planı istek gelmeyen yaklaşık 15 dakikadan sonra uyur; ondan sonraki ilk
  istek 30–60 sn sürer (ZEY-38).

**Ne zaman yeniden bakılır:** bir şema değişikliğinin canlı veriyi koruması gerektiğinde
(`ddl-auto`'nun yerini o zaman Flyway gibi bir migration aracı alır); Docker geldiğinde (ZEY-37);
ya da uyku gecikmesi kabul edilemez olduğunda (ZEY-38).

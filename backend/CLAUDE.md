# Backend notları

Spring Boot servisi. Tüm repo için geçerli kurallar `../CLAUDE.md` içinde; arkasındaki seçimler
`decisions/003` (Java, Render, Neon), `004` (katmanlar) ve `005` (fiyatlar) içinde.

## Kurallar

- **Katmanlar tek yönde çağırır:** controller → service → repository → domain; controller ve
  service `dto` kullanabilir. `payment`, `service`'teki `PaymentGateway`'i uygular ve hiçbir şey
  `payment`'a bağlı değildir. `config`, `SecurityConfig` gibi Spring ayarlarını tutar ve onu hiçbir
  katman kullanmaz. Bunu bozan bir sınıf olursa `LayerRulesTest` (ArchUnit) kırılır.
- **Servisten yalnızca DTO çıkar.** Entity'ler içeride kalır; bir cevap `contracts/openapi.yaml`'daki
  alanların tam olarak aynısını taşır, controller testi alan alan kontrol eder.
- **Her hata bir `ProblemDetail`'dır.** `ProblemDetailHandler` hatayı log'a yazar ve mesajını, SQL'i
  ya da stack trace'i cevaba koymaz.
- **"Bulunamadı" bir HTTP durumu değil, servisin exception'ıdır.** Servis
  `ProductNotFoundException` ya da `OrderNotFoundException` fırlatır; handler onu `detail`'siz bir
  `404`'e çevirir ve log'a yazmaz: beklenen bir cevaptır, hata değil.
- **Yanlış istek gövdesi, alanları adlandıran bir `400`'dür.** Bean Validation kuralları istek
  DTO'larındadır (controller'da `@Valid`); yalnız veritabanının denetleyebildiği bir kural
  (bilinmeyen ürün) servisin exception'ıdır. İkisi de yalnız `errors: [{ field }]` döner: mesajı
  frontend yazar.
- **Fiyatlar `BigDecimal`**, veritabanında `NUMERIC(10,2)`, JSON'da string. Asla `double`.
- **Gizli bilgiler git'e girmez.** Yerelde `backend/.env` içindedir (yok sayılır); canlıda Render
  ortam değişkenleridir (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `IYZICO_API_KEY`,
  `IYZICO_SECRET_KEY`, `IYZICO_BASE_URL`, `SITE_URL`, `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`).
  İki `ADMIN_` değişkeni olmadan backend başlamaz.
- **`/admin/**` üreticinin oturumunu ister** (karar 008); diğer her yol açık kalır. Kurallar
  `SecurityConfig`'te; oturumun olmaması ve yanlış giriş aynı 401 ProblemDetail'dir,
  `ProblemDetailHandler` yazar ve hiçbir zaman loglanmaz.
- **Testler iyzico'yu asla çağırmaz.** `test` profilinde çalışırlar; orada `FakePaymentGateway`
  (`src/test` içinde) onun yerine geçer, diğer her profilde `IyzicoGateway` çalışır. Log satırları
  yalnızca sipariş id'sini ve iyzico'nun hata kodunu taşır, müşterinin ya da kartın bilgisini asla.

## Yapı

```
src/main/java/com/zeydem/
  config/           SecurityConfig: hangi yollar oturum ister, üretici hesabı
  controller/       HTTP endpoint'leri ve ProblemDetail handler'ı
  payment/          PaymentGateway'in arkasındaki: IyzicoGateway (iyzipay-java, sandbox)
  service/          asıl iş; entity'leri transaction içinde DTO'ya çevirir
  repository/       Spring Data arayüzleri
  domain/           JPA entity'leri
  dto/              frontend'e geçen veri
src/main/resources/
  application.yaml  ayarlar; yerelde .env'i okur
  data.sql          örnek ürünler, sabit id'ler, her açılışta çalışır
src/test/           JUnit testleri; application-test.yaml onları zeydem_test'e yönlendirir
Dockerfile          Render'ın servisi nasıl derleyip çalıştırdığı
```

## Komutlar

`backend/` içinde çalıştır.

```bash
./mvnw test                     # tüm testler; VS Code test paneli ArchUnit testini göstermez
./mvnw test -Dtest=SınıfAdı     # tek bir test sınıfı
./mvnw spring-boot:run          # servis http://localhost:8080 adresinde
```

## Veritabanı

- Yerelde: EDB kurulum programıyla PostgreSQL 18, `zeydem` rolü, `zeydem` (çalışan uygulama) ve
  `zeydem_test` (testler) veritabanları. Canlıda: Neon, Frankfurt.
- Hibernate tabloları kurar ve genişletir (`ddl-auto=update`) ama var olan bir kolonun tipini asla
  değiştirmez: böyle bir değişiklik elle, hem yerelde hem Neon'da yapılır.
- `data.sql`, `ON CONFLICT (id) DO NOTHING` ile ekler. İçindeki bir örnek satırı sonradan
  değiştirmek var olan satırı değiştirmez; değişikliği veritabanında da yap.
- **Enum sütununa yeni bir değer**, Hibernate'in sütunla birlikte kurduğu denetim
  (`orders_status_check`) tarafından reddedilir ve `ddl-auto` onu değiştirmez. Denetimi her
  veritabanında elle değiştir; örneği `PENDING` için `docs/features/checkout/spec.md` içinde,
  "Kaydedilen sandbox cevabı".
- **Satırları olan bir tabloya yeni zorunlu sütun** Hibernate tarafından eklenemez: yalnızca bir
  uyarı yazar, ardından seed hata verir. Sütunu her veritabanında (`zeydem`, `zeydem_test`, Neon)
  elle ekle: önce boş olabilir sütun, sonra satırları doldur, sonra `NOT NULL`. Neon'da `NOT NULL`
  adımı yeni backend deploy edilene kadar bekler, çünkü eski backend her uyanışta seed'ini yeniden
  çalıştırır. Örnek: `docs/features/product-detail/spec.md`, "Veri".
  Bu elle adımlar yalnızca örnek veri için uygundur. Dükkân gerçek müşterilere açılmadan önce
  şema değişiklikleri, açılışta numaralı SQL dosyalarını çalıştıran bir migration aracına taşınır
  (düz SQL kullanan Flyway bu projeye uyar; Liquibase daha ağır bir seçenek) ve `ddl-auto`
  `validate` olur, yani Hibernate tabloları yalnızca denetler. Yeni bir bağımlılık olduğu için
  önce karar verilir.

## Deploy

Render `Dockerfile`'ı `backend` klasöründen derler; yerelde Docker kurulu değil, bu yüzden içindeki
bir hata yalnızca Render build'inde görünür. Testler orada çalışmaz (veritabanı yok): push'tan önce
çalıştır. Ücretsiz makine yaklaşık 15 dakika sonra uyur; ondan sonraki ilk istek bir dakikaya kadar
bekler.

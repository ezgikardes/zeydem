# 004 · Backend tek yönde çağıran katmanlara ayrılır

**Durum:** Kabul edildi

**Bağlam:** Backend ZEY-12 ile başlıyor. Bir Spring Boot uygulaması her sınıfın her sınıfı
çağırmasına izin verir: bir controller veritabanını kendisi okuyabilir, bir entity doğrudan JSON
olarak dönebilir. İkisi de ilk gün çalışır, sonra sızar: sütun adları frontend'e ulaşır, iş
kuralları controller'lara dağılır. Bir testin denetlediği katman sınırları gerekiyor.

**Seçenekler:**
- **Katmana göre paket:** `controller`, `service`, `repository`, `domain`; her biri her özellik
  için o türden sınıfları tutar.
- **Özelliğe göre paket:** `product`, `order`; her biri kendi controller, service ve
  repository'sini tutar.
- **Kural yok:** sınıflar düştükleri yerde kalır, gözden geçirmeye güvenilir.

**Karar:** `com.zeydem` altında katmana göre paket:

```mermaid
flowchart TD
    controller["controller<br/>HTTP giriş çıkış,<br/>ProblemDetail olarak hatalar"]
    service["service<br/>kurallar; entity'leri DTO'ya çevirir"]
    repository["repository<br/>Spring Data arayüzleri"]
    domain["domain<br/>JPA entity'leri"]
    dto["dto<br/>her cevabın biçimi"]
    payment["payment<br/>PaymentGateway'in arkasındaki"]

    controller --> service
    controller --> dto
    service --> dto
    service --> repository
    service --> domain
    repository --> domain
    payment --> service
```

- Bir controller yalnızca service'leri çağırır. Repository'yi de entity'yi de hiç görmez.
- Bir service DTO döner; böylece bir entity service ve repository katmanlarından hiç çıkmaz.
- DTO'lar (`ProductResponse`…) diğerlerinin yanında, kendi `dto` paketinde durur: onları hem
  controller hem service kullanır, yani ikisinden birine ait değildir. Bir DTO diğer katmanlardaki
  hiçbir şeye bağımlı olmaz; HTTP cevabının biçimidir ve record olarak yazılır.
- Her hatayı bir `ProblemDetail`'e çeviren tek handler `controller` içinde durur.
- **Ödeme seam'i (ZEY-25):** siparişin ihtiyaç duyduğu arayüz `PaymentGateway`, `service`
  içindedir, çünkü onu kullanan taraf sahiplenir. Arkasındaki (hep ödeyen sahte, ZEY-41'de iyzico)
  `payment` içindedir; onu uygulamak için `service`'e uzanabilir. `payment`'a hiçbir şey uzanmaz,
  bu yüzden `OrderService` parayı hangi sağlayıcının aldığını bilemez.
- Okları bir ArchUnit testi denetler. Birini bozan bir sınıf build'i kırmızıya çevirir ve hatada
  adıyla geçer.

**Neden bu seçenek:**
- MVP'nin az özelliği var (ürünler, siparişler, giriş); beş paket küçük kalır ve her katman tek
  bir yerde okunabilir.
- Paketlere göre katmanlar ArchUnit'e denetleyeceği basit bir kural verir: "`..controller..`
  içindeki sınıflar `..repository..` ya da `..domain..`'e bağımlı olmaz".
- Bir testteki kural, birinin onu hatırlamasına bağlı değildir.

**Kanıt:** `docs/architecture.md`, "Boundaries": controller'lar DTO döner, katmanlar tek yönde
gider, ArchUnit repository çağıran bir controller'da build'i düşürür.

**Kabul edilen bedel:**
- Bir özellik beş pakete dağılır; ürünlerde bir değişiklik birkaç klasöre dokunur.
- Bir service her entity'yi bir DTO'ya çevirir; ikisi bugün aynı görünse bile.
- Katmana göre paket, özellikler büyüdükçe kalabalıklaşır.

**Ne zaman yeniden bakılır:** bir paket bir özelliğin kodunu bulmanın yavaşladığı kadar çok
sınıf tuttuğunda; genelde ikinci büyük özellik (siparişler, ZEY-25) girdiğinde. Sonraki adım,
içinde aynı katmanlar olan özelliğe göre paket.

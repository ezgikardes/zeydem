# 009 · Ücretsiz backend'i dışarıdaki bir zamanlayıcı `GET /health` ile uyanık tutar

**Durum:** Kabul edildi

**Bağlam:** Backend Render'ın ücretsiz planında çalışıyor; bu plan 15 dakika kadar istek
gelmezse onu uyutuyor, sonraki ilk istek 30–70 saniye bekliyor. Ürün sayfaları sunucuda
oluştuğu için sessiz bir aradan sonra gelen ilk ziyaretçi boş ekrana bakıyor. Sitenin linki
artık proje dışında paylaşılıyor, yani önemli olan tam da o ilk ziyaretçi. Karar 007, canlıya
geçişin ücretli plan gerektireceğini varsaymıştı.

İlk denemede cron-job.org, backend'in köküne (`/`) on dakikada bir istek attı. Kökte bir
handler yok; veritabanına dokunmadan `404` dönüyor. Bu backend'i uyanık tuttu, ama cron-job.org
2xx olmayan her cevabı hata sayıyor ve çok fazla hatadan sonra işi kapatıyor.

**Seçenekler:**
- **A. Render'ın ücretli planı:** örnek hiç uyumaz.
- **B. Zamanlayıcı `GET /products`'a istek atar:** var olan ve `200` dönen bir uç nokta.
- **C. Zamanlayıcı yeni bir `GET /health`'e istek atar:** `200` döner, veritabanına hiç dokunmaz.
- **D. Zamanlanmış bir GitHub Actions iş akışı** isteği dış servis yerine atar.

**Karar:** C. cron-job.org on dakikada bir `GET /health` gönderir. Uç nokta `200` ve
`{"status":"ok"}` döner, hiçbir şey okumaz, giriş istemez: yapımcı girişi (ZEY-28) Spring
Security'yi getirdiğinde `/health` açık kalır.

**Neden bu seçenek:**
- **Maliyet yok;** dükkânın henüz gerçek müşterisi yok, gerçek ödeme almıyor.
- **Veritabanı uyumaya devam eder.** `/products` Neon'u on dakikada bir uyandırır ve ücretsiz
  compute süresini harcardı; o biterse bütün site çöker, bu da yavaş bir ilk ziyaretten kötü.
  `/health` yalnızca backend'i uyanık tutar.
- **Zamanlayıcı başarı görür.** `200`, kökün `404`'ünde olduğu gibi cron-job.org'un işi
  kapatmasını önler.
- **Yeni bağımlılık yok.** Spring Boot Actuator bir health uç noktası sunuyor, ama yeni bir paket
  ve varsayılan kontrolü veritabanını da raporluyor; küçük bir controller yeterli.
- **Zamanlama:** GitHub'ın zamanlanmış iş akışları GitHub yoğunken geç başlayabilir ya da
  atlanabilir; D, 15 dakika içinde bir istek sözü vermiyor.

**Kanıt:** 23 Aralık'ta canlı backend'in kökü 0,2–0,3 sn'de `404` döndü ve cron-job.org işi
hatalı olarak raporladı. Render projesinde tek servis var.

**Kabul edilen bedel:**
- Render'ın ücretsiz saatleri bütün workspace için aylık sayılıyor; ay boyu uyanık tek servis
  neredeyse hepsini kullanıyor (yaklaşık 744 saat). İkinci bir ücretsiz servis kotayı erken bitirir.
- Render ücretsiz bir örneği yine de ara sıra yeniden başlatabilir: yeniden başlatma sonrası ilk
  istek bekler ve yapımcının bellekteki oturumu (karar 008) biter.
- Ping repoda değil, dışarıdaki bir hesapta. İş durursa kodda bunu gösteren bir şey olmaz;
  cron-job.org bir işi kapatınca e-posta atar.
- Ücretsiz plan hobi projeleri için; onu uyanık tutmak buna yaslanıyor.

**Ne zaman yeniden bakılır:** dükkân gerçek sipariş ya da gerçek ödeme almaya başlarsa, ücretsiz
saatler biterse, Render'ın şartları ücretsiz örneği uyanık tutmayı yasaklarsa ya da ikinci bir
backend servisi gerekirse. O zaman A.

# 011 · Tarayıcı testleri Playwright ile: PR'da ana akış, canlıda kısa kontrol

**Durum:** Kabul edildi

**Bağlam:** Jest bileşenleri sahte bir tarayıcıda (jsdom) çizer. CSS uygulanmaz, sayfalar arası geçiş
ve çerezler gerçekten çalışmaz, frontend ile backend birlikte hiç açılmaz. ZEY-21'de sepet tablosu
kaydığında bunu hiçbir test yakalamadı. Ana akış bugün elle deneniyor.

**Seçenekler:**
- **Araç:** elle denemeye devam etmek; Cypress; Playwright.
- **Ödeme:** iyzico'nun gerçek test sayfası; uygulamaya eklenen sahte bir ödeme sayfası; testlerdeki
  `FakePaymentGateway` ile, ödeme sayfasını da testin kendisinin oynaması.
- **Canlı kontrolü ne başlatır:** `main`'e push'tan sonra sabit bir süre beklemek; GitHub'ın
  `deployment_status` olayı; Vercel'in commit'e yazdığı durum (`status` olayı).

**Karar:** Playwright, yalnızca Chromium. Ödeme `FakePaymentGateway` ile sahtedir ve ödeme sayfasını
test oynar. Canlı kontrolü Vercel'in commit durumu başlatır.

### Jest ile iş bölümü

| | Jest | Playwright |
|---|---|---|
| Neyi kontrol eder | hesaplar, kurallar, tek bir bileşen, hata mesajları | sayfalar arası akış, çerez, CSS, iki uygulama birlikte |
| Ne kadar | çok ve hızlı | az: yalnızca bozulursa satışı ya da girişi durduran yollar |

Bir şey Jest ile test edilebiliyorsa Playwright testi yazılmaz.

### Sahte ödeme nasıl çalışır

Backend `./mvnw spring-boot:test-run` ile, `test` profilinde açılır. Bu komut uygulamayı test
sınıflarıyla birlikte başlatır; iyzico'nun yerini `FakePaymentGateway` alır ve müşteriyi
`https://pay.test/<sipariş id>` adresine yollar. Böyle bir site yoktur: Playwright isteği tarayıcıda
yakalar ve yerine iyzico gibi `/odeme/sonuc` adresine form gönderen küçük bir sayfa koyar.

**Neden bu seçenek:**
- **Playwright:** iki uygulamayı kendisi başlatıp kapatır, telefon boyutunu ve ekran görüntülü raporu
  hazır verir. Ödemede başka bir siteye gidip dönmek ek ayar istemez.
- **Sahte ödeme:** iyzico'nun sayfası bizim değildir; yavaşlarsa ya da değişirse kodumuz doğruyken PR
  kırmızı olurdu. Anahtarları CI'a koymak da gerekmez.
- **Uygulamaya sahte sayfa eklenmez:** `src/main` içinde dursaydı yanlış bir ayar onu canlıda
  açabilirdi. `src/test` canlıya giden pakete girmez.
- **Commit durumu:** Vercel yayını bitirince yazar, yani yeni sürüm açıldıktan sonra çalışırız. Sabit
  süre beklemek bunu garanti etmez; `deployment_status` ise bu repoda gelmiyor.

**Kanıt:** `test-run`, backend kodu değişmeden açıldı; `POST /orders` cevabında
`https://pay.test/…` geldi. GitHub'da bu repo için deployment kaydı yok, `main`'in son commit'inde
`Vercel` durumu var.

**Kabul edilen bedel:**
- Gerçek iyzico bağlantısı test edilmez; elle denenmeye devam eder.
- CI'a üçüncü bir iş eklenir: Java, Node, PostgreSQL ve Chromium birlikte kurulur.
- Yalnızca Chromium: Safari'ye özgü bir hata görünmez.
- Render ayrı yayına alır. Canlı kontrol başladığında backend hâlâ eski sürüm olabilir; backend
  değiştiyse kontrol Render bitince elle yeniden başlatılır.
- Karar 006'daki iki zorunlu iş üçe çıkar.

**Ne zaman yeniden bakılır:** testler kod değişmeden kırmızı olmaya başlarsa, üçüncü iş PR'ları
belirgin biçimde yavaşlatırsa ya da gerçek ödeme açılırsa.

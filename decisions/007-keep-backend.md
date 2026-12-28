# 007 · Backend kalıyor; üretici ürünleri üretici ekranından düzenler

**Durum:** Kabul edildi

**Bağlam:** Site, Vercel'de bir Next.js frontend'i ve Render'da PostgreSQL'li bir Spring Boot
backend'inden oluşuyor. Ürünleri backend veriyor, siparişleri o alıyor ve her iyzico ödemesini o
doğruluyor. Bugün bir ürünü ya da fiyatı yalnızca bir geliştirici, veritabanında değiştirebiliyor.
Bir proje değerlendirmesinde daha hafif bir yapı önerildi: ürün verisi Google Sheets'te, formları
almak için Formspree. Arkasındaki kaygılar gerçek:
- çiftlik kendi ürünlerini ve fiyatlarını değiştiremiyor;
- backend'i barındırmak para tutuyor ve ücretsiz planda uyuyor (aradan sonra ilk istek 70
  saniyeden uzun bekledi);
- tek bir küçük dükkân için üç sistem çok.

**Seçenekler:**
- **A. Backend'i kaldırmak:** ürünler bir Google Sheet'te, siparişler ve mesajlar Formspree'den.
- **B. Backend kalır, ürünlerin kaynağı bir Google Sheet olur:** çiftlik tabloyu düzenler, backend
  onu belli aralıklarla okuyup ürünleri kendi veritabanına yazar.
- **C. Backend kalır, ürün düzenleme üretici ekranına gelir:** üretici girişinin (ZEY-28)
  arkasında üretici bir ürünün fiyatını ve bilgisini değiştirir.
- Ayrıca iletişim formu için: **Formspree** ya da **form yok**, yalnızca iletişim bilgileri.

**Karar:** C. Backend kalıyor; ürün ve fiyat düzenleme bir üretici hikâyesi oluyor (ZEY-49).
Formspree yok: iletişim bölümü (ZEY-36) telefon, WhatsApp ve e-postayı gösterir. İleride form
istenirse, sipariş özetiyle gelen e-posta servisi üzerinden gönderir (ZEY-40).

**Neden bu seçenek:**
- **Ödeme bir sunucu ister.** Bir ödeme, backend onu gizli anahtarla iyzico'ya doğrulattıktan sonra
  sayılır (PENDING → PAID, ZEY-41). Bir form servisi ödemeyi doğrulayamaz, sipariş numarası
  veremez, siparişi ödemesine bağlayamaz.
- **Fiyatlar sunucudan gelir.** Sipariş toplamı backend'in bildiği fiyatlarla hesaplanır;
  tarayıcının gönderdiği fiyat yok sayılır (ZEY-25). Bu kural, müşterinin değiştiremeyeceği bir
  yer ister.
- **Kişisel veri tek yerde kalır.** Adresler ve telefonlar bizim veritabanımızda durur; tek bir
  yanlış paylaşımın açığa çıkaracağı ortak bir tabloda ya da başka bir şirketin form kutusunda değil.
- **Yeni servis ya da hesap yok.** C kod ekler, bağımlılık eklemez; B bir Google API anahtarı ve
  sessizce bozulabilecek bir eşitleme işi eklerdi.
- **Projenin mühendisliğinin çoğu backend'de:** katmanlar ve kontrolleri (ADR 004), kontrat,
  ödeme entegrasyonu.

**Kanıt:** sipariş akışı zaten tarayıcının fiyatlarını yok sayıyor ve ödemeleri sunucuda
doğruluyor (ZEY-25, ZEY-41). Çiftliğin birkaç ürünü var; ürün başına bir form yeterli, toplu
düzenleme henüz gerekmiyor.

**Kabul edilen bedel:**
- Daha çok kod: bir kontrat, bir backend endpoint'i ve bir ekran, hepsi girişin arkasında. F4
  bitene kadar fiyatları yine bir geliştirici değiştirir.
- Backend'i barındırmak yine para tutuyor; canlıya çıkmak ücretli planı gerektiriyor (ZEY-38).
- Bir tablo, çiftlik için bizim kuracağımız bir ekrandan daha tanıdık.

**Yeniden düşün:** çiftlik çok sayıda ürünü bir kerede düzenlemek isterse (o zaman B'nin içe
aktarması C'nin yanına oturur), barındırma maliyeti sorun olursa ya da e-posta servisi gelmeden
bir iletişim formu gerekirse.

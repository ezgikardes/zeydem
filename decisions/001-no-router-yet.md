# 001 · Şimdilik router yok

**Durum:** #3 ile geçersiz oldu: site, yönlendirmeyi kendisi getiren Next.js'e taşındı.

**Karar:** Ürün listesi, mevcut tek sayfanın bir bölümü olarak gösterilir. Proje bu bilette bir
router almaz.

**Bağlam:** Bilet "ürün sayfası" diyor; bu genelde kendi URL'si olan bir sayfa demektir. Proje hiç
yönlendirmesi olmayan, tek sayfalık bir Vite uygulaması; gerçek bir sayfa için react-router eklemek
gerekirdi. Next.js'e geçiş zaten planlı ve Next yönlendirmeyi kendisi getiriyor. Yani şimdi kurulan
bir router birkaç hafta sonra, üstüne kurulan URL yapısıyla birlikte silinirdi.

**Ne zaman yeniden açılır:** Next.js geçişi başladığında ya da ikinci bir ekranın kendi URL'sine
ihtiyacı olduğu anda: bir ürün detay sayfası, bir sepet ya da müşterinin bağlantısını paylaşabileceği
veya yenileyebileceği herhangi bir şey.

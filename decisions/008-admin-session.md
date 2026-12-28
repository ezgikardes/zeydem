# 008 · Üreticinin girişi, backend'in belleğinde tutulan bir sunucu oturumudur

**Durum:** Kabul edildi

**Bağlam:** F4 siparişleri bir girişin arkasına koyuyor (ZEY-28). Tek bir üretici hesabı var.
Tarayıcı backend'le hiç konuşmuyor: giriş formunu Next.js sunucusu alıyor (Server Action),
backend'i çağırıyor ve aldığını site alanında HttpOnly bir çerezde tutuyor. Sonraki her istekte
bu çerezi okuyup backend'e iletiyor. Backend, şifre yeniden gönderilmeden, böyle bir isteğin
giriş yapmış birinden gelip gelmediğine karar vermeli. Backend Render'ın ücretsiz
planında çalışıyor; her 10 dakikada `GET /health`'i çağıran bir zamanlayıcı onu uyanık tutuyor
(karar 009), ama her deploy'da, yani `main`'e her merge'de yine yeniden başlıyor.

**Seçenekler:**
- **A. Bellekte sunucu oturumu:** girişte backend rastgele bir oturum numarası üretir ve "bu
  numara üreticinin" bilgisini kendi belleğinde tutar (Spring Security, `HttpSession`). Çerezde
  yalnızca numara olur.
- **A′. Veritabanında sunucu oturumu:** A gibi, ama oturum PostgreSQL'de saklanır (Spring
  Session JDBC).
- **B. İmzalı token (JWT):** backend "kullanıcı: üretici, şu zamana kadar geçerli" bilgisini
  gizli bir anahtarla imzalar ve çereze koyar; hiçbir şey tutmaz, her istekte imzayı kontrol eder.

**Kriterler:** giriş yeniden başlatmadan ya da uykudan sonra kalıyor mu; çıkış (ZEY-31) oturumu
gerçekten bitiriyor mu; süre nasıl doluyor; kaç yeni bağımlılık ve gizli bilgi geliyor; CSRF
nasıl önleniyor.

| | A | A′ | B |
|---|---|---|---|
| Yeniden başlatma ya da uyku | giriş düşer | kalır | kalır |
| Çıkış | sunucu oturumu siler | aynı | çerez silinir; kopyalanmış token süresi dolana kadar çalışır |
| Süre dolması | oturum zaman aşımı | aynı | token'ın içindeki `exp` |
| Yeni bağımlılık | `spring-boot-starter-security` | + `spring-session-jdbc` | + bir JWT kütüphanesi, + bir imza anahtarı |

CSRF üçünde de aynı: backend'in çerezi hiçbir tarayıcıya ulaşmıyor, bu yüzden başka bir sitedeki
sahte bir form onu backend'e gönderemez. Sitede Next.js Server Action isteğin nereden geldiğini
kontrol ediyor ve çerez SameSite=Lax.

**Karar:** A. Backend'in belleğinde bir sunucu oturumu. 8 saat istek gelmezse biter
(`server.servlet.session.timeout=8h`): üretici siparişlere günde birkaç kez bakar, Spring'in
varsayılanı olan 30 dakika neredeyse her bakışta şifre isterdi. Cihaz ailenin kendi cihazı, ortak
bir cihaz değil; bu yüzden bir iş günü yeterince kısa.

**Neden bu seçenek:**
- **En az parça:** tek bağımlılık, gizli anahtar yok, tablo yok.
- **Çıkış gerçek:** sunucu oturumu unutur, numara o andan sonra işe yaramaz.
- **Oturumun düşmesi ucuz.** Tek üretici, bir deploy'dan sonra yeniden giriş yapar.
- **Geri dönüş ucuz.** A′'ye geçmek yalnızca backend'in ayarını değiştirir; kontrat ve frontend
  aynı kalır.

**Kanıt:** frontend backend'i zaten yalnızca Next.js sunucusundan, tarayıcıya hiç ulaşmayan
`BACKEND_URL` üzerinden çağırıyor (`frontend/CLAUDE.md`). Ödeme de aynı şekilde çalışıyor: gizli
anahtar sunucuda kalıyor (ZEY-41).

**Kabul edilen bedel:**
- Her deploy üreticinin girişini düşürür; karar 009'daki zamanlayıcı durursa backend'in uykuya
  dalması da düşürür.
- Oturumlar tek bir süreçte yaşıyor, bu yüzden backend değişiklik yapılmadan aynı anda iki
  makinede çalışamaz.

**Ne zaman yeniden açılır:** backend birden fazla makinede çalışırsa (daha çok trafik ya da biri
çökünce ayakta kalmak için ikinci makine); ya da deploy sonrası yeniden giriş can sıkmaya
başlarsa. O zaman A′. Üretici ortak bir cihaz kullanmaya başlarsa süre kısalır.

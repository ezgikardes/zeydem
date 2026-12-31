# Üretici ekranı

Üretici biletleri (F4, ZEY-28'den itibaren) bu spec'i paylaşır; her biri bir bölüm ekler.
Üretici `/yonetim/giris`'te giriş yapar ve siparişleri `/yonetim` altında görür. Bu sayfaların
kendi header'ı vardır, mağazanınki yoktur. Tarayıcı backend'i hiç çağırmaz: oturumu Next.js
sunucusu tutar ve iletir (`decisions/008-admin-session.md`).

# ZEY-28: Üretici kullanıcı adı ve şifreyle giriş yapar

Issue: #53 · Jira: ZEY-28 · Çizimler: `docs/features/design/sketches/07-producer-login.png`,
`08-order-list.png` (yalnızca header) · Kontrat: `contracts/openapi.yaml`'da `POST /admin/login`,
`GET /admin/me` · Karar: `decisions/008-admin-session.md`

Üretici kullanıcı adını ve şifresini yazar ve `/yonetim/siparisler`'e gelir; bu sayfa şimdilik
yalnızca "Siparişler" başlığını ve üreticinin kullanıcı adını gösterir. Backend şifreyi ortam
değişkenlerinden okuduğu tek bir hesapla karşılaştırır ve oturumu, 8 saat istek gelmezse bitmek
üzere bellekte tutar.

## Arayüz

### Backend

**Hesap.** `application.yaml` onu ortamdan okur, hiçbir zaman git'ten değil:

```yaml
admin:
  username: ${ADMIN_USERNAME}
  password-hash: ${ADMIN_PASSWORD_HASH}
```

Varsayılan değer yok: biri eksikse backend başlamaz; böylece unutulan bir değişken ilk girişte
değil, deploy sırasında ortaya çıkar. Yerelde ikisi de `backend/.env`'de, canlıda Render ortam
değişkenleri. Test profilinin `application-test.yaml`'da kendi test hesabı var; o hash yalnızca
testlerin kullandığı bir şifreye ait, gerçek hesaba asla.

**Hash'i üretmek** (backend README'sine girer). `htpasswd` macOS'la gelir; `-n` dosyaya yazmak
yerine ekrana basar, `-B` BCrypt, `-C 12` onun maliyeti; şifreyi kendisi sorar, böylece şifre
kabuk geçmişine girmez. Maliyet 12, Spring'in varsayılanı olan 10'un dört katı: bir giriş
yaklaşık çeyrek saniye, ücretsiz planın küçük işlemcisinde bir saniyeye yakın sürer; günde birkaç
girişte hissedilmez, çalınmış bir hash'e karşı her tahmin ise dört kat pahalıya gelir. Maliyet
hash'in içinde yazılı; ileride değiştirmek yalnızca yeni bir hash demek, kod değişmez:

```bash
htpasswd -nBC 12 "" | tr -d ':\n'
```

**Yeni bağımlılık:** `spring-boot-starter-security`. Testlere başka bir şey gerekmez: Next.js
sunucusunun yaptığı gibi `POST /admin/login` ile giriş yapıp aldıkları oturumu gönderirler.

**`config/SecurityConfig`** (yeni bir `config` paketi; `LayerRulesTest`'e başka hiçbir katmanın
kullanamayacağı bir `Config` katmanı eklenir):

- `POST /admin/login` açık; diğer her `/admin/**` yolu oturum ister; diğer her yol (`/products`,
  `/orders`, `/payments`, `/health`) eskisi gibi açık kalır.
- **Hesap:** `admin.username` ve `admin.password-hash`'ten tek kullanıcı, `BCryptPasswordEncoder`
  ile kontrol edilir.
- **CSRF koruması backend'de kapalı:** backend'in oturum çerezi hiçbir tarayıcıya ulaşmaz, bu
  yüzden başka bir sitedeki form onu gönderemez (karar 008). Spring'in giriş formu ve HTTP Basic
  de kapalı.
- **Oturum yok → 401 ProblemDetail**, kontrattaki `Unauthorized`; hiçbir controller çalışmadan
  güvenlik filtresi yazar. Spring'in varsayılanı boş bir 401 ya da bir giriş sayfasına
  yönlendirme olurdu.
- **Oturum zaman aşımı:** `application.yaml`'da `server.servlet.session.timeout: 8h`.
- **Her girişte yeni oturum numarası:** Spring Security'nin varsayılanı (session fixation
  koruması), olduğu gibi kalır.

**`controller/AdminController`:**

- `POST /admin/login`, gövde `dto/LoginRequest` (`username`, `password`, ikisi de `@NotBlank`).
  İkisini Spring'in `AuthenticationManager`'ına verir. Doğruysa giriş yapan kullanıcıyı oturuma
  kaydeder ve `JSESSIONID` çereziyle 204 döner. Yanlışsa `BadCredentialsException`.
- `GET /admin/me`, oturumdaki kullanıcının adıyla `dto/AdminResponse` (`username`) döner.

**`ProblemDetailHandler`:** `BadCredentialsException` `detail`'siz bir 401 olur ve **loglanmaz**:
yanlış şifre beklenen bir cevaptır ve onunla ilgili bir log satırı yazılanı taşıyabilir. Boş bir
alan, alanı adlandıran olağan 400'dür.

### Frontend

**Route.** `app/yonetim/`: route group değil, düz bir klasör, çünkü `yonetim`'in adreste olması
isteniyor. `layout.tsx`'i tasarım sistemini ve fontları mağazanınki gibi kurar, `SiteHeader`
olmadan. Mağaza sayfaları `app/(magaza)/`'da kalır ve değişmez.

```
app/yonetim/layout.tsx              tasarım sistemi ve fontlar, mağaza header'ı yok
app/yonetim/giris/page.tsx          giriş sayfası
app/yonetim/giris/actions.ts        login: Server Action
app/yonetim/siparisler/page.tsx     siparişler sayfası (şimdilik başlık ve kullanıcı adı)
src/components/AdminHeader.tsx      "Zeydem · Yönetim", verilirse kullanıcı adı
src/components/LoginForm.tsx        form, "use client"
```

**`AdminHeader`.** Prop: `username?: string`. Solda "Zeydem · Yönetim"; verilmişse sağda
kullanıcı adı. Çizim sağa "Siparişler" ve "Çıkış yap" koyuyor; onlar ZEY-32 ve ZEY-31'de gelir.
Header'ı her sayfa kendisi çizer, çünkü kullanıcı adını yalnızca siparişler sayfası biliyor.

**`LoginForm`** (`"use client"`), çizimdeki gibi:

| Etiket | Girdi | `name` | `autocomplete` |
|---|---|---|---|
| Kullanıcı adı | metin, `required` | `username` | `username` |
| Şifre | `type="password"`, `required` | `password` | `current-password` |

- "Üretici girişi" başlığı (`h1`), iki alan, "Giriş yap" düğmesi.
- `autocomplete` tarayıcının şifre yöneticisinin hesabı doldurmasını ve kaydetmesini sağlar.
- `required` tarayıcının boş alanı daha gönderilmeden durdurmasını sağlar; böylece kontrattaki
  400 yalnızca bir koruma.
- Formun `action`'ı `useActionState` üzerinden Server Action; çalışırken düğme pasif.

**`login(previous, formData)`**, `app/yonetim/giris/actions.ts`'teki Server Action:

1. `{ username, password }`'u JSON olarak `BACKEND_TIMEOUT_MS` ile
   `POST ${BACKEND_URL}/admin/login`'e gönderir.
2. **204:** cevabın `Set-Cookie`'sinden oturum numarasını alır (`JSESSIONID=<numara>`) ve onunla
   kendi çerezini kurar:

   | Ad | Değer | HttpOnly | Secure | SameSite | Path | Süre |
   |---|---|---|---|---|---|---|
   | `zeydem_admin` | oturum numarası | evet | evet | Lax | `/yonetim` | yok |

   Sonra `/yonetim/siparisler`'e yönlendirir.
   - **Neden `/yonetim`:** mağaza sayfaları çerezi hiç göndermez.
   - **Neden süre yok:** tarayıcı çerezi kapanana kadar tutar; oturumu 8 saat istek gelmezse
     backend kendisi bitirir.
   - **Secure yerelde neden çalışıyor:** tarayıcılar `http://localhost`'ta Secure çereze izin
     verir.
3. **Başka her cevap, cevap yok ya da `JSESSIONID` yok:** çerez yok, yönlendirme yok; hatanın
   türünü döner (aşağıda, ZEY-29). Gönderdiği gövdeyi asla loglamaz.

**`/yonetim/siparisler`** (sunucu sayfası):

- `zeydem_admin`'i okur ve `GET ${BACKEND_URL}/admin/me`'yi `Cookie: JSESSIONID=<numara>` ile,
  önbelleksiz (`cache: "no-store"`) çağırır, çünkü cevap soranın kim olduğuna bağlı.
- **200:** kullanıcı adıyla `AdminHeader` ve "Siparişler" başlığı (`h1`).
- **Çerez yok ya da 401:** `/yonetim/giris`'e yönlendirir (aşağıda, ZEY-30).
- **Cevap yok:** sayfa hata fırlatır, Next.js kendi hata sayfasını gösterir.

## Giriş akışı

```mermaid
flowchart TD
    A["A · <b>Tarayıcı</b> · LoginForm<br/>üretici kullanıcı adını ve şifreyi yazar,<br/>'Giriş yap'a basar"]
    B["B · <b>Next.js sunucusu</b> · login<br/>POST /admin/login {username, password}"]
    C{"C · <b>Backend</b><br/>ADMIN_PASSWORD_HASH ile<br/>BCrypt kontrolü"}
    D["D · <b>Backend</b><br/>belleğe 'x7f3… üreticinin' notunu yazar<br/>204 döner, Set-Cookie: JSESSIONID=x7f3…"]
    E["E · <b>Next.js sunucusu</b> · login<br/>zeydem_admin=x7f3… çerezini kurar<br/>(HttpOnly, Secure, Lax, Path /yonetim)<br/>/yonetim/siparisler'e yönlendirir"]
    F["F · <b>Tarayıcı</b><br/>/yonetim/siparisler'i açar<br/>ve zeydem_admin'i gönderir"]
    G["G · <b>Next.js sunucusu</b> · siparişler sayfası<br/>Cookie: JSESSIONID=x7f3… ile GET /admin/me"]
    H["H · <b>Backend</b><br/>x7f3…'ü bellekte bulur<br/>200 {username} döner"]
    I["I · <b>Tarayıcı</b><br/>'Zeydem · Yönetim', kullanıcı adı, 'Siparişler'"]
    X["X · <b>Backend</b> 401 döner<br/><b>Next.js sunucusu</b> · login hatanın türünü döner"]
    Y["Y · <b>Tarayıcı</b><br/>form kalır, mesaj görünür (ZEY-29)"]

    A --> B --> C
    C -- doğru --> D --> E --> F --> G --> H --> I
    C -- yanlış --> X --> Y
```

## Ön koşullar ve son koşullar

**Önce:** backend'in çalıştığı yerde `ADMIN_USERNAME` ve `ADMIN_PASSWORD_HASH` tanımlı.

**Doğru girişten sonra:** tarayıcıda `zeydem_admin` var; backend onun için bir oturum tutuyor;
`/yonetim/siparisler` oturum bitene kadar (8 saat istek gelmezse ya da backend yeniden başlarsa)
her yenilemede açılır.

**Yanlış girişten sonra:** tarayıcıda çerez yok, backend'de oturum yok.

## Değişmezler

- Şifre ve hash hiçbir cevapta, log satırında ya da git'teki bir dosyada görünmez. Git'teki tek
  hash test hesabınınki ve gerçek hesabınki değil.
- Tarayıcıdaki hiçbir JavaScript oturum numarasını okuyamaz (HttpOnly).
- Tarayıcı backend'i hiç çağırmaz: `BACKEND_URL` ve `JSESSIONID` Next.js sunucusunda kalır.
- Mağaza sayfaları, `/orders` ve `/payments` eskisi gibi oturumsuz çalışır.

## Hata durumları

- **Yanlış kullanıcı adı ya da şifre:** 401, ikisi için aynı cevap; form kalır.
- **Boş bir alan:** tarayıcı durdurur (`required`); yine de gönderilirse, alanı adlandıran 400.
- **Backend cevap vermiyor** (kapalı, ya da karar 009'daki zamanlayıcı durduysa uykuda): `BACKEND_TIMEOUT_MS`'ten sonra
  form kalır, mesaj görünür (ZEY-29).
- **Oturum bitmiş** (8 saat istek gelmemesi ya da backend yeniden başlaması): `/admin/me` 401 döner ve siparişler
  sayfası giriş sayfasına yönlendirir (ZEY-30).
- **Bir ortam değişkeni eksik:** backend başlamaz; Render hatayı deploy logunda gösterir.

## Kontroller

Bir satır bir test. Numara testin adına girer; böylece spec ile test dosyası yan yana okunur.

**Backend, `AdminControllerTest`** (boş bir portta gerçek bir sunucu, Java'nın `HttpClient`'ı ile
çağrılır; test hesabı; oturum `POST /admin/login` ile giriş yapılarak alınır). MockMvc değil:
oturum çerezini sunucu (Tomcat) üretir, MockMvc'de sunucu yok; bu yüzden `Set-Cookie`'yi yalnızca
gerçek bir HTTP cevabı Next.js sunucusunun alacağı gibi gösterir.

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| B1 | kullanıcı adı ve şifre doğru | `POST /admin/login` | 204; HttpOnly bir `JSESSIONID` çerezi |
| B2 | B1'deki oturum var | `GET /admin/me` | 200; tam olarak `{ "username": … }` |
| B3 | şifre yanlış | `POST /admin/login` | `title` ve `status`'lu, `detail`'siz 401 ProblemDetail; `JSESSIONID` yok |
| B4 | kullanıcı adı bilinmiyor | `POST /admin/login` | B3 ile aynı cevap |
| B5 | şifre boş | `POST /admin/login` | 400; `errors: [{ field: "password" }]` |
| B6 | şifre yanlış | `POST /admin/login` | log çıktısında şifre geçmez (`OutputCaptureExtension`) |
| B7 | oturum yok | `GET /admin/me` | 401 ProblemDetail |
| B8 | oturum yok | `GET /products` | eskisi gibi 200 |
| B9 | oturum yok | `GET /health` | 200; karar 009'daki zamanlayıcı çalışmaya devam eder |

Ayrıca: mevcut sipariş ve ödeme testleri CSRF token'ı olmadan geçer; başka bir katman `config`'i
kullanırsa `LayerRulesTest` kırmızı olur.

**Frontend, `app/yonetim/giris/actions.test.ts`** (`fetch` ve `next/headers` taklit; `login`
"uretici" ve "sifre" ile çalışır):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F1 | backend `Set-Cookie: JSESSIONID=abc; Path=/; HttpOnly` ile 204 döner | `login` | `{ username, password }`'u JSON olarak `BACKEND_URL/admin/login`'e göndermiş |
| F2 | F1 gibi | `login` | `zeydem_admin=abc` çerezi: httpOnly, secure, sameSite lax, path `/yonetim` |
| F3 | F1 gibi | `login` | `/yonetim/siparisler`'e yönlendirir |
| F4 | backend 401 döner | `login` | çerez yok, yönlendirme yok, log yok; `{ error: "credentials", username: "uretici" }` döner (ZEY-29) |
| F5 | istek başarısız (cevap yok) | `login` | çerez yok, yönlendirme yok; `{ error: "unavailable", username: "uretici" }` döner; logda şifre yok (ZEY-29) |

**Frontend, sayfalar:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F6 | – | `/yonetim/giris` çizilir | "Zeydem · Yönetim", "Üretici girişi" başlığı, Kullanıcı adı ve Şifre alanları (etiketle; Şifre password tipinde), "Giriş yap" düğmesi |
| F7 | – | `/yonetim/giris` çizilir | mağaza header'ı yok ("Sepet" bağlantısı yok) |
| F8 | `zeydem_admin=abc` çerezi var; `/admin/me` `{ "username": "uretici" }` döner | `/yonetim/siparisler` çizilir | `/admin/me`'yi `Cookie: JSESSIONID=abc` ile çağırmış |
| F9 | F8 gibi | `/yonetim/siparisler` çizilir | header'da "uretici", "Siparişler" başlığı |

**Elle, canlıda** (ZEY-28'in kabul kriterleri):

| # | Yap | Gör |
|---|---|---|
| L1 | giriş yap, sonra yenile | hâlâ "Siparişler"de |
| L2 | geliştirici araçlarında `document.cookie` yaz | `zeydem_admin` yok |

## Hâlâ çalışmalı

- Güvenlik açıkken her backend testi (ürünler, siparişler, ödemeler, katmanlar).
- Hiç oturum göndermeyen mağaza sayfaları ve ödeme.
- `frontend/`'de `npm test`, `npm run lint` ve `npm run build`; build `/yonetim/giris` ve
  `/yonetim/siparisler`'i listeler.

## Kapsam dışı

Yanlış girişte mesaj (ZEY-29); oturumsuzken giriş sayfasına yönlendirme (ZEY-30); çıkış (ZEY-31);
sipariş listesi (ZEY-32); şifre değiştirme, deneme sınırı, ikinci hesap; oturumu backend yeniden
başladıktan sonra da korumak (karar 008'deki A′).

# ZEY-29: Üretici yanlış bilgi girerse hata mesajı görür

Issue: #66 · Jira: ZEY-29 · Çizim: `docs/features/design/sketches/07-producer-login.png` ·
Kontrat: değişmez (`POST /admin/login`, 400 ve 401)

Giriş olmayınca form nedenini söyler: bilgi yanlış ya da şu an giriş yapılamıyor. Backend değişmez.

## Arayüz

**`login`** hatada şunu döner; başarıda ZEY-28'deki gibi yönlendirir:

```ts
type LoginState = { error?: "credentials" | "unavailable"; username?: string };
```

| Backend'in cevabı | `error` | Log | Formdaki mesaj |
|---|---|---|---|
| 401 | `credentials` | yok | "Kullanıcı adı ya da şifre yanlış." |
| 400 | `credentials` | yok | aynı |
| başka bir durum kodu, ya da `JSESSIONID`'siz 204 | `unavailable` | durum kodu | "Şu an giriş yapılamıyor, biraz sonra tekrar deneyin." |
| cevap yok | `unavailable` | hata | aynı |

- **Neden 400 de `credentials`:** yalnızca boşluktan oluşan bir değer tarayıcının `required`
  kontrolünü geçer, backend'in `@NotBlank` kontrolünü geçmez. Üretici için bu da yanlış bilgidir.
- `username` yazılan kullanıcı adıdır. Şifre cevapta hiç yoktur.

**`LoginForm`:**

- Mesaj çizimdeki gibi "Giriş yap" düğmesinin üstünde, `--error` renginde ve `role="alert"` ile
  durur; ekran okuyucu görünür görünmez okur.
- İstek sürerken mesaj kalkar. Böylece aynı hata ikinci kez gelince ekran okuyucu onu yeniden okur.
- React, Server Action bitince formu sıfırlar: şifre boşalır. Kullanıcı adı alanı başlangıç
  değerini `username`'den aldığı için yazılan ad kalır.

## Değişmezler

- Mesaj kullanıcı adının mı şifrenin mi yanlış olduğunu söylemez.
- Şifre `login`'in cevabında ve loglarda görünmez.

## Kontroller

F4 ve F5 (ZEY-28) yeni cevaba göre güncellendi.

**Frontend, `app/yonetim/giris/actions.test.ts`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F14 | backend 400 döner | `login` | F4 gibi |
| F15 | backend 500 döner | `login` | F5'teki cevap; logda 500 var, şifre yok |
| F16 | backend `JSESSIONID`'siz 204 döner | `login` | F5'teki cevap; çerez yok, yönlendirme yok; logda 204 var |

**Frontend, `src/components/LoginForm.test.tsx`** (`login` taklit; form doldurulup gönderilir):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F17 | – | form çizilir | mesaj (`alert`) yok |
| F18 | `login` `credentials` döner | form gönderilir | `alert`: "Kullanıcı adı ya da şifre yanlış." |
| F19 | `login` `unavailable` döner | form gönderilir | `alert`: "Şu an giriş yapılamıyor, biraz sonra tekrar deneyin." |
| F20 | F18 gibi | form gönderilir | kullanıcı adı alanda kalır, şifre boş |
| F21 | mesaj görünüyor | form yeniden gönderilir, `login` henüz bitmemiş | mesaj yok |

F17 koddan önce de yeşildir: bugünkü davranışı korur.

**Elle:**

| # | Yap | Gör |
|---|---|---|
| L6 | canlıda yanlış şifreyle giriş yap | "Kullanıcı adı ya da şifre yanlış."; kullanıcı adı duruyor, şifre boş |
| L7 | L6'dan sonra doğru şifreyi yaz | "Siparişler" |
| L8 | yerelde backend'i kapat, giriş yap | "Şu an giriş yapılamıyor, biraz sonra tekrar deneyin." |

## Hâlâ çalışmalı

- F1–F3 ve F6; tarayıcı testi E3 (üretici giriş yapar).

## Kapsam dışı

Deneme sınırı; şifre sıfırlama; "oturumunuz bitti" mesajı; çıkış (ZEY-31).

# ZEY-30: Giriş yapmamış biri siparişler sayfasını açamaz

Issue: #63 · Jira: ZEY-30 · Kontrat: değişmez (`GET /admin/me`, 401 `Unauthorized`)

Oturumu olmayan biri `/yonetim/siparisler`'i açınca kendini `/yonetim/giris`'te bulur. Backend
değişmez: `/admin/**` ZEY-28'den beri oturum ister (B7).

## Arayüz

**`/yonetim/siparisler`** (sunucu sayfası) sırayla bakar:

| Durum | Sayfa ne yapar |
|---|---|
| `zeydem_admin` çerezi yok | backend'e sormadan `/yonetim/giris`'e yönlendirir |
| `/admin/me` 401 döner | `/yonetim/giris`'e yönlendirir |
| `/admin/me` 200 döner | ZEY-28'deki gibi çizilir |
| başka bir durum kodu ya da cevap yok | hata fırlatır, Next.js kendi hata sayfasını gösterir |

- **Neden başka hatada giriş sayfası değil:** sorun oturumda değil; yeniden giriş yapmak onu çözmez.
- **Neden middleware değil:** korunan tek sayfa var ve `/admin/me`'yi zaten çağırıyor. Yalnızca
  çereze bakan bir middleware bitmiş oturumu kaçırırdı.
- **Eski çerez silinmez:** bir sunucu sayfası çizilirken çerez değiştiremez. Backend o numarayı
  tanımadığı için zararsızdır; sonraki giriş üzerine yazar.

## Değişmezler

- Oturumu olmayan birine giden cevapta siparişler sayfasının içeriği yoktur.
- `/yonetim/giris` oturum istemez, bu yüzden yönlendirme döngüye girmez.

## Kontroller

**Frontend, `app/yonetim/siparisler/page.test.tsx`** (`fetch`, `next/headers` ve `next/navigation`
taklit; taklit `redirect`, gerçeği gibi hata fırlatarak sayfayı durdurur):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F10 | `zeydem_admin` çerezi yok | `/yonetim/siparisler` çizilir | `/yonetim/giris`'e yönlendirir; backend çağrılmamış |
| F11 | çerez var; `/admin/me` 401 döner | `/yonetim/siparisler` çizilir | `/yonetim/giris`'e yönlendirir |
| F12 | çerez var; `/admin/me` 500 döner | `/yonetim/siparisler` çizilir | hata fırlatır; yönlendirme yok |
| F13 | çerez var; istek başarısız (cevap yok) | `/yonetim/siparisler` çizilir | hata fırlatır; yönlendirme yok |

F13 koddan önce de yeşildir: bugünkü davranışı korur.

**Elle, canlıda:**

| # | Yap | Gör |
|---|---|---|
| L3 | gizli pencerede `/yonetim/siparisler`'i aç | giriş sayfası |
| L4 | giriş yap, geliştirici araçlarında `zeydem_admin`'in değerini boz, yenile | giriş sayfası |
| L5 | L4'ten sonra yeniden giriş yap | "Siparişler" ve kullanıcı adı |

## Hâlâ çalışmalı

- F8 ve F9; tarayıcı testi E3 (üretici giriş yapar).

## Kapsam dışı

"Oturumunuz bitti" mesajı; giriş yapmış birini giriş sayfasından siparişlere yönlendirmek; yanlış
girişte mesaj (ZEY-29); çıkış (ZEY-31); sipariş listesi (ZEY-32).

# ZEY-31: Üretici çıkış yapar

Issue: #68 · Jira: ZEY-31 · Çizim: `docs/features/design/sketches/08-order-list.png` (yalnızca
header'daki düğme) · Kontrat: `contracts/openapi.yaml`'da `POST /admin/logout` · Karar:
`decisions/008-admin-session.md`

Üretici header'daki "Çıkış yap"a basar ve giriş sayfasına gelir. Oturum hem tarayıcıda hem
backend'de biter.

## Arayüz

### Backend

**`AdminController`, `POST /admin/logout`:** istekteki oturumu geçersiz kılar
(`HttpSession.invalidate()`) ve 204 döner. Gövde almaz.

- **Oturum yoksa 401:** `SecurityConfig` değişmez; `/admin/login` dışındaki her `/admin/**` yolu
  zaten oturum ister.
- **Neden Spring'in hazır logout filtresi değil:** giriş controller'da; çıkış da yanında durunca
  ikisi birlikte okunur.

### Frontend

```
app/yonetim/actions.ts              logout: Server Action
src/components/AdminHeader.tsx      kullanıcı adı verilirse "Çıkış yap" düğmesi de görünür
```

**`logout()`** sırayla:

1. `zeydem_admin` çerezini okur. Varsa `BACKEND_TIMEOUT_MS` ile, `Cookie: JSESSIONID=<numara>`
   göndererek `POST ${BACKEND_URL}/admin/logout`'u çağırır. Çerez yoksa backend'e sormaz.
2. Backend ne derse desin çerezi `/yonetim` yoluyla siler. Yol yazılmazsa tarayıcı onu başka bir
   çerez sayar ve `zeydem_admin` kalır.
3. `/yonetim/giris`'e yönlendirir.

| Backend'in cevabı | Log |
|---|---|
| 204 | yok |
| 401 (oturum zaten bitmiş) | yok |
| başka bir durum kodu | durum kodu |
| cevap yok | hata |

**`AdminHeader`:** `username` verilmişse sağda kullanıcı adı ve yanında "Çıkış yap" düğmesi.
Düğme, `action`'ı `logout` olan bir formun içindedir. Giriş sayfası `username` vermediği için orada
görünmez.

## Akış

```mermaid
flowchart TD
    A["<b>Tarayıcı</b> · AdminHeader<br/>üretici 'Çıkış yap'a basar"]
    B["<b>Next.js sunucusu</b> · logout<br/>POST /admin/logout, Cookie: JSESSIONID=x7f3…"]
    C["<b>Backend</b><br/>x7f3…'ü bellekten siler, 204 döner"]
    D["<b>Next.js sunucusu</b> · logout<br/>zeydem_admin'i siler,<br/>/yonetim/giris'e yönlendirir"]
    E["<b>Tarayıcı</b><br/>giriş sayfası"]

    A --> B --> C --> D --> E
    B -- "cevap yok ya da hata" --> D
```

## Değişmezler

- "Çıkış yap"tan sonra tarayıcıda `zeydem_admin` kalmaz, backend cevap vermese de.
- Backend 204 döndüyse eski oturum numarası hiçbir yerde işe yaramaz.
- Oturum numarası loglanmaz.

## Hata durumları

- **Backend cevap vermiyor:** üretici en fazla `BACKEND_TIMEOUT_MS` (20 saniye) bekler, sonra giriş
  sayfasını görür. Backend'deki oturum açık kalmış olabilir; 8 saat istek gelmeyince ya da backend
  yeniden başlayınca biter.
- **Oturum zaten bitmiş:** üretici farkı görmez, giriş sayfasına gelir.

## Kontroller

**Backend, `AdminControllerTest`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| B10 | giriş yapılmış | `POST /admin/logout`, sonra aynı oturum numarasıyla `GET /admin/me` | 204; sonra 401 |
| B11 | oturum yok | `POST /admin/logout` | 401 ProblemDetail |

**Frontend, `app/yonetim/actions.test.ts`** (`fetch`, `next/headers` ve `next/navigation` taklit;
F26 dışında `zeydem_admin=abc` çerezi var):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F22 | backend 204 döner | `logout` | `BACKEND_URL/admin/logout`'a `Cookie: JSESSIONID=abc` ile POST göndermiş |
| F23 | F22 gibi | `logout` | `zeydem_admin`'i `/yonetim` yoluyla siler; `/yonetim/giris`'e yönlendirir; log yok |
| F24 | backend 401 döner | `logout` | F23 gibi |
| F25 | backend 500 döner | `logout` | çerez silinir, yönlendirir; logda 500 var, `abc` yok |
| F26 | çerez yok | `logout` | backend çağrılmamış; `/yonetim/giris`'e yönlendirir |
| F27 | istek başarısız (cevap yok) | `logout` | çerez silinir, yönlendirir; logda hata var, `abc` yok |

**Frontend, `src/components/AdminHeader.test.tsx`** (`logout` taklit):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F28 | `username` "uretici" | "Çıkış yap"a basılır | `logout` bir kez çağrılmış |
| F29 | `username` yok | header çizilir | "Çıkış yap" düğmesi yok |

B11 ve F29 koddan önce de yeşildir: bugünkü davranışı korurlar.

**Tarayıcı testi:** E5, `docs/features/browser-tests/spec.md` içinde.

**Elle:**

| # | Yap | Gör |
|---|---|---|
| L9 | canlıda giriş yap, "Çıkış yap"a bas | giriş sayfası; geliştirici araçlarında `zeydem_admin` yok |
| L10 | L9'dan sonra `/yonetim/siparisler`'i aç | giriş sayfası |
| L11 | yerelde giriş yap, backend'i kapat, "Çıkış yap"a bas | giriş sayfası |

## Hâlâ çalışmalı

- B1–B9, F1–F21; tarayıcı testi E3 (üretici giriş yapar).

## Kapsam dışı

"Çıkış yaptınız" mesajı; header'daki "Siparişler" bağlantısı (ZEY-32); bütün cihazlardan çıkış.

# ZEY-32: Üretici ödenmiş siparişleri bir listede görür

Issue: #70 · Jira: ZEY-32 · Çizim: `docs/features/design/sketches/08-order-list.png` · Kontrat:
`contracts/openapi.yaml`'da `GET /admin/orders`

Üretici `/yonetim/siparisler`'de ödenmiş siparişleri en yeniden en eskiye doğru bir tabloda görür.
Hiç ödenmiş sipariş yoksa "Henüz sipariş yok" yazar.

## Arayüz

### Backend

**`GET /admin/orders`**, `AdminController`'da; işi `OrderService` yapar. Durumu `PAID` olan
siparişleri `createdAt`'e göre en yeniden en eskiye sıralı bir dizi olarak döner:

```json
[
  {
    "number": 1028,
    "createdAt": "2026-11-03T11:20:00Z",
    "customerName": "Ad Soyad",
    "total": "3040.00",
    "status": "PAID"
  }
]
```

- **Oturum yoksa 401:** `SecurityConfig` değişmez.
- **Neden yeni bir DTO:** mağazanın `OrderResponse`'u müşteri adını taşımaz ve taşımamalıdır; onu
  oturumsuz `/orders/{id}` döner.
- **Neden sipariş anı, ödeme anı değil:** ödeme anı saklanmıyor. Ödeme genelde birkaç dakika içinde
  yapılır; yeni bir sütun bu fark için değmez.

### Frontend

```
app/yonetim/siparisler/page.tsx     siparişleri de çeker, OrderList'e verir
src/components/OrderList.tsx        tablo ya da "Henüz sipariş yok"; veri çekmez
src/components/AdminHeader.tsx      kullanıcı adı verilirse "Siparişler" bağlantısı da görünür
src/lib/format.ts                   formatDateTime: "2026-11-03T11:20:00Z" → "3 Kas 2026 14:20"
```

**`/yonetim/siparisler`** önce `/admin/me`'ye sorar (ZEY-30), 200 gelince aynı çerezle
`/admin/orders`'a. İkinci istekte de 401 giriş sayfasına yönlendirir, başka bir hata fırlatılır:
hata hiçbir zaman "Henüz sipariş yok" gibi görünmez.

**`OrderList`** sütunları: Sipariş no, Tarih, Müşteri, Toplam, Durum. `PAID`, "Ödendi" diye yazılır.

- **Tarih** her zaman Türkiye saatiyledir (`Europe/Istanbul`); sayfayı çizen sunucu başka bir saat
  dilimindedir.
- **Telefonda** tablo kendi kutusunun içinde yana kayar, sayfanın kendisi kaymaz.

## Akış

```mermaid
flowchart TD
    A["<b>Tarayıcı</b><br/>üretici /yonetim/siparisler'i açar"]
    B["<b>Next.js sunucusu</b> · siparişler sayfası<br/>GET /admin/me, sonra GET /admin/orders"]
    C["<b>Backend</b> · OrderService<br/>PAID siparişler, en yeni üstte"]
    D["<b>Next.js sunucusu</b> · OrderList<br/>tabloyu ya da 'Henüz sipariş yok'u çizer"]
    E["<b>Tarayıcı</b><br/>siparişler tablosu"]
    F["<b>Tarayıcı</b><br/>giriş sayfası"]

    A --> B --> C --> D --> E
    B -- "çerez yok ya da 401" --> F
```

## Değişmezler

- Ödenmemiş sipariş cevapta yoktur.
- Cevapta telefon, e-posta, adres ve siparişin `id`'si yoktur.
- Oturumu olmayan biri hiçbir siparişi göremez.

## Kontroller

**Backend, `OrderServiceTest`** (siparişler repository ile kaydedilir, test bitince geri alınır):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| B12 | farklı zamanlarda verilmiş üç ödenmiş sipariş, karışık sırayla kaydedilmiş | liste istenir | en yeniden en eskiye |
| B13 | bir ödenmiş, bir ödenmemiş sipariş | liste istenir | yalnızca ödenmiş olan |
| B14 | yalnızca ödenmemiş bir sipariş | liste istenir | boş liste |

**Backend, `AdminControllerTest`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| B15 | giriş yapılmış, ödenmiş bir sipariş var | `GET /admin/orders` | 200; o siparişte tam olarak `number`, `createdAt`, `customerName`, `total` (metin), `status` |
| B16 | oturum yok | `GET /admin/orders` | 401 ProblemDetail |

**Frontend, `app/yonetim/siparisler/page.test.tsx`** (`zeydem_admin=abc` çerezi var; `/admin/me`
200 döner):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F30 | `/admin/orders` bir sipariş döner | sayfa çizilir | `/admin/orders`'ı `Cookie: JSESSIONID=abc` ve `no-store` ile çağırmış; sipariş tabloda |
| F31 | `/admin/orders` 401 döner | sayfa çizilir | `/yonetim/giris`'e yönlendirir |
| F32 | `/admin/orders` 500 döner | sayfa çizilir | hata fırlatır; yönlendirme yok |

**Frontend, bileşenler ve `format.test.ts`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F33 | iki sipariş | `OrderList` çizilir | beş sütun başlığı; satırlar verilen sırada; ilk satırda numara, "3 Kas 2026 14:20", müşteri adı, "3.040,00 TL", "Ödendi" |
| F34 | boş dizi | `OrderList` çizilir | "Henüz sipariş yok"; tablo yok |
| F35 | `2026-11-03T22:30:00Z` | `formatDateTime` | "4 Kas 2026 01:30" |
| F36 | `username` "uretici" | `AdminHeader` çizilir | "Siparişler" bağlantısı `/yonetim/siparisler`'e gider |
| F37 | `username` yok | `AdminHeader` çizilir | "Siparişler" bağlantısı yok |

B16 ve F37 koddan önce de yeşildir. F8 ve F9'un taklit backend'i artık `/admin/orders`'a da cevap
verir; bekledikleri değişmez.

**Tarayıcı testi:** E6, `docs/features/browser-tests/spec.md` içinde.

**Elle, canlıda:**

| # | Yap | Gör |
|---|---|---|
| L12 | test kartıyla bir sipariş öde, giriş yap | sipariş listenin en üstünde, saati Türkiye saatiyle doğru |
| L13 | iyzico sayfasına kadar gel, ödemeden çık, listeyi yenile | o sipariş listede yok |
| L14 | listeyi telefonda aç | sayfa yana kaymıyor, tablo kendi içinde kayıyor |

## Hâlâ çalışmalı

- B1–B11, F1–F29; tarayıcı testleri E1–E5.

## Kapsam dışı

Sipariş detayı ve satıra tıklamak (ZEY-33); arama, filtre, sayfalama; ödeme anını saklamak.

# ZEY-33: Üretici bir siparişin detayını görür

Issue: #72 · Jira: ZEY-33 · Çizim: `docs/features/design/sketches/09-order-detail.png` · Kontrat:
`contracts/openapi.yaml`'da `GET /admin/orders/{number}`

Üretici listede bir siparişe tıklar ve `/yonetim/siparisler/1028`'de paketi hazırlamak için
gerekenleri görür: ürünler, toplam, müşterinin adı, telefonu ve adresi. Sipariş yoksa ya da
ödenmemişse "Sipariş bulunamadı" yazar.

## Arayüz

### Backend

**`GET /admin/orders/{number}`**, `AdminController`'da; işi `OrderService` yapar:

```json
{
  "number": 1028,
  "createdAt": "2026-11-03T11:20:00Z",
  "status": "PAID",
  "customerName": "Ad Soyad",
  "phone": "05321234567",
  "city": "Manisa",
  "district": "Yunusemre",
  "address": "Atatürk Mah. 12. Sok. No 3",
  "lines": [
    {
      "name": "Çiğ Badem",
      "amount": 500,
      "unit": "g",
      "quantity": 2,
      "unitPrice": "320.00",
      "lineTotal": "640.00"
    }
  ],
  "total": "640.00"
}
```

- **404, üç durumda aynı cevap:** numara bilinmiyor, sipariş ödenmemiş ya da adresteki değer sayı
  değil.
- **Oturum yoksa 401:** `SecurityConfig` değişmez.
- **Neden yeni bir DTO:** mağazanın `OrderResponse`'unu oturumsuz `/orders/{id}` döner; müşteri
  bilgisi oraya hiç girmemelidir. Ürün satırları aynı `OrderLineResponse`'tur.
- **E-posta yoktur:** paketi hazırlamak için gerekmez.

### Frontend

| Dosya | Ne yapar |
|---|---|
| `app/yonetim/siparisler/[no]/page.tsx` | siparişi çeker, `OrderDetail`'e verir |
| `app/yonetim/siparisler/[no]/not-found.tsx` | "Sipariş bulunamadı" ve "← Siparişler" |
| `src/components/OrderDetail.tsx` | Müşteri ve Ürünler kutuları; veri çekmez |
| `src/components/OrderList.tsx` | her satır siparişin sayfasına gider |
| `src/lib/askAsProducer.ts` | oturumlu istek, liste sayfasından buraya taşınır |
| `src/lib/order.ts` | `AdminOrderDetail` tipi; "Ödendi" adı da buraya taşınır |
| `src/lib/format.ts` | `formatPhone`: "05321234567" → "0532 123 45 67" |

**`/yonetim/siparisler/[no]`** liste sayfası gibi önce `/admin/me`'ye, sonra siparişe sorar. 401
giriş sayfasına yönlendirir. Siparişin 404'ü "Sipariş bulunamadı" sayfasını açar; başka her hata
fırlatılır, "bulunamadı" gibi görünmez. Liste isteğinin ya da `/admin/me`'nin 404'ü de hatadır.
Adrese elle `a%20b` ya da `..%2Fme` gibi özel karakterli bir değer yazılırsa backend isteği
controller'a ulaşmadan 400 ile reddeder; üretici hata sayfası görür. Hiçbir bağlantı böyle bir adrese
gitmediği için ayrıca ele alınmaz.

**`OrderDetail`** çizimdeki gibidir: "← Siparişler", "Sipariş 1028", tarih (Türkiye saatiyle),
"Ödendi"; Müşteri kutusunda ad, telefon, açık adres, "İlçe / İl"; Ürünler kutusunda her satır
"Çiğ Badem 500 g × 2" ve satır toplamı, en altta toplam. Tutarlar backend'den gelir, sayfada
hesaplanmaz. Adresteki satır sonları korunur. Telefonda kutular alt alta gelir.

**`OrderList`:** bağlantı sipariş numarasındadır ve altı çizilidir; tıklanan alanı CSS ile bütün satıra yayılır.
Böylece JavaScript gerekmez, klavye ve ekran okuyucu satır başına tek bir bağlantı görür.

**Bulunamadı sayfasının** header'ında kullanıcı adı ve "Çıkış yap" yoktur, çünkü Next.js bu sayfaya
veri vermez; listeye dönünce ikisi de görünür.

## Akış

```mermaid
flowchart TD
    A["<b>Tarayıcı</b><br/>üretici listede bir satıra tıklar"]
    B["<b>Next.js sunucusu</b> · sipariş sayfası<br/>GET /admin/me, sonra GET /admin/orders/1028"]
    C["<b>Backend</b> · OrderService<br/>numarası bu olan PAID sipariş"]
    D["<b>Next.js sunucusu</b> · OrderDetail<br/>Müşteri ve Ürünler kutularını çizer"]
    E["<b>Tarayıcı</b><br/>sipariş detayı"]
    F["<b>Tarayıcı</b><br/>giriş sayfası"]
    G["<b>Tarayıcı</b><br/>'Sipariş bulunamadı'"]

    A --> B --> C --> D --> E
    B -- "çerez yok ya da 401" --> F
    C -- "404" --> G
```

## Değişmezler

- Oturumu olmayan biri hiçbir müşteri bilgisini göremez.
- Mağazanın `/orders/{id}` cevabı ve `/admin/orders` listesi değişmez; ikisinde de telefon ve adres
  yoktur.
- Müşterinin adı, telefonu ve adresi ne backend'in ne Next.js sunucusunun log'una yazılır.

## Kontroller

**Backend, `OrderServiceTest`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| B17 | iki ürünlü, ödenmiş bir sipariş | numarasıyla istenir | ad, telefon, il, ilçe, adres, iki satır ve toplam kayıttaki gibi |
| B18 | ödenmemiş bir sipariş | numarasıyla istenir | `OrderNotFoundException` |
| B19 | bu numarada sipariş yok | istenir | `OrderNotFoundException` |
| B20 | numara yerine "abc" | istenir | `OrderNotFoundException` |

**Backend, `AdminControllerTest`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| B21 | giriş yapılmış, ödenmiş bir sipariş var | `GET /admin/orders/{number}` | 200; tam olarak örnekteki alanlar, tutarlar metin; e-posta ve `id` yok |
| B22 | giriş yapılmış, sipariş ödenmemiş | `GET /admin/orders/{number}` | 404 ProblemDetail |
| B23 | oturum yok | `GET /admin/orders/{number}` | 401 ProblemDetail |
| B24 | B21 ve B22'deki istekler | log okunur | müşterinin adı, telefonu ve adresi yok |

**Frontend, `app/yonetim/siparisler/[no]/page.test.tsx`** (`zeydem_admin=abc` çerezi var;
`/admin/me` 200 döner; adresteki numara 1028):

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F38 | backend siparişi döner | sayfa çizilir | `/admin/orders/1028`'i `Cookie: JSESSIONID=abc` ve `no-store` ile çağırmış; "Sipariş 1028" başlığı, header'da kullanıcı adı |
| F39 | çerez yok | sayfa çizilir | `/yonetim/giris`'e yönlendirir; backend'e istek yok |
| F40 | sipariş isteği 401 döner | sayfa çizilir | `/yonetim/giris`'e yönlendirir |
| F41 | sipariş isteği 404 döner | sayfa çizilir | `notFound` çağrılır |
| F42 | sipariş isteği 500 döner | sayfa çizilir | hata fırlatır; yönlendirme ve `notFound` yok |
| F43 | `/admin/me` 404 döner | sayfa çizilir | hata fırlatır; `notFound` yok |
| F44 | adresteki değer `../me` | sayfa çizilir | istek `/admin/orders/..%2Fme`'ye gider |

**Frontend, bileşenler ve `format.test.ts`:**

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F45 | iki ürünlü bir sipariş | `OrderDetail` çizilir | "3 Kas 2026 14:20", "Ödendi", ad, "0532 123 45 67", açık adres, "Yunusemre / Manisa"; "Çiğ Badem 500 g × 2" ve "640,00 TL"; toplam |
| F46 | aynı sipariş | `OrderDetail` çizilir | "← Siparişler" `/yonetim/siparisler`'e gider |
| F47 | – | bulunamadı sayfası çizilir | "Sipariş bulunamadı" başlığı; "← Siparişler" `/yonetim/siparisler`'e gider |
| F48 | iki sipariş | `OrderList` çizilir | her satırda tek bağlantı; ilki `/yonetim/siparisler/1028`'e gider |
| F49 | `05321234567` | `formatPhone` | "0532 123 45 67" |

B19, B20, B23, B24 ve F39 gibi bazı kontroller boş iskelette de yeşil olabilir; bunlar kodun
bozmaması gereken davranışı korur.

**Tarayıcı testi:** E7, `docs/features/browser-tests/spec.md` içinde.

**Elle, canlıda:**

| # | Yap | Gör |
|---|---|---|
| L15 | giriş yap, listede bir siparişin tarihine tıkla | siparişin detayı; ürünler, telefon ve adres doğru |
| L16 | `/yonetim/siparisler/999999`'u aç | "Sipariş bulunamadı" |
| L17 | çıkış yap, bir siparişin adresini doğrudan aç | giriş sayfası |
| L18 | detayı telefonda aç | kutular alt alta, sayfa yana kaymıyor |

## Hâlâ çalışmalı

- B1–B16, F1–F37; tarayıcı testleri E1–E6.

## Kapsam dışı

"Kargoya verildi" işaretlemek; müşterinin e-postasını göstermek; siparişi düzenlemek ya da iptal
etmek.

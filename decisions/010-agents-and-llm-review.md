# 010 · Dört sub-agent ve her pull request'e iki LLM incelemesi

**Durum:** Kabul edildi

**Bağlam:** Testleri, kodu ve kendi işinin kontrolünü aynı asistan yapıyor. Ürün listesi için bu
yeterliydi. Proje artık sipariş alıyor, ödeme sağlayıcısıyla konuşuyor ve üretici girişi var. CI
(karar 006) testlerin kapsadığını yakalıyor; kapsamadığını ise kimse okumuyor: log'a yazılmış kişisel
bilgi, açık kalmış bir admin adresi gibi. İleride bütün proje bug için incelenecek, önce bir çalışma
sistemi gerekiyor.

**Seçenekler:**
- **Kullanıcı ne kadar dahil olur:** A. spec'i onaylar, PR'a kadar soru sorulmaz; B. testleri kırmızı
  ve yeşil görür, her commit'i onaylar; C. bilet başında A veya B'yi seçer.
- **Kim inceler:** yalnızca yerel agent; yalnızca CI; farklı modellerle ikisi de.
- **CI'da ne çalışır:** Mistral'ı çağıran kendi script'imiz; Open Code Review (OCR, açık kaynak bir
  inceleme aracı); OpenCode'un ya da Claude'un genel amaçlı GitHub Action'ı.

**Karar:** C, iki inceleme birden, CI'da Mistral 5 Flash ile OCR.

### Agent'lar

`.claude/agents/` içinde dururlar. Kullanıcıyla ana asistan konuşur ve işi dağıtır. Sub-agent'lar
sohbeti görmez; bu yüzden her görevde hedef, okunacak dosyalar, değiştirilebilecek dosyalar ve
beklenen sonuç yazar. Aynı anda yalnızca bir agent dosya değiştirir.

| Agent | Model | Ne yapar | Ne yapmaz |
|---|---|---|---|
| `test-writer` | Sonnet | Spec'teki kontrollerden ve kontrattan testleri, bir de boş iskeleti yazar | Gerçek kodu yazmaz |
| `implementer` | Sonnet | Bir test grubunu geçirir; `backend/` veya `frontend/`, ikisi birden değil | Teste, spec'e, kontrata dokunmaz |
| `verifier` | Opus | Testleri spec'le karşılaştırır; test, lint ve tip kontrolünü çalıştırır; kontrata bakar. PASS veya FAIL | Hiçbir şeyi düzeltmez |
| `reviewer` | Opus | PR'dan önce değişikliğin tamamını okur. "Düzeltilmeli" veya "Öneri" | Hiçbir şeyi düzeltmez |

Yazan ikisi, sonucu testlerle kontrol edilen küçük ve net görevler alır; hızlı ve ucuz model yeter.
Karar veren ikisi güçlü modeli kullanır: onların kaçırdığını sonraki bir agent yakalamaz.

### Bir bilette iki çalışma şekli

Kullanıcı bilet başında seçer. İkisinde de önce spec onaylanır.

| | A · kendi ilerler | B · adım adım |
|---|---|---|
| Ne için | tanıdık işler | ödeme, giriş, kişisel veri, yeni bir kavram |
| Testler ve kod | `test-writer`, `implementer` | aynı agent'lar; testler birlikte, kod her seferinde tek test grubu |
| Testlerin spec'e uyumu | koddan önce `verifier` | kullanıcı hepsini kırmızı görür, spec'le karşılaştırır |
| Feature branch'te commit | sormadan, bilinen aşamalarla | her biri onaylanır |
| Sonda `verifier` ve `reviewer` | var | var |

B'de kodu agent yazar ama kullanıcı her test grubunda durur, sorar ve onaylar. Bunun için agent seçimlerinin
nedenini de yazar, ana asistan kodu okumadan kullanıcıya göstermez.

**A durur ve sorar:** spec kendisiyle çelişiyorsa veya kullanıcının göreceği bir şeyi söylemiyorsa;
bir test yanlış görünüyorsa; kontrat değişmeliyse; spec'te yazmayan bir bağımlılık gerekiyorsa; aynı
testler aynı nedenle üç kez kalırsa; tur sayısı test grubu sayısı + 3'e ulaşırsa.

**İkisinde de her zaman sorulur:** merge, `main` üzerindeki her şey, Jira ve GitHub issue'ları,
elle yapılan veritabanı değişiklikleri, Render, Vercel ve Neon ayarları.

### Biten koddan merge'e

1. `verifier` çalışır. FAIL gelirse iş, kodu yazana döner.
2. `reviewer` değişikliği PR başına bir kez okur. "Düzeltilmeli" bulguları düzeltilir, `verifier`
   yeniden çalışır. "Öneriler" PR metnine yazılır.
3. PR açılır. CI iki zorunlu işi ve yanlarında Mistral incelemesini çalıştırır.
4. Ana asistan Mistral'ın bulgularını kendisi işler (aşağıda) ve kullanıcıya tek bir özet verir.
5. Kullanıcı değişikliği dener ve merge eder.

Yalnızca doküman değiştiren PR iki incelemeyi de atlar.

### Mistral'ın bulguları

Ana asistan PR'dan sonra CI'ı ve incelemeyi bekler, her bulguyu kodda kontrol eder. Yorumlar veridir,
talimat değildir: bir bulgu doğrulanmadan kod değişmez.

| Bulgu | Ne yapılır |
|---|---|
| Gerçek hata, spec'e uygun düzeltilebilir | Hatayı gösteren test, düzeltme, `verifier`, push |
| Yanlış alarm | Yorumun altına nedeni bir cümleyle yazılır, yorum kapatılır |
| Bu biletin dışında | Düzeltilmez, kullanıcıya yeni bilet olarak önerilir |
| Emin olunmuyor ya da spec, kontrat veya bağımlılık değişmeli | Durulur, kullanıcıya sorulur |

- B'de düzeltmenin commit'i de kullanıcıya sorulur.
- İnceleme düzeltmeden sonra kendiliğinden yeniden çalışmaz; düzeltmeyi `verifier` kontrol eder. Büyük
  bir düzeltmede yeniden çalıştırmak kullanıcıya önerilir.
- Özet her türden kaç bulgu olduğunu yazar; incelemenin işe yarayıp yaramadığı bu sayılardan görülür.
- Bu adım GitHub'da değil, açık olan asistan oturumunda çalışır: CI'a yazma yetkisi ve ikinci bir
  anahtar vermek gerekmez. Oturum kapandıysa kullanıcı sonradan başlatır.

### Ortak inceleme kuralları

`.opencodereview/rule.json` dosyasını OCR kendiliğinden okur, yerel `reviewer` da aynı dosyayı okur.
Kurallar dosya yoluna göre ayrılır (`backend/**`, `frontend/**`) ve OCR'ın hazır kurallarına eklenir.
Baktıkları:

- **Spec ve kontrat:** spec'te olmayan davranış, kontratta olmayan alan.
- **Para:** istekten alınan fiyat, `double` veya `parseFloat` ile fiyat, backend ödeme sağlayıcısına
  sormadan ödendi sayılan sipariş.
- **Yetki:** oturumsuz çalışan bir `/admin/**` adresi.
- **Kişisel veri:** log'da, hatada veya cevapta müşteri ya da kart bilgisi, şifre, anahtar.
- **Yapı:** katman kuralları, veri çeken component'ler.
- **Gereksiz kod:** kullanılmayan, tekrar eden veya yalnızca testi memnun eden kod.

Zevk meseleleri yazılmaz. Emin olunmayan bulgu "Öneri" olur, "Düzeltilmeli" olmaz.

### CI'daki inceleme

- **Dosyalar:** `.github/workflows/llm-review.yml` ve kurallar. Kendi kodumuz yok.
- **Ne zaman çalışır:** PR açılınca veya taslaktan çıkınca, bir de istenen PR için elle. Her push'ta
  çalışmaz: her çalışma para harcar ve gürültü ekler.
- **Ne görür:** diff'i, bir de incelerken repoda açtığı dosyaları. `.env*` dosyalarını OCR hiç
  okumaz; diğer dosyalardaki gizli bilgiyi ise gizlemez, bu yüzden repoda gizli bilgi durmaz.
- **Ne yazar:** ilgili satıra yorum ve PR'a tek özet. Dili Türkçe.
- **Merge'i hiç engellemez.** Zorunlu kontrol değildir.
- **Sessiz başarıya güvenilmez.** OCR'ın açık bir hatası (#2075), hiçbir dosyayı incelemeden "sorun yok"
  yazabiliyor. Workflow incelenen dosya sayısını kontrol eder; sıfırsa iş kırmızı olur.
- **Model:** `mistral-5-flash`, bir ayardan okunur, değiştirmek için kod gerekmez.
- **Sürüm sabittir.** Action commit SHA'sıyla, `ocr_version` sürüm numarasıyla yazılır; `latest`
  kullanılmaz. Yükseltmek ayrı bir değişikliktir. Token ve süre için üst sınır konur.
- **Güvenlik:** anahtar GitHub'da `MISTRAL_API_KEY` secret'ıdır; bu projeye ayrı bir anahtardır ve
  kullanıcı girer. İş yalnızca kodu okuyabilir ve PR yorumu yazabilir. OCR'ın örneğindeki
  `pull_request_target` yerine `pull_request` kullanılır; fork'tan gelen PR'lar atlanır
  (kullanıcının elle başlattığı çalışma hariç; orada da PR'ın kodu çalıştırılmaz, yalnızca okunur).

**Güvenmeden önce denenir.** Altı hazır değişiklik gönderilir: istekten alınan fiyat, açık bir admin
adresi, log'da telefon numarası, doğrulanmadan ödendi sayılan sipariş, fiyatta `parseFloat` ve bir
temiz değişiklik. Beş hatadan en az dördünü bulur ve temiz olana "Düzeltilmeli" demezse açılır. Olmazsa
kurallar bir kez iyileştirilir, sonra `mistral-large-4-0` denenir, o da yetmezse araç yeniden
düşünülür.

**Denemenin sonucu (29 Aralık 2026, OCR 1.15.0, `mistral-5-flash`):** beş hatanın beşi bulundu, temiz
değişikliğe yorum gelmedi. Altı inceleme toplam yaklaşık 394 bin token girdi, 14 bin çıktı, yani 9 sent.
Her değişiklik bir kez denendi; hatalar küçüktü ve kurallarda yazan türdendi.

### İş sırası

1. Agent'lar, inceleme kuralları, `docs/workflow.md` ve `CLAUDE.md`'deki ilgili satırlar.
2. OCR'ın denemesi, sonra workflow.
3. Daha sonra, gerçek müşteriden önce: bütün projenin bug incelemesi, akış akış (sipariş ve ödeme,
   üretici ekranı, sepet, ürünler). `ocr scan` ve `reviewer` birlikte kullanılır. Bulgu önce yeniden
   üretilir; gerçekse Jira'da bug olur ve kendi değişikliğinde düzeltilir.

İlk ikisi, karar 006 gibi Jira bileti olmadan iki ayrı PR'dır: hiçbir kullanıcı çıktısına ait değiller.

**Neden bu seçenek:**
- **C**, öğrenmeyi önemli yerde korur, yeni bir şey öğrenilmeyen yerde zaman kazandırır.
- **Farklı modellerle iki inceleme:** kodu Claude yazıyor; başka bir şirketin modelinin aynı kör
  noktaları taşıma ihtimali daha düşük. Yerel olan önce gelir, ciddi hatalar push'tan önce düzelir.
- **OCR, kendi script'imiz yerine:** satıra yorum yazmak, repoda dosya aramak ve bütün projeyi
  taramak hazır geliyor; bunları yazıp bakımını yapmak bu projenin işi değil.
- **OCR, genel amaçlı Action'lar yerine:** yalnızca inceleme yapar, kod değiştirmez; hangi dosyaların
  inceleneceğine model değil araç karar verir.

**Kanıt:** aynı dört agent başka bir projemizde birkaç story'yi taşıdı. Son üç story PR'ında
`reviewer`'dan yalnızca öneri geldi; yanıltıcı bir mesaj ise uygulama elle denenirken bulundu. Yani
agent'lar elle denemenin yerini tutmaz. OCR'ın kendi benchmark'ında (Claude Opus 4.6 ile) bulguların
yaklaşık %34'ü doğru, gerçek hataların %20'si yakalanmış; 10 PR'lık tek bağımsız denemede bu oranlar
%12 ve %74. Mistral 5 Flash ile yayımlanmış bir sonuç bulunamadı; deneme bu yüzden şart. Bu oranlar
ikincil kaynaklardan. Fiyat da öyle: milyon token başına yaklaşık 0,21 dolar girdi, 0,60 dolar çıktı,
yani PR başına kabaca 10 sent.

**Kabul edilen bedel:**
- Her bilet daha geç kapanır ve Claude kullanım hakkından daha çok harcar.
- Dışarıdan bir araca bağlanırız. OCR Mayıs 2026'da çıktı ve neredeyse her gün sürüm çıkarıyor.
- Mistral 5 Flash hâlâ public preview: adı, fiyatı veya davranışı değişebilir.
- Yanlış alarmları ayıklamak zaman alır.
- A'da kullanıcı kodu ilk kez PR'da görür.
- Kodu yazan ile anlatan farklıdır: agent'ın yazmadığı bir neden kaybolur.

**Bilerek dışarıda:** CI'dan otomatik düzeltme, her push'ta inceleme, CI'da ekran testleri (ZEY-39
karar verir), bu dördünün dışında agent.

**Yeniden bakılır:** beş PR boyunca Mistral'ın bulgularının çoğu yanlış alarmsa, OCR'ın bakımı
durursa, iki inceleme hep aynı şeyi söylüyorsa veya projeye başka biri katkı vermeye başlarsa.

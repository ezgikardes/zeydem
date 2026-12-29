# Asistan için çalışma notları

Zeydem, Manisa'daki bir aile çiftliğinin online mağazası: zeytinyağı ve badem, ileride ceviz.
Hem gerçek bir mağaza hem de bir öğrenme projesi, bu yüzden **açıklamak bitirmekten önemli**.

Bu dosya tüm repo için geçerli olanları tutar. Her uygulamanın kendi notları var:
Next.js sitesi için `frontend/CLAUDE.md`, Spring Boot servisi için `backend/CLAUDE.md`.

## Burada nasıl çalışılır

- **Önce testler.** Spec'teki kontrollerin testlerini koddan önce, hepsini birlikte yaz. Başarısız
  olduklarını göster, spec'le karşılaştır, sonra onları geçirecek en küçük kodu yaz.
- **Bir seferde tek bilet.** İşin nerede bittiğini Jira bileti söyler. Kapsam dışında bir şey
  yanlış görünüyorsa söyle; aynı değişiklikte düzeltme.
- **Koddan önce spec.** Özelliklerin `docs/features/<feature>/spec.md` içinde bir spec'i var ve
  `docs/features/_template.md`'den başlar. Kod, spec'in söylemediği bir şeye ihtiyaç duyarsa önce
  spec'i güncelle.
- **Önce kontrat.** Frontend ile backend'in buluştuğu yerde kontrat (istek, yanıt, hata biçimi) iki
  taraftan önce yazılır. Frontend yalnızca kontrattaki alanları okur; veritabanı adları ve stack
  trace sınırı geçmez.
- **Hatalar: düzeltmeden önce araştır.** Hatayı yeniden üret ve kodu değiştirmeden önce nedenini
  açıkla. Düzeltme başarısız bir regresyon testiyle başlar, sonra her zamanki commit aşamaları
  izlenir.
- **Bağımlılık eklemeden önce sor.** Küçük proje, paket sayısı bilerek az.
- **Tanıdık olmayan kodu açıkla.** Bir kod bloğunu açıklamak bir cümleden fazlasını gerektiriyorsa,
  muhtemelen bu proje için yanlış çözümdür.
- **Dokümanlarda kişi ismi yok.** CLAUDE.md, spec'ler ve kararlar kuralı ya da gerekçeyi yazar,
  kimin önerdiğini değil.
- **Kod yorumu en fazla bir satır.** Yalnızca koddan görünmeyen bir nedeni yazar; kodun ne yaptığını
  tekrar etmez, satır aralarına girmez. Uzun açıklama spec'e ya da karar kaydına gider.
- **Önce boş iskelet.** Test yeni bir dosya gerektiriyorsa adı ve şekli doğru, içi boş bir iskelet
  testlerle aynı commit'e girer. Test "dosya yok" diye değil, davranış eksik diye kırmızı olur.
- **Adım adım çalışırken testleri kullanıcı çalıştırır** (karar 010, B). Asistan komutu ve çıktıda
  nereye bakılacağını yazar, sonucu bekler.
- **Bilet başında çalışma şekli sorulur** (karar 010): A kendi ilerler, B adım adım. Hangi agent'ın
  ne zaman çalıştığı ve nerede durulduğu `docs/workflow.md` içinde.
- **Koda dokunan her PR'dan önce** `verifier`, PASS derse `reviewer` çalışır. Agent'lar commit atmaz.
- **Akış şemaları yukarıdan aşağı çizilir** (Mermaid `flowchart TD`); her kutunun başında nerede
  çalıştığı yazar: Tarayıcı, Next.js sunucusu, Backend.
- **Spec kontrolleri numaralı tablodur:** `# | Durum | Ne yapılır | Ne beklenir`. Bir satır bir test;
  numara testin adına girer. Elle bakılanlar `# | Yap | Gör` tablosundadır.
- **Kalıcı kurallar bu dosyada durur.** Asistan ayrı bir hafıza tutmaz; kalıcı olması gereken bir
  kuralı önce sorar, onaylanınca buraya yazar.

## Biletler

İş büyükten küçüğe bölünür:

- **Feature:** kullanıcıya sunulan bir yetenek ("Ürünleri keşfetmek"). Jira'da epik.
- **Alt-feature:** yalnızca bir feature çok büyükse ("Sepete eklemek" / "Sepeti düzenlemek").
  Etiket.
- **Bilet:** incelenebilir, doğrulanabilir tek bir kullanıcı çıktısı ("Ziyaretçi ürün listesini
  görür"). Jira'da hikaye. Önce en basit başarılı yol, sonra kurallar, doğrulama ve hatalar.
- **Uygulama adımları:** biletin içinde yaşar, BE ve FE satırlarına ayrılır. Teknik kurulum
  (backend iskeleti, veritabanı, deploy) ona ihtiyaç duyan ilk biletin adımıdır, asla kendi
  başına bir bilet değildir.

Planlamanın tek yeri Jira'daki `ZEY` projesidir. Bir bilette çalışmaya başlarken GitHub issue'su
açılır ve başlığında biletin anahtarı geçer (`ZEY-12: …`). Branch adları ve commit mesajları da
anahtarı taşır. Bilet metinleri `.github/ISSUE_TEMPLATE/ticket.md` biçimini izler. Her sprint
başında birlikte yazılır; Jira'daki metin GitHub issue'suna aynen taşınır. Yeni bir bilet açılınca
`docs/plan.md`'ye bir satır eklenir; durum yalnızca Jira'da durur. Bir bilet kapanırken
`docs/ai-notes.tr.md`'ye birkaç satır eklenir: asistanın nerede yardım ettiği ve nerede
düzeltildiği. Bu dosya yalnızca yerelde tutulur.

## Dil

- **Türkçe:** README dışındaki bütün dokümanlar, bilet metinleri, GitHub issue'ları ve pull
  request'ler, arayüz metinleri. Teknik terimler İngilizce kalabilir (endpoint, deploy, commit).
  İngilizce kopya tutulmaz.
- **İngilizce:** `README.md`, kod, kod yorumları, dosya ve test adları, `contracts/openapi.yaml`,
  commit mesajları.

## Commit'ler

Commit ve push'tan önce değişen dosyalar gösterilir ve sorulur. Tek istisna, asistanın kendi
ilerlediği biletlerde feature branch'e atılan commit'lerdir (karar 010, A). Commit mesajlarında ve
pull request'lerde Claude imzası olmaz.

Commit'ler işin aşamalarını izler, bilet başına tek commit değil:

1. **Spec / tasarım:** her spec kendi commit'inde gelir, test ya da kodla karışmaz. Büyük bir
   spec'in bölümleri ayrı commit'ler olabilir.
2. **Testler:** spec'in bütün testleri tek commit'te, koddan önce.
3. **Kod:** başarısız testi (ya da testleri) geçiren kod kendi commit'inde gelir. Bir kod parçası
   birden fazla testi birlikte geçiriyorsa tek commit yeterli.
4. **Refactor:** testler yeşilken davranışı değiştirmeyen düzenleme kendi commit'inde gelir.
5. **Doküman:** bir commit.

Döngü tekrar edebilir: unutulan bir test kendi commit'ini alır, ardından onu geçiren kod.
Bölünemeyen bir şey birden fazla commit'e bölünmez.

## Repo yapısı

```
frontend/           Next.js sitesi (bkz. frontend/CLAUDE.md)
backend/            Spring Boot servisi (bkz. backend/CLAUDE.md)
contracts/          iki tarafın paylaştığı OpenAPI kontratı, tüm endpoint'ler tek dosyada
docs/features/      her özellik için bir klasör ve içinde spec'i; başlangıç için _template.md
docs/plan.md        projenin haritası: feature'lar ve biletleri
docs/workflow.md    bir bilet nasıl yürür: agent'lar, iki çalışma şekli, nerede durulur
decisions/          mimari karar kayıtları (ADR); başlangıç için _template.md
.github/            issue şablonları (bilet, hata raporu), CI
.claude/agents/     dört sub-agent: test-writer, implementer, verifier, reviewer
.opencodereview/    inceleme kuralları; reviewer okur, CI'daki inceleme de okuyacak
```

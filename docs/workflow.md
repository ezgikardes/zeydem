# Bir bilet nasıl yürür

Karar 010'un günlük kullanımı: kim ne zaman çalışır, nerede durulur. Gerekçeler
`decisions/010-agents-and-llm-review.md` içinde.

## Kim ne yapar

| Kim | Ne yapar | Dosya değiştirir mi |
|---|---|---|
| Kullanıcı | şekli seçer, spec'i onaylar, dener, merge eder | – |
| Ana asistan | kullanıcıyla konuşur, spec'i yazar, işi dağıtır, gelen kodu okuyup anlatır, commit'ler, PR'ı açar | spec, dokümanlar |
| `test-writer` | spec'ten testleri ve boş iskeleti yazar | testler, iskelet |
| `implementer` | testleri geçiren kodu yazar | `backend/` ya da `frontend/` |
| `verifier` | testleri spec'le karşılaştırır, komutları çalıştırır: PASS / FAIL | hayır |
| `reviewer` | değişikliğin tamamını okur: "Düzeltilmeli" / "Öneri" | hayır |

Agent'lar `.claude/agents/` içindedir. İnceleme kuralları `.opencodereview/rule.json` içindedir.

## Akış

Kullanıcı bilet başında şekli seçer: **A** kendi ilerler, **B** adım adım. Testleri ve kodu ikisinde de
agent'lar yazar; fark, kullanıcının nerede görüp onayladığıdır.

```mermaid
flowchart TD
  S["Ana asistan: spec'i yazar"] --> O["Kullanıcı: spec'i onaylar"]
  O --> T["test-writer: testler ve iskelet"]
  T -->|A| V1["verifier: testler spec'e uyuyor mu"]
  V1 -->|FAIL| T
  T -->|B| BK["Kullanıcı: kırmızı görür, spec'le karşılaştırır, commit'i onaylar"]
  V1 -->|PASS| I["implementer: tek test grubunun kodu"]
  BK --> I
  I --> OK["Ana asistan: kodu okur"]
  OK -->|"A: commit'ler"| N{"Başka test grubu var mı"}
  OK -->|"B: anlatır"| BO["Kullanıcı: testleri çalıştırır, sorar, commit'i onaylar"]
  BO --> N
  N -->|evet| I
  N -->|hayır| V2["verifier: biten iş"]
  V2 -->|FAIL| D["implementer ya da test-writer: düzeltir"]
  D --> V2
  V2 -->|PASS| R["reviewer: değişikliğin tamamı, bir kez"]
  R -->|Düzeltilmeli| D
  R -->|"bulgu yok ya da düzeltmeler PASS aldı"| P["Ana asistan: PR'ı açar, önerileri PR metnine yazar"]
  P --> C["GitHub: CI işleri ve Mistral incelemesi"]
  C --> F["Ana asistan: Mistral'ın her bulgusunu kodda kontrol eder, özet verir"]
  F -->|gerçek hata| D
  F --> M["Kullanıcı: dener ve merge eder"]
```

- `reviewer` PR başına bir kez çalışır. Bulguları düzeltildikten sonra yalnızca `verifier` yeniden
  çalışır.
- Yalnızca doküman değiştiren PR iki incelemeyi de atlar.
- Mistral, PR açılınca ya da taslaktan çıkınca bir kez okur ve satırlara yorum yazar; merge'i engellemez.
  Yeniden çalıştırmak için: GitHub'da Actions → LLM review → Run workflow, PR numarasıyla.
- Mistral test dosyalarını ve dokümanları okumaz. Yalnızca test değiştiren bir PR'da iş "hiç dosya
  incelenmedi" diye kırmızı olur; bu beklenen bir durumdur.
- Mistral'ın bulgusu doğrulanmadan kod değişmez. Hangi bulguya ne yapılacağı karar 010'dadır.

## Agent'a verilen görev

Agent sohbeti görmez. Her görevde şunlar yazar:

```
Hedef:              tek cümle, biletin anahtarıyla
Okunacak:           spec, testler, ilgili dosyalar
Değiştirilebilecek: dosya ya da klasör listesi (verifier ve reviewer için: hiçbiri)
Beklenen sonuç:     hangi kontroller geçmeli, hangi komutla
```

- Aynı anda yalnızca bir agent dosya değiştirir.
- Agent commit atmaz. Ana asistan değişikliğin tamamını okur, sonra commit'ler.
- Agent sonuçta seçimlerinin nedenini de yazar. Ana asistan kullanıcının "neden böyle?" sorusuna
  bununla ve kodla cevap verir; nedeni yazılmamışsa tahmin ettiğini söyler.

## Ne zaman durulup sorulur

**A'da:**
- Spec kendisiyle çelişiyor ya da kullanıcının göreceği bir şeyi söylemiyor.
- Bir test yanlış görünüyor.
- Kontrat değişmeli ya da spec'te yazmayan bir bağımlılık gerekiyor.
- Aynı testler aynı nedenle üç kez kaldı.
- Tur sayısı, test grubu sayısı + 3'e ulaştı.

**B'de:** her test grubundan sonra, commit'ten önce.

**İkisinde de her zaman:** merge, `main` üzerindeki her şey, Jira ve GitHub issue'ları, elle yapılan
veritabanı değişiklikleri, Render, Vercel ve Neon ayarları.

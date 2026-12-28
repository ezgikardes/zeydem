# 005 · Fiyatlar iki ondalıklı TL, baştan sona tam

**Durum:** Kabul edildi. Önceki 002 numaralı kararın (kuruş cinsinden tam sayı fiyatlar) yerini
alır; o karar MVP planından önce ilk ürün listesiyle birlikte kaldırılmıştı.

**Bağlam:** ZEY-12 ilk fiyatları bir veritabanına koyuyor; ZEY-20 bir sepeti topluyor, ZEY-25
sunucuda bir sipariş toplamı hesaplıyor. Bir fiyat ziyaretçiye tam saklandığı gibi ulaşmalı, bir
toplam da hiçbir zaman bir kuruş bile kaymamalı. Önceki frontend fiyatları tam kuruş olarak
tutuyordu (`40000` = 400,00 TL), çünkü onları JavaScript'te topluyordu.

**Seçenekler:**
- **Kayan noktalı sayı** (Java'da `double`, JSON'da sayı). Basit, ama `0.1 + 0.2`
  `0.30000000000000004` eder: fiyatların toplamı kayabilir.
- **Her yerde kuruş cinsinden tam sayı** (`BIGINT`, `long`, JSON'da sayı). Tam, ama veritabanı
  450,00 TL için `45000` gösterir ve her katman 100'e bölmeyi hatırlamak zorundadır.
- **Tam ondalık:** veritabanında `NUMERIC(10,2)`, Java'da `BigDecimal`, JSON'da metin.

**Karar:** Tam ondalık.

| Nerede | Tip | 450,00 TL şöyle görünür |
|---|---|---|
| PostgreSQL | `NUMERIC(10,2)` | `450.00` |
| Java | `BigDecimal` | `new BigDecimal("450.00")` |
| JSON (kontrat) | metin | `"450.00"` |
| Ekran | biçimlendirilmiş metin | `450,00 TL` |

- Para birimi her zaman TL'dir ve saklanmaz.
- Frontend bir fiyatı yalnızca biçimlendirir; onunla hesap yapmaz. Sepet toplamı geldiğinde
  (ZEY-20), nasıl toplanacağına orada, bilerek karar verilir.
- Tahsil edilen toplamı backend `BigDecimal` ile hesaplar (ZEY-25).
- **ZEY-20'de karar verildi:** sepet sayfası tam kuruşla toplar (`src/lib/money.ts`): fiyat metni
  noktadan bölünür ve iki tam sayı olarak okunur, hiçbir zaman ondalıklı sayı olarak değil.

**Neden bu seçenek:**
- Değer her adımda aynı anlama gelir; veritabanındaki `450.00` cevapta `"450.00"`'dır, yanlış
  yapılacak bir dönüşüm yoktur.
- JSON'daki bir metin kazara kayan noktalı sayı olarak okunamaz.
- `NUMERIC(10,2)` 99.999.999,99 TL'ye kadar izin verir; bu mağazanın göreceği her siparişin çok
  üstünde.

**Kanıt:** JavaScript'in tek bir sayı tipi var, 64 bitlik kayan noktalı sayı; JSON'daki bir sayı
oraya girer. `BigDecimal` ve PostgreSQL `NUMERIC` ondalık basamakları tam saklar.

**Kabul edilen bedel:**
- `BigDecimal` uzun yazılır: `a + b` değil, `a.add(b)`.
- Değeri aynı ama ölçeği (ondalık basamak sayısı) farklı iki `BigDecimal` `equals` ile eşit
  değildir: `450.0` ile `450.00` farklıdır. Testler `compareTo` ile karşılaştırır ya da her zaman
  iki ondalık kullanır.
- DTO alanının metin olarak yazılması için tek bir annotation gerekir; frontend metni yalnızca
  biçimlendirmek için sayıya çevirir.

**Ne zaman yeniden bakılır:** ikinci bir para birimi geldiğinde ya da bir fiyatın iki ondalıktan
fazlasına ihtiyacı olduğunda (örneğin gram fiyatı).

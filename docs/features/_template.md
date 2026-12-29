# ZEY-xx: <kullanıcı çıktısı, tek cümle>

Bu dosyayı `docs/features/<feature>/spec.md` olarak kopyala ve testten, koddan önce doldur. Spec
biletle birlikte büyür: önce veriyle başla, arayüze gelince arayüzü ekle. Bir bölümü yalnızca
gerçekten geçerli değilse sil.

## Arayüz

Ne girer, ne döner: backend için endpoint biçimi, bileşen için prop'lar.

## Ön koşullar ve son koşullar

Çalışmadan önce ne doğru olmalı, sonra ne garanti edilir.

## Değişmezler

İş sürerken asla değişmemesi gerekenler.

## Hata durumları

- **Geçersiz girdi:** ne reddedilir, kişi ne görür.
- **Karşı taraf cevap vermezse:** ne kadar beklenir, tekrar denenir mi, cevap kullanılmadan önce
  neye bakılır, kişi ne görür.

## Akış (yalnızca bir şey bekleniyorsa)

Ekran, sonucu gösterdiğini değiştiren bir cevabı bekliyorsa: durumlar, başarılı ve başarısız dallar
yukarıdan aşağı bir akış şeması olarak.

## Kontroller

Bir satır bir test. Numara testin adına girer; böylece spec ile test dosyası yan yana okunur.

| # | Durum | Ne yapılır | Ne beklenir |
|---|---|---|---|
| F1 | … | … | … (başarılı yol) |
| F2 | … | … | … (bir şey ters giderse) |

**Elle:**

| # | Yap | Gör |
|---|---|---|
| L1 | … | … |

## Çalışmaya devam etmesi gerekenler

Bu değişikliğin bozabileceği yakın davranışlar ve nasıl kontrol edildikleri.

## Kapsam dışı

Bu değişikliğin dokunmadığı şeyler.

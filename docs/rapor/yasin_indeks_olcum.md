# İndeks karşılaştırması

## İndeks nedir, neden eklendi?

İndeks, kitabın sonundaki dizin gibidir. Dizin yoksa bir kelimeyi bulmak için kitabın her sayfasına bakmak gerekir (PostgreSQL'de buna **Seq Scan**, yani tam tarama denir). Dizin varsa doğrudan ilgili sayfaya gidilir (**Index Scan** veya **Bitmap Index Scan**).

Projede sık aranan sütunlara 7 indeks eklendi (`sql/indeksler.sql`):

| İndeks | Sütunlar | Kullanan sorgu |
|---|---|---|
| `idx_rezervasyon_oda_tarih` | rezervasyon (oda_id, giris_tarihi, cikis_tarihi) | Trigger 1 çakışma kontrolü, Prosedür 1 boş oda arama |
| `idx_rezervasyon_giris` | rezervasyon (giris_tarihi) | View 1 bugün giriş yapacaklar, tarih aralığı aramaları |
| `idx_rezervasyon_cikis` | rezervasyon (cikis_tarihi) | View 1 bugün çıkış yapacaklar |
| `idx_rezervasyon_misafir` | rezervasyon (misafir_id) | Misafirin "Rezervasyonlarım" sayfası |
| `idx_temizlik_oda_tarih` | temizlik_kaydi (oda_id, temizlik_tarihi) | View 2 her odanın son temizliği |
| `idx_odeme_tarih` | odeme (tarih) | Prosedür 3 aylık gelir |
| `idx_misafir_e_posta` | misafir (e_posta) | Misafiri e-postasıyla bulma |

Oda numarası (`oda.oda_numarasi`) ve giriş e-postası (`kullanici.kullanici_adi`) için ayrıca indeks yazılmadı, çünkü bu sütunlar `UNIQUE` ve PostgreSQL `UNIQUE` sütunlara kendiliğinden indeks oluşturur.

Ölçümler en çok büyüyen ve en sık aranan tablo olan `rezervasyon` üzerinde yapıldı. Temizlik ve ödeme tabloları örnek veride 50 satır civarında olduğu için ölçülmedi; bu büyüklükte PostgreSQL zaten tam taramayı seçer.

## Nasıl ölçüldü?

- **Araç:** `EXPLAIN ANALYZE`. Sorguyu gerçekten çalıştırır; PostgreSQL'in hangi yolu seçtiğini (plan) ve sorgunun kaç milisaniye sürdüğünü gösterir.
- **Ölçülen üç sorgu** (`sql/test_indeks_olcum.sql`):
  1. **Çakışma kontrolü:** Trigger 1 ve Prosedür 1'deki sorgu. 5 numaralı oda belirli tarihlerde dolu mu?
  2. **Bugün giriş/çıkış:** View 1'deki sorgu. Belirli bir günde giren veya çıkan rezervasyonlar.
  3. **Misafirin rezervasyonları:** 10 numaralı misafirin tüm rezervasyonları.
- **İndeksli ve indekssiz karşılaştırma:** Betik sorguları önce indekslerle çalıştırır. Sonra bir transaction içinde dört rezervasyon indeksini siler, aynı sorguları tekrar çalıştırır ve `ROLLBACK` yapar. PostgreSQL'de `DROP INDEX` de geri alınabildiği için indeksler ölçümden sonra kendiliğinden geri gelir.
- **Tekrar:** Her ölçüm 5 kez yapıldı. Tablolarda 5 ölçümün ortanca değeri var.
- **Veri miktarı:** Ölçümler üç farklı veri miktarında yapıldı: 200, 10.200 ve 100.200 rezervasyon. Ek veri `sql/test_buyuk_veri.sql` (10.000 satır) ve `sql/test_buyuk_veri_100k.sql` (90.000 satır daha) ile üretildi. Bu kayıtlar her odaya 2028'den başlayarak arka arkaya 3 gecelik, çakışmayan rezervasyonlardır; %10'u iptal durumundadır.

## 1. Ölçüm: 200 rezervasyon (örnek veri)

Tarih: 23 Kasım 2026. Veri: 200 rezervasyon, 50 misafir, 20 oda.
O gün indeksler silinmeden, `SET enable_seqscan = off` ile tam tarama kapatılarak denendi.

| Sorgu | Normal plan | Süre | Tam tarama kapalı | Süre |
|---|---|---|---|---|
| Çakışma kontrolü | Seq Scan | 0.040 ms | Bitmap Index Scan (idx_rezervasyon_cikis) | 0.033 ms |
| Bugün giriş/çıkış | Seq Scan | 0.019 ms | Bitmap Index Scan (idx_rezervasyon_giris + idx_rezervasyon_cikis) | 0.020 ms |
| Misafirin rezervasyonları | Seq Scan | 0.017 ms | Bitmap Index Scan (idx_rezervasyon_misafir) | 0.015 ms |

- 200 satırlık tablo diskte sadece 2 sayfa tutuyor. PostgreSQL tabloyu baştan sona okumayı indeksten daha ucuz buldu ve indeksi kendiliğinden kullanmadı.
- Tam tarama kapatılınca üç sorgu da indeks kullandı, yani indeksler doğru kurulmuş.
- Süreler çok küçük olduğu için fark anlamlı değil.

## 2. Ölçüm: 10.200 rezervasyon

Tarih: 27 Kasım 2026, 7 Aralık 2026'da tekrarlandı (sonuçlar aynı çıktı). Tablo diskte 86 sayfa.

| Sorgu | Dönen satır | İndeksli plan | İndeksli süre | İndekssiz plan | İndekssiz süre | Hızlanma |
|---|---|---|---|---|---|---|
| Çakışma kontrolü | 2 | Bitmap Index Scan (idx_rezervasyon_oda_tarih) | 0.091 ms | Seq Scan | 0.373 ms | ~4 kat |
| Bugün giriş/çıkış | 20 | Bitmap Index Scan (idx_rezervasyon_giris + idx_rezervasyon_cikis) | 0.028 ms | Seq Scan | 0.341 ms | ~12 kat |
| Misafirin rezervasyonları | 204 | Bitmap Index Scan (idx_rezervasyon_misafir) | 0.165 ms | Seq Scan | 0.253 ms | ~1.5 kat |

## 3. Ölçüm: 100.200 rezervasyon

Tarih: 7 Aralık 2026. Tablo diskte 835 sayfa (6.7 MB).

| Sorgu | Dönen satır | İndeksli plan | İndeksli süre | İndekssiz plan | İndekssiz süre | Hızlanma |
|---|---|---|---|---|---|---|
| Çakışma kontrolü (2030 tarihi) | 2 | Index Scan (idx_rezervasyon_giris) | 0.391 ms | Seq Scan | 4.210 ms | ~11 kat |
| Çakışma kontrolü (2060 tarihi) | 1 | Bitmap Index Scan (idx_rezervasyon_oda_tarih) | 0.189 ms | Seq Scan | 4.938 ms | ~26 kat |
| Bugün giriş/çıkış | 20 | Bitmap Index Scan (idx_rezervasyon_giris + idx_rezervasyon_cikis) | 0.020 ms | Seq Scan | 3.904 ms | ~195 kat |
| Misafirin rezervasyonları | 2.004 | Bitmap Index Scan (idx_rezervasyon_misafir) | 1.504 ms | Seq Scan | 3.179 ms | ~2 kat |

Örnek plan (bugün giriş/çıkış sorgusu, indeksli):
```
Bitmap Heap Scan on rezervasyon
  ->  BitmapOr
        ->  Bitmap Index Scan on idx_rezervasyon_giris   (rows=20)
        ->  Bitmap Index Scan on idx_rezervasyon_cikis   (rows=0)
Execution Time: 0.020 ms
```

## 4. Ölçüm: Trigger 1 ile rezervasyon ekleme

Tarih: 7 Aralık 2026. 100.200 satırlık tabloya 2.000 yeni rezervasyon tek komutla eklendi (`sql/test_indeks_ekleme.sql`). Trigger 1 her kayıt için çakışma sorgusunu çalıştırır. Ölçüm 3 kez yapıldı, iki ekleme de `ROLLBACK` ile geri alındı.

| Durum | Süre (3 ölçümün ortancası) |
|---|---|
| İndeksli | 63 ms |
| İndekssiz | 8.664 ms (yaklaşık 8.7 saniye) |

İndeks olmadan ekleme yaklaşık **137 kat** yavaşladı. İndekssiz durumda trigger her kayıt için 100.000 satırın hepsini okuyor, yani 2.000 kayıt için 200 milyon satır okunuyor. İndeksle her kontrol sadece o odanın ilgili tarihlerine bakıyor.

## 5. Ölçüm: misafiri e-postasıyla bulma

Tarih: 23 Aralık 2026. `misafir` tablosuna 100.000 geçici kayıt eklendi ve tek bir e-posta arandı (`sql/test_indeks_eposta.sql`). Ölçüm 5 kez yapıldı, her seferinde kayıtlar `ROLLBACK` ile geri alındı ve tablo `VACUUM FULL` ile temizlendi.

| Durum | Plan | Süre (5 ölçümün ortancası) |
|---|---|---|
| İndeksli | Index Scan (idx_misafir_e_posta) | 0.030 ms |
| İndekssiz | Seq Scan | 5.809 ms |

İndeks bu aramayı yaklaşık **190 kat** hızlandırdı. Aranan e-posta tek bir satırda olduğu için indeks doğrudan o satıra gidiyor, indekssiz durumda ise 100.000 satırın hepsi okunuyor.

## 6. İndekslerin maliyeti

İndeks bedava değildir: diskte yer kaplar ve her ekleme veya güncellemede indeksin de güncellenmesi gerekir. 100.200 satırda rezervasyon indekslerinin boyutları:

| İndeks | Boyut |
|---|---|
| `idx_rezervasyon_oda_tarih` | 3.2 MB |
| `idx_rezervasyon_giris` | 792 kB |
| `idx_rezervasyon_cikis` | 792 kB |
| `idx_rezervasyon_misafir` | 816 kB |
| Toplam | ~5.5 MB (tablonun kendisi 6.7 MB) |

Otel sisteminde rezervasyonlar eklendiğinden çok daha sık okunur (arama, listeleme, rapor) ve her eklemede zaten bir çakışma sorgusu çalışır. Bu yüzden ek disk alanı ödenmeye değer bir maliyettir. Bölüm 4'te görüldüğü gibi, indeksler eklemeyi yavaşlatmak bir yana Trigger 1 sayesinde hızlandırıyor.

## Yorum

- **Az veride indeks kullanılmıyor.** 200 satırda PostgreSQL tam taramayı seçti, çünkü 2 sayfalık bir tabloyu baştan sona okumak indekse bakmaktan ucuz. Bu bir hata değil, PostgreSQL'in maliyet hesabıdır.
- **Veri büyüdükçe fark büyüyor.** İndekssiz süreler satır sayısıyla birlikte arttı: 10.200 satırda yaklaşık 0.35 ms, 100.200 satırda yaklaşık 4 ms, yani 10 kat veri yaklaşık 10 kat süre. İndeksli süreler ise neredeyse aynı kaldı. Bugün giriş/çıkış sorgusu 10.200 satırda ~12 kat, 100.200 satırda ~195 kat hızlandı.
- **PostgreSQL en ucuz indeksi kendisi seçiyor.** Çakışma sorgusu 2030 tarihi için `idx_rezervasyon_giris` indeksini seçti, çünkü o tarihten önce başlayan az sayıda kayıt vardı. 2060 tarihi için ise oda ve tarihleri birlikte tutan `idx_rezervasyon_oda_tarih` indeksini seçti. İki durumda da tam taramadan 11–26 kat hızlı.
- **Çok satır dönen sorguda fark az.** Misafir sorgusu tablonun yaklaşık %2'sini döndürüyor ve bu satırlar tabloda dağınık duruyor. Dönen satır sayısı arttıkça indeksin faydası azalıyor (~1.5–2 kat).
- **En büyük kazanç eklemede.** Trigger 1 her eklemede çalıştığı için çakışma indeksi olmadan 2.000 rezervasyon eklemek 63 ms yerine 8.7 saniye sürdü. Gerçek bir otelde her rezervasyon bu kontrolden geçtiği için bu indeks sistemin en önemli indeksidir.

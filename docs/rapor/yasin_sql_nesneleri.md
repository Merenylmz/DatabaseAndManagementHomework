# SQL nesneleri: Trigger 1, Prosedür 1, Prosedür 3, View 2

Bu bölümde Yasin'in yazdığı dört veritabanı nesnesi anlatılıyor: ne işe yaradıkları, kodları ve örnek çıktıları.
Kodlar `sql/` klasöründe ayrı dosyalarda durur ve `npm run db:sql` ile (ya da tek dosya olarak `sql/otel_tam.sql` ile) veritabanına kurulur.

Örnek çıktılar 7 Aralık 2026'da, `npm run db:seed` ile doldurulmuş temiz bir veritabanında alındı (20 oda, 4 oda tipi, 200 rezervasyon).

## Neden PROCEDURE değil FUNCTION?

PostgreSQL'de `CREATE PROCEDURE` ile yazılan bir prosedür `SELECT` içinde çağrılamaz ve geriye satır listesi döndüremez. Boş odalar ve aylık rapor bir tablo gibi sonuç döndürmesi gerektiği için iki prosedür de `CREATE FUNCTION ... RETURNS TABLE` ile yazıldı. Böylece `SELECT * FROM bos_odalar(...)` şeklinde tablo gibi okunabiliyorlar.

## 1. Trigger 1: çakışan rezervasyonu engelleme

**Dosya:** `sql/trigger_cakisma.sql`

**Ne işe yarar?** Aynı oda için tarihleri çakışan iki rezervasyon olmasını engeller. Rezervasyon tablosuna bir kayıt eklenmeden veya güncellenmeden hemen önce (`BEFORE INSERT OR UPDATE`) çalışır. Çakışma varsa hata verir ve kayıt hiç yazılmaz.

**Neden veritabanında?** Bu kontrol sadece backend'de olsaydı, doğrudan SQL ile ya da başka bir programla eklenen bir kayıt kontrolü atlayabilirdi. Trigger, kayıt nereden gelirse gelsin çalışır.

**Aynı anda gelen rezervasyonlar:** İki işlem birbirinin henüz kaydedilmemiş satırını göremez. Bu yüzden trigger önce oda satırını `FOR UPDATE` ile kilitler: aynı odaya gelen ikinci rezervasyon ilkinin bitmesini bekler, sonra kontrol onun kaydını görür ve reddeder. Farklı odalar birbirini beklemez.

```sql
CREATE OR REPLACE FUNCTION rezervasyon_cakisma_kontrol() RETURNS trigger AS $$
BEGIN
    PERFORM 1 FROM oda WHERE id = NEW.oda_id FOR UPDATE;

    IF NEW.durum <> 'iptal' AND EXISTS (
        SELECT 1 FROM rezervasyon r
        WHERE r.oda_id = NEW.oda_id
        AND r.id <> NEW.id
        AND r.durum <> 'iptal'
        AND NEW.giris_tarihi < r.cikis_tarihi
        AND NEW.cikis_tarihi > r.giris_tarihi
    ) THEN
        RAISE EXCEPTION 'Oda bu tarihlerde dolu';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_rezervasyon_cakisma
BEFORE INSERT OR UPDATE ON rezervasyon
FOR EACH ROW EXECUTE FUNCTION rezervasyon_cakisma_kontrol();
```

**Önemli ayrıntılar:**
- **Çakışma koşulu:** `yeni giriş < eski çıkış` ve `yeni çıkış > eski giriş`. İki tarih aralığı ancak bu iki şart birlikte doğruysa kesişir.
- **Çıkış günü boş sayılır:** Karşılaştırmalar `<` ve `>` ile yapıldığı için (`<=` değil), bir misafirin çıktığı gün başka misafir aynı odaya girebilir.
- **İptaller sayılmaz:** `r.durum <> 'iptal'` sayesinde iptal edilmiş rezervasyonlar odayı tutmaz. Yeni kayıt iptal durumundaysa da kontrol yapılmaz.
- **Kayıt kendisiyle karşılaştırılmaz:** `r.id <> NEW.id` olmasaydı, bir rezervasyonu güncellemek (ör. iptal etmek) kendi tarihleriyle çakıştığı için hep reddedilirdi.
- **Backend'de kullanımı:** `src/services/rezervasyon.service.ts` bu hatayı yakalar ve kullanıcıya 409 koduyla "Oda bu tarihlerde dolu" mesajı döner.
- **Hız:** `idx_rezervasyon_oda_tarih` indeksi (oda_id, giris_tarihi, cikis_tarihi) bu sorguyu hızlandırır.

**Örnek:** 104 numaralı odada 7–14 Aralık arası bir rezervasyon var.

Çakışan kayıt (10–12 Aralık) reddedilir:
```
INSERT INTO rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi)
VALUES (5, 4, '2026-12-10', '2026-12-12', 1);

HATA:  Oda bu tarihlerde dolu
BAĞLAM:  rezervasyon_cakisma_kontrol() PL/pgSQL fonksiyonu, 11. satır, RAISE içinde
```

Önceki misafirin çıkış günü başlayan kayıt (14–16 Aralık) kabul edilir:
```
 id  | oda_id | giris_tarihi | cikis_tarihi |   durum
-----+--------+--------------+--------------+-----------
 202 |      4 | 2026-12-14   | 2026-12-16   | beklemede
```

Ayrıntılı veritabanı testi `sql/test_cakisma.sql` dosyasındadır, API üzerinden yapılan testler `docs/rapor/yasin_test_senaryolari.md` dosyasındadır (R3, R4, I4).

## 2. Prosedür 1: boş odaları bulma

**Dosya:** `sql/prosedur_bos_oda.sql`

**Ne işe yarar?** Giriş ve çıkış tarihi verilince o tarihlerde boş olan odaları listeler. Oda tipi de verilirse sadece o tipteki odaları getirir. Misafirin "Boş oda ara" sayfası bu fonksiyonu kullanır.

```sql
CREATE FUNCTION bos_odalar(p_giris DATE, p_cikis DATE, p_oda_tipi_id INT DEFAULT NULL)
RETURNS TABLE (oda_id INT, oda_numarasi VARCHAR, kat INT, oda_tipi VARCHAR, kapasite INT, temel_fiyat NUMERIC)
AS $$
    SELECT o.id, o.oda_numarasi, o.kat, t.ad, t.kapasite, t.temel_fiyat
    FROM oda o
    JOIN oda_tipi t ON t.id = o.oda_tipi_id
    WHERE (p_oda_tipi_id IS NULL OR o.oda_tipi_id = p_oda_tipi_id)
    AND o.durum IS DISTINCT FROM 'bakimda'
    AND NOT EXISTS (
        SELECT 1 FROM rezervasyon r
        WHERE r.oda_id = o.id
        AND r.durum <> 'iptal'
        AND p_giris < r.cikis_tarihi
        AND p_cikis > r.giris_tarihi
    )
    ORDER BY o.oda_numarasi;
$$ LANGUAGE sql;
```

**Önemli ayrıntılar:**
- **Trigger 1 ile aynı mantık:** `NOT EXISTS` içindeki çakışma koşulu Trigger 1'deki koşulun aynısıdır. Bu yüzden listede çıkan bir oda için rezervasyon yapılırsa trigger onu reddetmez.
- **Oda tipi isteğe bağlı:** `p_oda_tipi_id` varsayılan olarak `NULL`'dır. `NULL` gelirse `p_oda_tipi_id IS NULL` doğru olur ve tip filtresi uygulanmaz.
- **Bakımdaki odalar çıkmaz.** Odanın bugünkü "dolu" veya "temizlikte" durumuna ise bakılmaz, çünkü arama ileri bir tarih için yapılır. Bugün dolu olan oda haftaya boş olabilir; bunu rezervasyon tarihleri belirler.
- **Backend'de kullanımı:** `GET /api/oda/bos?giris=...&cikis=...&odaTipiId=...` ucu, `src/utils/sqlCagir.ts` içindeki `fonksiyonCagir` yardımcısıyla bu fonksiyonu çağırır.

**Örnek:** `SELECT * FROM bos_odalar('2026-12-08', '2026-12-10');`

20 odadan 17'si listelendi. 104, 201 ve 502 numaralı odalarda bu tarihlerle çakışan rezervasyon olduğu için listede yok.
```
 oda_id | oda_numarasi | kat |   oda_tipi   | kapasite | temel_fiyat
--------+--------------+-----+--------------+----------+-------------
      1 | 101          |   1 | Tek Kişilik  |        1 |     1500.00
      2 | 102          |   1 | Çift Kişilik |        2 |     2200.00
      3 | 103          |   1 | Aile         |        4 |     3200.00
      6 | 202          |   2 | Çift Kişilik |        2 |     2200.00
    ...
     20 | 504          |   5 | Suit         |        2 |     5000.00
(17 satır)
```

Sadece Suit odalar: `SELECT * FROM bos_odalar('2026-12-08', '2026-12-10', 4);`
```
 oda_id | oda_numarasi | kat | oda_tipi | kapasite | temel_fiyat
--------+--------------+-----+----------+----------+-------------
      8 | 204          |   2 | Suit     |        2 |     5000.00
     12 | 304          |   3 | Suit     |        2 |     5000.00
     16 | 404          |   4 | Suit     |        2 |     5000.00
     20 | 504          |   5 | Suit     |        2 |     5000.00
(4 satır)
```

## 3. Prosedür 3: aylık doluluk ve gelir raporu

**Dosya:** `sql/prosedur_aylik_rapor.sql`

**Ne işe yarar?** Yıl ve ay verilince o ay için toplam oda sayısını, aydaki gün sayısını, dolu geçen gece sayısını, doluluk oranını (%) ve geliri tek satır olarak döndürür. Yöneticinin "Aylık rapor" sayfası ve grafiği bu fonksiyonu kullanır.

```sql
CREATE FUNCTION aylik_rapor(p_yil INT, p_ay INT)
RETURNS TABLE (toplam_oda INT, gun_sayisi INT, dolu_gece INT, doluluk_orani NUMERIC, gelir NUMERIC)
AS $$
DECLARE
    v_ay_basi DATE := make_date(p_yil, p_ay, 1);
    v_ay_sonu DATE := (make_date(p_yil, p_ay, 1) + INTERVAL '1 month')::DATE;
    v_toplam_oda INT;
    v_gun_sayisi INT;
    v_dolu_gece INT;
    v_gelir NUMERIC;
BEGIN
    SELECT COUNT(*) INTO v_toplam_oda FROM oda;

    v_gun_sayisi := v_ay_sonu - v_ay_basi;

    -- Ay sınırını aşan rezervasyonların sadece bu aya düşen geceleri sayılır
    SELECT COALESCE(SUM(LEAST(r.cikis_tarihi, v_ay_sonu) - GREATEST(r.giris_tarihi, v_ay_basi)), 0)
    INTO v_dolu_gece
    FROM rezervasyon r
    WHERE r.durum <> 'iptal'
    AND r.giris_tarihi < v_ay_sonu
    AND r.cikis_tarihi > v_ay_basi;

    SELECT COALESCE(SUM(od.tutar), 0)
    INTO v_gelir
    FROM odeme od
    WHERE od.tarih >= v_ay_basi
    AND od.tarih < v_ay_sonu;

    RETURN QUERY SELECT
        v_toplam_oda,
        v_gun_sayisi,
        v_dolu_gece,
        ROUND(100.0 * v_dolu_gece / NULLIF(v_toplam_oda * v_gun_sayisi, 0), 2),
        v_gelir;
END;
$$ LANGUAGE plpgsql;
```

**Önemli ayrıntılar:**
- **Formül:** Doluluk oranı = dolu gece / (oda sayısı × aydaki gün sayısı) × 100. Örneğin 20 oda ve 30 günlük bir ayda en fazla 600 gece satılabilir.
- **Ay sınırı:** Ayın sonu, bir sonraki ayın 1'i olarak hesaplanır. Böylece Şubat'ın 28 veya 29 gün çekmesi, ayların 30 veya 31 gün olması kendiliğinden doğru çıkar.
- **Ayı aşan rezervasyonlar:** 28 Eylül – 3 Ekim arası bir rezervasyon için `LEAST` ve `GREATEST` tarihleri ayın içine kırpar. Bu kayıttan Eylül'e 3 gece, Ekim'e 2 gece yazılır; aynı gece iki kez sayılmaz.
- **Sıfıra bölme:** Hiç oda yoksa `NULLIF` paydayı `NULL` yapar ve fonksiyon hata vermek yerine boş oran döndürür. `COALESCE` de hiç kayıt olmayan ayda toplamların `NULL` yerine 0 çıkmasını sağlar.
- **Gelir:** Gelir, ödeme tablosundaki tutarların ödeme tarihine göre toplamıdır, yani o ay gerçekten tahsil edilen paradır.
- **Neden plpgsql?** Ara sonuçları (`v_dolu_gece`, `v_gelir`) değişkenlerde tutup son satırda birleştirmek için `LANGUAGE plpgsql` kullanıldı. Prosedür 1 tek bir sorgu olduğu için orada düz `LANGUAGE sql` yeterliydi.
- **Bilinen sınırlar:** Toplam oda sayısı bugünkü oda sayısıdır; geçmişte eklenen veya bakımda olan odalar ayrıca hesaba katılmaz. Doluluk, iptal edilmemiş rezervasyonlara göre hesaplanır, yani "satılan gece" sayısıdır.
- **Backend'de kullanımı:** `GET /api/rapor/aylik?yil=2026&ay=9` (sadece yönetici).

**Örnek:**
```
SELECT * FROM aylik_rapor(2026, 9);   -- Eylül 2026
 toplam_oda | gun_sayisi | dolu_gece | doluluk_orani |   gelir
------------+------------+-----------+---------------+-----------
         20 |         30 |       198 |         33.00 | 122732.00

SELECT * FROM aylik_rapor(2026, 10);  -- Ekim 2026
 toplam_oda | gun_sayisi | dolu_gece | doluluk_orani |  gelir
------------+------------+-----------+---------------+----------
         20 |         31 |       214 |         34.52 | 92601.00

SELECT * FROM aylik_rapor(2027, 1);   -- Hiç kaydı olmayan ay
 toplam_oda | gun_sayisi | dolu_gece | doluluk_orani | gelir
------------+------------+-----------+---------------+-------
         20 |         31 |         0 |          0.00 |     0
```

Kontrol: Eylül'de 20 × 30 = 600 gece satılabilir, 198 / 600 = %33,00. Ekim'de 20 × 31 = 620 gece, 214 / 620 = %34,52.

## 4. View 2: oda durumu ve son temizlik

**Dosya:** `sql/view_oda_durumu.sql`

**Ne işe yarar?** Her odanın numarasını, katını, tipini, şu anki durumunu (boş, dolu, temizlikte, bakımda) ve en son ne zaman temizlendiğini tek listede gösterir. Resepsiyon ve yöneticinin "Oda durumu" sayfası bu view'ı okur.

```sql
CREATE VIEW vw_oda_durumu AS
SELECT
    o.id AS oda_id,
    o.oda_numarasi,
    o.kat,
    ot.ad AS oda_tipi,
    o.durum,
    t.son_temizlik
FROM oda o
JOIN oda_tipi ot ON o.oda_tipi_id = ot.id
LEFT JOIN (
    SELECT oda_id, MAX(temizlik_tarihi) AS son_temizlik
    FROM temizlik_kaydi
    GROUP BY oda_id
) t ON t.oda_id = o.id;
```

**Önemli ayrıntılar:**
- **View nedir?** Kaydedilmiş bir `SELECT` sorgusudur. Veri kopyalanmaz; view her okunduğunda sorgu yeniden çalışır, bu yüzden sonuç her zaman günceldir.
- **Son temizlik:** Alt sorgu, temizlik kayıtlarını odaya göre gruplayıp her odanın en büyük (en yeni) temizlik tarihini alır. Böylece her oda listede bir kez görünür.
- **LEFT JOIN:** Hiç temizlenmemiş odalar da listede kalsın diye kullanıldı. Bu odalarda `son_temizlik` boş (`NULL`) görünür. Normal `JOIN` kullanılsaydı bu odalar listeden düşerdi.
- **Durum bilgisi nereden gelir?** `oda.durum` sütununu arkadaşın yazdığı Trigger 2 günceller: check-in'de "dolu", check-out'ta "temizlikte". View bu güncel değeri gösterir.
- **Backend'de kullanımı:** `GET /api/rapor/oda-durumu` ucu, `src/utils/sqlCagir.ts` içindeki `viewOku` yardımcısıyla view'ı okur.

**Örnek:** `SELECT * FROM vw_oda_durumu ORDER BY oda_numarasi LIMIT 8;`
```
 oda_id | oda_numarasi | kat |   oda_tipi   | durum |    son_temizlik
--------+--------------+-----+--------------+-------+---------------------
      1 | 101          |   1 | Tek Kişilik  | dolu  | 2026-10-08 00:00:00
      2 | 102          |   1 | Çift Kişilik | dolu  | 2026-10-19 00:00:00
      3 | 103          |   1 | Aile         | dolu  | 2026-11-14 00:00:00
      4 | 104          |   1 | Suit         | dolu  | 2026-11-21 00:00:00
      5 | 201          |   2 | Tek Kişilik  | dolu  | 2026-11-27 00:00:00
      6 | 202          |   2 | Çift Kişilik | dolu  | 2026-10-11 00:00:00
      7 | 203          |   2 | Aile         | bos   |
      8 | 204          |   2 | Suit         | bos   |
```

203 ve 204 numaralı odaların hiç temizlik kaydı yok. LEFT JOIN sayesinde listede kaldılar, son temizlik alanları boş.

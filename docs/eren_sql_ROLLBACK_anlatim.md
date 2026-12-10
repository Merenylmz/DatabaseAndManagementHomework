## Veritabanı Nesneleri ve Transaction Yönetimi

### 1. Trigger 2: Oda Durumu Otomatik Güncelleme (`trg_konaklama_oda_durumu`)
**Ne İşe Yarar?**
`konaklama` tablosuna yeni bir check-in kaydı eklendiğinde (`INSERT`) ilgili odanın durumunu otomatik olarak `dolu` yapar. Konaklama kaydı güncellenip `gerceklesen_cikis` alanı ilk kez doldurulduğunda (`UPDATE`) ise odanın durumunu otomatik olarak `temizlikte` durumuna çeker. Böylece oda durumu uygulama katmanından bağımsız olarak veritabanı düzeyinde tutarlı kalır.

**SQL Kodu:**
```sql
CREATE OR REPLACE FUNCTION fn_oda_durumu_guncelle()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE oda
        SET durum = 'dolu'
        WHERE id = (SELECT oda_id FROM rezervasyon WHERE id = NEW.rezervasyon_id);
    ELSIF TG_OP = 'UPDATE' AND NEW.gerceklesen_cikis IS NOT NULL AND OLD.gerceklesen_cikis IS NULL THEN
        UPDATE oda
        SET durum = 'temizlikte'
        WHERE id = (SELECT oda_id FROM rezervasyon WHERE id = NEW.rezervasyon_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_konaklama_oda_durumu ON konaklama;
CREATE TRIGGER trg_konaklama_oda_durumu
AFTER INSERT OR UPDATE ON konaklama
FOR EACH ROW
EXECUTE FUNCTION fn_oda_durumu_guncelle();
```

### 2. Trigger 3: İşlem Geçmişi Loglama (`trg_rezervasyon_log` ve `trg_odeme_log`)
**Ne İşe Yarar?**
Sistemdeki kritik tablolar olan `rezervasyon` ve `odeme` üzerinde gerçekleşen tüm `INSERT`, `UPDATE` ve `DELETE` işlemlerini yakalar. Etkilenen tablonun adını, işlem türünü, önceki satır verisini (`eski_veri`) ve yeni satır verisini (`yeni_veri`) JSON formatında `islem_log` tablosuna kaydeder. Yönetici ekranındaki "İşlem Geçmişi" sayfası bu logları okur.

**SQL Kodu:**
```sql
CREATE OR REPLACE FUNCTION fn_islem_logla()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO islem_log (tablo_adi, islem_turu, eski_veri, yeni_veri)
        VALUES (TG_TABLE_NAME, 'INSERT', NULL, row_to_json(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO islem_log (tablo_adi, islem_turu, eski_veri, yeni_veri)
        VALUES (TG_TABLE_NAME, 'UPDATE', row_to_json(OLD), row_to_json(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO islem_log (tablo_adi, islem_turu, eski_veri, yeni_veri)
        VALUES (TG_TABLE_NAME, 'DELETE', row_to_json(OLD), NULL);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_rezervasyon_log ON rezervasyon;
CREATE TRIGGER trg_rezervasyon_log
AFTER INSERT OR UPDATE OR DELETE ON rezervasyon
FOR EACH ROW
EXECUTE FUNCTION fn_islem_logla();

DROP TRIGGER IF EXISTS trg_odeme_log ON odeme;
CREATE TRIGGER trg_odeme_log
AFTER INSERT OR UPDATE OR DELETE ON odeme
FOR EACH ROW
EXECUTE FUNCTION fn_islem_logla();
```

![Trigger2 SS](./ScreenShots/tg2.png)

### 3. Prosedür 2: Konaklama Toplam Tutar Hesaplama (`fn_konaklama_toplam_tutar`)
**Ne İşe Yarar?**
Verilen `p_konaklama_id` için konaklamanın giriş tarihinden çıkış tarihine kadar olan her geceyi `generate_series` ile üretir. Her gece için `sezon_fiyati` tablosundan geçerli sezon fiyatını arar; o tarih için sezon tanımlı değilse `LEFT JOIN` ve `COALESCE(sf.gecelik_fiyat, ot.temel_fiyat)` sayesinde oda tipinin temel fiyatını baz alır. Ardından `konaklama_hizmeti` tablosundaki ek hizmet tutarlarını (`fiyat * adet`) ekleyerek toplam faturayı döndürür.

**SQL Kodu:**
```sql
DROP FUNCTION IF EXISTS fn_konaklama_toplam_tutar;

CREATE OR REPLACE FUNCTION fn_konaklama_toplam_tutar(p_konaklama_id INT)
RETURNS DECIMAL AS $$
DECLARE
    v_oda_tutari DECIMAL(10,2) := 0;
    v_ek_hizmet_tutari DECIMAL(10,2) := 0;
    v_toplam DECIMAL(10,2) := 0;
BEGIN
    SELECT COALESCE(SUM(COALESCE(sf.gecelik_fiyat, ot.temel_fiyat)), 0)
    INTO v_oda_tutari
    FROM konaklama k
    JOIN rezervasyon r ON k.rezervasyon_id = r.id
    JOIN oda o ON r.oda_id = o.id
    JOIN oda_tipi ot ON o.oda_tipi_id = ot.id
    CROSS JOIN generate_series(
        k.gerceklesen_giris::DATE,
        COALESCE(k.gerceklesen_cikis::DATE, CURRENT_DATE) - INTERVAL '1 day',
        '1 day'::interval
    ) AS stay_date
    LEFT JOIN sezon_fiyati sf
        ON sf.oda_tipi_id = o.oda_tipi_id
        AND stay_date >= sf.baslangic_tarihi
        AND stay_date <= sf.bitis_tarihi
    WHERE k.id = p_konaklama_id;

    SELECT COALESCE(SUM(eh.fiyat * kh.adet), 0)
    INTO v_ek_hizmet_tutari
    FROM konaklama_hizmeti kh
    JOIN ek_hizmet eh ON kh.ek_hizmet_id = eh.id
    WHERE kh.konaklama_id = p_konaklama_id;

    v_toplam := v_oda_tutari + v_ek_hizmet_tutari;
    RETURN v_toplam;
END;
$$ LANGUAGE plpgsql;
```

![Prosedür 2 SS](./ScreenShots/pcd2.png)

### 4. View 1: Bugünkü Giriş ve Çıkış Hareketleri (`vw_bugunku_hareketler`)
**Ne İşe Yarar?**
Resepsiyon paneli için gün içinde (`CURRENT_DATE`) giriş yapacak veya çıkış yapacak aktif (iptal edilmemiş) rezervasyonları tek sorguda misafir adı, oda numarası ve hareket türü (`Giriş Yapacak` / `Çıkış Yapacak`) ile birlikte listeler.

**SQL Kodu:**
```sql
DROP VIEW IF EXISTS vw_bugunku_hareketler;

CREATE VIEW vw_bugunku_hareketler AS
SELECT
    r.id AS rezervasyon_id,
    m.ad || ' ' || m.soyad AS misafir_ad_soyad,
    o.oda_numarasi,
    r.giris_tarihi,
    r.cikis_tarihi,
    CASE
        WHEN r.giris_tarihi = CURRENT_DATE THEN 'Giriş Yapacak'
        WHEN r.cikis_tarihi = CURRENT_DATE THEN 'Çıkış Yapacak'
    END AS islem_turu
FROM rezervasyon r
JOIN misafir m ON r.misafir_id = m.id
JOIN oda o ON r.oda_id = o.id
WHERE (r.giris_tarihi = CURRENT_DATE OR r.cikis_tarihi = CURRENT_DATE)
  AND r.durum <> 'iptal';
```

![View1 SS](./ScreenShots/vw1.png)

### 5. ROLLBACK Testi ve Sonuçları
**Ne İşe Yarar?**
Veritabanında birden fazla adımdan oluşan kritik işlemlerde (örneğin check-out ve ödeme süreci) herhangi bir adımda hata oluştuğunda verinin yarıda kalıp bozulmasını önlemek için **Transaction (Atomiklik)** yönetimi kullanılır. `BEGIN` ile başlatılan bir işlem bloğu `COMMIT` ile onaylanmadığı sürece yapılan değişiklikler kalıcı hâle gelmez; hata durumunda `ROLLBACK` çalıştırılarak tüm değişiklikler geri alınır ve tablo işlem öncesi tutarlı hâline döner.

**Uygulanan Adımlar:**
1. **İşlem Öncesi Durumun Kontrolü (Ekran Görüntüsü 1):** `konaklama` tablosunda `id = 1` olan kaydın mevcut `gerceklesen_cikis` değeri sorgulanarak başlangıç durumu kaydedilir.
2. **Transaction Başlatma ve Güncelleme:** `BEGIN;` komutuyla yeni bir transaction bloğu açılır ve `UPDATE` sorgusuyla `id = 1` olan konaklamanın `gerceklesen_cikis` alanı `NOW()` değeriyle geçici olarak güncellenir.
3. **Hata Senaryosu ve Geri Alma (`ROLLBACK`):** Check-out sırasında geçersiz ödeme türü, negatif tutar veya beklenmedik bir hata oluştuğu senaryo simüle edilerek `ROLLBACK;` çalıştırılır. Böylece transaction içinde yapılan `UPDATE` işlemi iptal edilir.
4. **Geri Alma Sonrası Doğrulama (Ekran Görüntüsü 2):** Aynı `SELECT` sorgusu tekrar çalıştırıldığında `gerceklesen_cikis` alanının işlem öncesi ilk hâliyle birebir aynı kaldığı, yani veritabanında kalıcı bir değişiklik oluşmadığı doğrulanır.

**SQL Kodu:**
```sql
-- 1. İşlem öncesi durumu gör (ekran görüntüsü 1)
SELECT id, gerceklesen_cikis FROM konaklama WHERE id = 1;

-- 2. Transaction başlat ve çıkışı güncelle
BEGIN;

UPDATE konaklama SET gerceklesen_cikis = NOW() WHERE id = 1;

-- 3. Bilerek geçersiz ödeme türü / negatif tutar veya hata oluşturup işlemi geri al
ROLLBACK;

-- 4. Geri alma sonrası verinin hiç değişmediğini doğrula (ekran görüntüsü 2)
SELECT id, gerceklesen_cikis FROM konaklama WHERE id = 1;
```

**İlk Durum**
![RB1 SS](./ScreenShots/RB1.png)

**Sonraki Durum**
![RB2 SS](./ScreenShots/RB2.png)

-- İndeks ölçümünün üçüncü adımı: rezervasyon sayısını 100.200'e çıkarır.
-- Önce sql/test_buyuk_veri.sql çalıştırılmış olmalı (10.200 satır). Bu dosya aynı formülle kalan 90.000 satırı ekler.
-- Sadece deneme veritabanında çalıştırın. Daha önce çalıştırıldıysa tekrar eklemez.
INSERT INTO rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum)
SELECT
    (n * 7) % 50 + 1,
    n % 20 + 1,
    DATE '2028-01-01' + (n / 20) * 4,
    DATE '2028-01-01' + (n / 20) * 4 + 3,
    n % 3 + 1,
    CASE WHEN n % 10 = 0 THEN 'iptal' ELSE 'onayli' END::rezervasyon_durumu
FROM generate_series(10000, 99999) AS n
WHERE EXISTS (SELECT 1 FROM rezervasyon WHERE giris_tarihi >= DATE '2028-01-01')
AND NOT EXISTS (SELECT 1 FROM rezervasyon WHERE giris_tarihi >= DATE '2034-01-01');

ANALYZE rezervasyon;

SELECT count(*) AS toplam_rezervasyon FROM rezervasyon;

-- Trigger 1 her eklemede çakışma sorgusu çalıştırır. Bu dosya 2.000 rezervasyon eklemenin süresini
-- önce indekslerle, sonra indeksler silinmiş hâlde ölçer. İkisi de ROLLBACK ile geri alınır, veri değişmez.
-- Çalıştırmak için: psql'de \i sql/test_indeks_ekleme.sql

\timing on

-- İndeksli
BEGIN;
INSERT INTO rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum)
SELECT (n * 7) % 50 + 1, n % 20 + 1, DATE '2028-01-01' + (n / 20) * 4, DATE '2028-01-01' + (n / 20) * 4 + 3, 1, 'onayli'
FROM generate_series(100000, 101999) AS n;
ROLLBACK;

-- İndekssiz
BEGIN;
DROP INDEX idx_rezervasyon_oda_tarih, idx_rezervasyon_giris, idx_rezervasyon_cikis, idx_rezervasyon_misafir;
INSERT INTO rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum)
SELECT (n * 7) % 50 + 1, n % 20 + 1, DATE '2028-01-01' + (n / 20) * 4, DATE '2028-01-01' + (n / 20) * 4 + 3, 1, 'onayli'
FROM generate_series(100000, 101999) AS n;
ROLLBACK;

\timing off

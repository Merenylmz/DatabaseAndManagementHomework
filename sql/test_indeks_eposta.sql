-- Misafir e-postası indeksinin etkisini ölçer (idx_misafir_e_posta).
-- 100.000 geçici misafir eklenir, aynı sorgu indeksli ve indekssiz çalışır.
-- Hepsi tek transaction içinde ve sonda ROLLBACK edilir, veritabanında iz kalmaz.
-- Tekrar ölçmeden önce VACUUM FULL misafir; çalıştırılmalı, yoksa geri alınan satırlar tam taramayı yavaşlatır.
-- Çalıştırmak için: psql'de \i sql/test_indeks_eposta.sql

BEGIN;

INSERT INTO misafir (ad, soyad, kimlik_no, e_posta)
SELECT 'Test', 'Misafir', 'OLCUM' || i, 'olcum' || i || '@ornek.com'
FROM generate_series(1, 100000) AS i;
ANALYZE misafir;

-- İndeksli
EXPLAIN ANALYZE SELECT * FROM misafir WHERE e_posta = 'olcum50000@ornek.com';

-- İndekssiz
DROP INDEX idx_misafir_e_posta;
EXPLAIN ANALYZE SELECT * FROM misafir WHERE e_posta = 'olcum50000@ornek.com';

ROLLBACK;

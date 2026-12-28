DROP VIEW IF EXISTS vw_bugunku_hareketler;

-- Bugün yapılacak işler: check-in bekleyen gelişler ve check-out bekleyen ayrılışlar.
-- İşlemi yapılmış satır listeden düşer. konaklama_id, check-out formunu doldurmak için.
CREATE VIEW vw_bugunku_hareketler AS
SELECT 
    r.id AS rezervasyon_id,
    k.id AS konaklama_id,
    m.ad || ' ' || m.soyad AS misafir_ad_soyad,
    o.oda_numarasi,
    r.giris_tarihi,
    r.cikis_tarihi,
    CASE 
        WHEN k.id IS NULL THEN 'Giriş Yapacak'
        ELSE 'Çıkış Yapacak'
    END AS islem_turu
FROM rezervasyon r
JOIN misafir m ON r.misafir_id = m.id
JOIN oda o ON r.oda_id = o.id
LEFT JOIN konaklama k ON k.rezervasyon_id = r.id
WHERE r.durum = 'onayli'
  AND (
        (r.giris_tarihi <= CURRENT_DATE AND r.cikis_tarihi > CURRENT_DATE AND k.id IS NULL)
     OR (r.cikis_tarihi <= CURRENT_DATE AND k.id IS NOT NULL AND k.gerceklesen_cikis IS NULL)
  );

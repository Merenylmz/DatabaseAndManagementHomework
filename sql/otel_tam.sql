-- Otel Rezervasyon Sistemi: tüm veritabanı tek dosyada.
-- Bu dosya sql/birlestir.ts ile otomatik oluşturulur, elle düzenlemeyin.
-- Kullanım (boş bir veritabanında): psql -d otel_db -f sql/otel_tam.sql
-- Hepsi tek transaction içinde: bir hata çıkarsa hiçbir şey kaydedilmez.

BEGIN;

-- 1. BÖLÜM: TABLOLAR (Prisma migration'ları)

-- Kaynak: prisma/migrations/20261023120741_ilk_tablolar/migration.sql
-- CreateEnum
CREATE TYPE "oda_durumu" AS ENUM ('bos', 'dolu', 'temizlikte', 'bakimda');

-- CreateEnum
CREATE TYPE "kullanici_rol" AS ENUM ('misafir', 'resepsiyon', 'yonetici');

-- CreateEnum
CREATE TYPE "rezervasyon_durumu" AS ENUM ('beklemede', 'onayli', 'iptal', 'tamamlandi');

-- CreateEnum
CREATE TYPE "odeme_turu" AS ENUM ('nakit', 'kredi_karti', 'havale');

-- CreateTable
CREATE TABLE "oda_tipi" (
    "id" SERIAL NOT NULL,
    "ad" VARCHAR(50) NOT NULL,
    "kapasite" INTEGER NOT NULL,
    "aciklama" TEXT,
    "temel_fiyat" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "oda_tipi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oda" (
    "id" SERIAL NOT NULL,
    "oda_numarasi" VARCHAR(10) NOT NULL,
    "kat" INTEGER NOT NULL,
    "durum" "oda_durumu" DEFAULT 'bos',
    "oda_tipi_id" INTEGER NOT NULL,

    CONSTRAINT "oda_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sezon_fiyati" (
    "id" SERIAL NOT NULL,
    "oda_tipi_id" INTEGER NOT NULL,
    "baslangic_tarihi" DATE NOT NULL,
    "bitis_tarihi" DATE NOT NULL,
    "gecelik_fiyat" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "sezon_fiyati_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "misafir" (
    "id" SERIAL NOT NULL,
    "ad" VARCHAR(50) NOT NULL,
    "soyad" VARCHAR(50) NOT NULL,
    "kimlik_no" VARCHAR(20) NOT NULL,
    "telefon" VARCHAR(20),
    "e_posta" VARCHAR(100),
    "dogum_tarihi" DATE,

    CONSTRAINT "misafir_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personel" (
    "id" SERIAL NOT NULL,
    "ad" VARCHAR(50) NOT NULL,
    "soyad" VARCHAR(50) NOT NULL,
    "gorev" VARCHAR(50) NOT NULL,
    "ise_giris_tarihi" DATE,

    CONSTRAINT "personel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "kullanici" (
    "id" SERIAL NOT NULL,
    "kullanici_adi" VARCHAR(50) NOT NULL,
    "sifre_hash" VARCHAR(255) NOT NULL,
    "rol" "kullanici_rol" NOT NULL,
    "misafir_id" INTEGER,
    "personel_id" INTEGER,

    CONSTRAINT "kullanici_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rezervasyon" (
    "id" SERIAL NOT NULL,
    "misafir_id" INTEGER NOT NULL,
    "oda_id" INTEGER NOT NULL,
    "giris_tarihi" DATE NOT NULL,
    "cikis_tarihi" DATE NOT NULL,
    "kisi_sayisi" INTEGER NOT NULL,
    "durum" "rezervasyon_durumu" NOT NULL DEFAULT 'beklemede',
    "olusturma_tarihi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rezervasyon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "konaklama" (
    "id" SERIAL NOT NULL,
    "rezervasyon_id" INTEGER NOT NULL,
    "personel_id" INTEGER NOT NULL,
    "gerceklesen_giris" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gerceklesen_cikis" TIMESTAMP(3),

    CONSTRAINT "konaklama_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ek_hizmet" (
    "id" SERIAL NOT NULL,
    "ad" TEXT NOT NULL,
    "fiyat" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "ek_hizmet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "islem_log" (
    "id" SERIAL NOT NULL,
    "tablo_adi" TEXT NOT NULL,
    "islem_turu" TEXT NOT NULL,
    "eski_veri" JSONB,
    "yeni_veri" JSONB,
    "zaman" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "islem_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "odeme" (
    "id" SERIAL NOT NULL,
    "konaklama_id" INTEGER NOT NULL,
    "tutar" DECIMAL(10,2) NOT NULL,
    "odeme_turu" "odeme_turu" NOT NULL,
    "tarih" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "odeme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "konaklama_hizmeti" (
    "id" SERIAL NOT NULL,
    "konaklama_id" INTEGER,
    "ek_hizmet_id" INTEGER,
    "adet" INTEGER,
    "zaman" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "konaklama_hizmeti_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "temizlik_kaydi" (
    "id" SERIAL NOT NULL,
    "oda_id" INTEGER NOT NULL,
    "personel_id" INTEGER NOT NULL,
    "temizlik_tarihi" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "durum" TEXT NOT NULL,

    CONSTRAINT "temizlik_kaydi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "oda_oda_numarasi_key" ON "oda"("oda_numarasi");

-- CreateIndex
CREATE UNIQUE INDEX "misafir_kimlik_no_key" ON "misafir"("kimlik_no");

-- CreateIndex
CREATE UNIQUE INDEX "kullanici_kullanici_adi_key" ON "kullanici"("kullanici_adi");

-- CreateIndex
CREATE UNIQUE INDEX "kullanici_misafir_id_key" ON "kullanici"("misafir_id");

-- CreateIndex
CREATE UNIQUE INDEX "kullanici_personel_id_key" ON "kullanici"("personel_id");

-- AddForeignKey
ALTER TABLE "oda" ADD CONSTRAINT "oda_oda_tipi_id_fkey" FOREIGN KEY ("oda_tipi_id") REFERENCES "oda_tipi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sezon_fiyati" ADD CONSTRAINT "sezon_fiyati_oda_tipi_id_fkey" FOREIGN KEY ("oda_tipi_id") REFERENCES "oda_tipi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kullanici" ADD CONSTRAINT "kullanici_misafir_id_fkey" FOREIGN KEY ("misafir_id") REFERENCES "misafir"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kullanici" ADD CONSTRAINT "kullanici_personel_id_fkey" FOREIGN KEY ("personel_id") REFERENCES "personel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_misafir_id_fkey" FOREIGN KEY ("misafir_id") REFERENCES "misafir"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rezervasyon" ADD CONSTRAINT "rezervasyon_oda_id_fkey" FOREIGN KEY ("oda_id") REFERENCES "oda"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "konaklama" ADD CONSTRAINT "konaklama_rezervasyon_id_fkey" FOREIGN KEY ("rezervasyon_id") REFERENCES "rezervasyon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "konaklama" ADD CONSTRAINT "konaklama_personel_id_fkey" FOREIGN KEY ("personel_id") REFERENCES "personel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "odeme" ADD CONSTRAINT "odeme_konaklama_id_fkey" FOREIGN KEY ("konaklama_id") REFERENCES "konaklama"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "konaklama_hizmeti" ADD CONSTRAINT "konaklama_hizmeti_konaklama_id_fkey" FOREIGN KEY ("konaklama_id") REFERENCES "konaklama"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "konaklama_hizmeti" ADD CONSTRAINT "konaklama_hizmeti_ek_hizmet_id_fkey" FOREIGN KEY ("ek_hizmet_id") REFERENCES "ek_hizmet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temizlik_kaydi" ADD CONSTRAINT "temizlik_kaydi_oda_id_fkey" FOREIGN KEY ("oda_id") REFERENCES "oda"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temizlik_kaydi" ADD CONSTRAINT "temizlik_kaydi_personel_id_fkey" FOREIGN KEY ("personel_id") REFERENCES "personel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Kaynak: prisma/migrations/20261024053921_iliski_duzeltmeleri/migration.sql
/*
  Warnings:

  - Made the column `konaklama_id` on table `konaklama_hizmeti` required. This step will fail if there are existing NULL values in that column.
  - Made the column `ek_hizmet_id` on table `konaklama_hizmeti` required. This step will fail if there are existing NULL values in that column.
  - Made the column `adet` on table `konaklama_hizmeti` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "konaklama_hizmeti" DROP CONSTRAINT "konaklama_hizmeti_ek_hizmet_id_fkey";

-- DropForeignKey
ALTER TABLE "konaklama_hizmeti" DROP CONSTRAINT "konaklama_hizmeti_konaklama_id_fkey";

-- AlterTable
ALTER TABLE "konaklama_hizmeti" ALTER COLUMN "konaklama_id" SET NOT NULL,
ALTER COLUMN "ek_hizmet_id" SET NOT NULL,
ALTER COLUMN "adet" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "konaklama_hizmeti" ADD CONSTRAINT "konaklama_hizmeti_konaklama_id_fkey" FOREIGN KEY ("konaklama_id") REFERENCES "konaklama"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "konaklama_hizmeti" ADD CONSTRAINT "konaklama_hizmeti_ek_hizmet_id_fkey" FOREIGN KEY ("ek_hizmet_id") REFERENCES "ek_hizmet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Kaynak: prisma/migrations/20261024075125_check_kurallari_ekle/migration.sql
-- This is an empty migration.
ALTER TABLE "rezervasyon" ADD CONSTRAINT check_tarih CHECK (cikis_tarihi > giris_tarihi);
ALTER TABLE "ek_hizmet" ADD CONSTRAINT check_ek_hizmet_fiyat CHECK (fiyat > 0);
ALTER TABLE "oda_tipi" ADD CONSTRAINT check_oda_fiyat CHECK (temel_fiyat > 0);

-- Kaynak: prisma/migrations/20261025100329_trigger2_oda_durumu_sql/migration.sql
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

CREATE TRIGGER trg_konaklama_oda_durumu
AFTER INSERT OR UPDATE ON konaklama
FOR EACH ROW
EXECUTE FUNCTION fn_oda_durumu_guncelle();

-- Kaynak: prisma/migrations/20261025100350_trigger3_islem_log_sql/migration.sql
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

CREATE TRIGGER trg_rezervasyon_log
AFTER INSERT OR UPDATE OR DELETE ON rezervasyon
FOR EACH ROW
EXECUTE FUNCTION fn_islem_logla();

CREATE TRIGGER trg_odeme_log
AFTER INSERT OR UPDATE OR DELETE ON odeme
FOR EACH ROW
EXECUTE FUNCTION fn_islem_logla();

-- 2. BÖLÜM: CHECK KURALLARI, TRIGGER, PROSEDÜR, VIEW VE İNDEKSLER

-- Kaynak: sql/check_kurallari.sql
ALTER TABLE "rezervasyon" DROP CONSTRAINT IF EXISTS check_tarih;
ALTER TABLE "rezervasyon" ADD CONSTRAINT check_tarih CHECK (cikis_tarihi > giris_tarihi);
ALTER TABLE "ek_hizmet" DROP CONSTRAINT IF EXISTS check_ek_hizmet_fiyat;
ALTER TABLE "ek_hizmet" ADD CONSTRAINT check_ek_hizmet_fiyat CHECK (fiyat > 0);
ALTER TABLE "oda_tipi" DROP CONSTRAINT IF EXISTS check_oda_fiyat;
ALTER TABLE "oda_tipi" ADD CONSTRAINT check_oda_fiyat CHECK (temel_fiyat > 0);

-- Kaynak: sql/indeksler.sql
-- Rezervasyon aramalari
CREATE INDEX IF NOT EXISTS idx_rezervasyon_oda_tarih ON rezervasyon (oda_id, giris_tarihi, cikis_tarihi);
CREATE INDEX IF NOT EXISTS idx_rezervasyon_giris ON rezervasyon (giris_tarihi);
CREATE INDEX IF NOT EXISTS idx_rezervasyon_cikis ON rezervasyon (cikis_tarihi);
CREATE INDEX IF NOT EXISTS idx_rezervasyon_misafir ON rezervasyon (misafir_id);

-- Temizlik ve odeme
CREATE INDEX IF NOT EXISTS idx_temizlik_oda_tarih ON temizlik_kaydi (oda_id, temizlik_tarihi);
CREATE INDEX IF NOT EXISTS idx_odeme_tarih ON odeme (tarih);

-- Kaynak: sql/prosedur2_toplam_tutar.sql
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
    -- Aynı gün giriş-çıkış yapan misafir de en az 1 gece öder
    CROSS JOIN generate_series(
        k.gerceklesen_giris::DATE,
        GREATEST(COALESCE(k.gerceklesen_cikis::DATE, CURRENT_DATE), k.gerceklesen_giris::DATE + 1) - INTERVAL '1 day',
        '1 day'::interval
    ) AS stay_date
    LEFT JOIN sezon_fiyati sf ON sf.oda_tipi_id = o.oda_tipi_id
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

-- Kaynak: sql/prosedur_aylik_rapor.sql
DROP FUNCTION IF EXISTS aylik_rapor(INT, INT);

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

    -- Kontrol : Ay sınırını aşan rezervasyonların sadece bu aya düşen geceleri sayılır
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

-- Kaynak: sql/prosedur_bos_oda.sql
DROP FUNCTION IF EXISTS bos_odalar(DATE, DATE, INT);

CREATE FUNCTION bos_odalar(p_giris DATE,p_cikis DATE, p_oda_tipi_id INT DEFAULT NULL)
RETURNS TABLE (oda_id INT, oda_numarasi VARCHAR, kat INT, oda_tipi VARCHAR, kapasite  INT, temel_fiyat  NUMERIC)
AS $$
    SELECT o.id, o.oda_numarasi, o.kat, t.ad, t.kapasite, t.temel_fiyat
    FROM oda o
    JOIN  oda_tipi t ON t.id = o.oda_tipi_id
    WHERE (p_oda_tipi_id IS NULL OR o.oda_tipi_id = p_oda_tipi_id)
    AND o.durum IS DISTINCT FROM 'bakimda'
    AND NOT EXISTS (
        SELECT 1 FROM  rezervasyon r
        WHERE r.oda_id = o.id
        AND r.durum <> 'iptal'
        AND p_giris < r.cikis_tarihi
        AND p_cikis > r.giris_tarihi
    )
    ORDER BY o.oda_numarasi;
    $$ LANGUAGE sql;

-- Kaynak: sql/trigger2_oda_durumu.sql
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

-- Kaynak: sql/trigger3_islem_log.sql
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

-- Kaynak: sql/trigger_cakisma.sql
CREATE OR REPLACE FUNCTION rezervasyon_cakisma_kontrol() RETURNS trigger AS $$
BEGIN
    IF NEW.durum <> 'iptal' AND EXISTS (
        SELECT 1 FROM rezervasyon r
        WHERE r.oda_id = NEW.oda_id
        AND r.id  <> NEW.id
        AND r.durum <> 'iptal'
        AND NEW.giris_tarihi < r.cikis_tarihi
        AND NEW.cikis_tarihi > r.giris_tarihi
    ) THEN
    RAISE EXCEPTION 'Oda bu tarihlerde dolu';
    END IF;
    RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS trg_rezervasyon_cakisma  ON rezervasyon;
    CREATE TRIGGER trg_rezervasyon_cakisma
    BEFORE INSERT OR UPDATE ON rezervasyon
    FOR EACH ROW EXECUTE FUNCTION rezervasyon_cakisma_kontrol();

-- Kaynak: sql/view1_bugunku_hareketler.sql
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
        (r.giris_tarihi = CURRENT_DATE AND k.id IS NULL)
     OR (r.cikis_tarihi = CURRENT_DATE AND k.id IS NOT NULL AND k.gerceklesen_cikis IS NULL)
  );

-- Kaynak: sql/view_oda_durumu.sql
DROP VIEW IF EXISTS vw_oda_durumu;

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

--Odaların son temizlik kaydı

LEFT JOIN (
    SELECT oda_id, MAX(temizlik_tarihi) AS son_temizlik
    FROM temizlik_kaydi
    GROUP BY oda_id
) t ON t.oda_id = o.id;

COMMIT;

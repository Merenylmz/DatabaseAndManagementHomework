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

-- Kaynak: prisma/migrations/20261228210000_hizmet_fiyati_ve_kullanici_adi/migration.sql
ALTER TABLE "konaklama_hizmeti" ADD COLUMN "birim_fiyat" DECIMAL(10,2);

UPDATE "konaklama_hizmeti" kh SET "birim_fiyat" = eh."fiyat" FROM "ek_hizmet" eh WHERE eh."id" = kh."ek_hizmet_id";

ALTER TABLE "konaklama_hizmeti" ALTER COLUMN "birim_fiyat" SET NOT NULL;

ALTER TABLE "kullanici" ALTER COLUMN "kullanici_adi" SET DATA TYPE VARCHAR(100);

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

-- Misafiri e-postasıyla bulma
CREATE INDEX IF NOT EXISTS idx_misafir_e_posta ON misafir (e_posta);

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

    SELECT COALESCE(SUM(kh.birim_fiyat * kh.adet), 0)
    INTO v_ek_hizmet_tutari
    FROM konaklama_hizmeti kh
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
    IF TG_OP = 'INSERT' AND NEW.gerceklesen_cikis IS NULL THEN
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
    PERFORM 1 FROM oda WHERE id = NEW.oda_id FOR UPDATE;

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
        (r.giris_tarihi <= CURRENT_DATE AND r.cikis_tarihi > CURRENT_DATE AND k.id IS NULL)
     OR (r.cikis_tarihi <= CURRENT_DATE AND k.id IS NOT NULL AND k.gerceklesen_cikis IS NULL)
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

-- 3. BÖLÜM: ÖRNEK VERİ

-- Kaynak: sql/ornek_veri/ornek_veri.sql
-- Örnek veri: 20 oda, 50 misafir, 200 rezervasyon ve bunlara bağlı kayıtlar.
-- npm run db:seed ile üretilen verinin pg_dump çıktısıdır. Boş tablolara bir kez yüklenir.
-- islem_log için INSERT yoktur, o tabloyu yükleme sırasında Trigger 3 doldurur.
-- Bütün kullanıcıların şifresi: personel123

-- ek_hizmet
INSERT INTO ek_hizmet (id, ad, fiyat) VALUES
	(1, 'Sabah Kahvaltısı (Açık Büfe)', 250.00),
	(2, 'Oda Servisi (Sıcak İçecek)', 75.00),
	(3, 'Oda Servisi (Yemek)', 400.00),
	(4, 'Kuru Temizleme', 150.00),
	(5, 'Spa & Masaj (1 Saat)', 1200.00),
	(6, 'Havalimanı Transferi', 800.00),
	(7, 'Mini Bar (Tam Dolum)', 600.00),
	(8, 'Ekstra Yatak', 300.00);

-- misafir
INSERT INTO misafir (id, ad, soyad, kimlik_no, telefon, e_posta, dogum_tarihi) VALUES
	(1, 'Can', 'Çetin', '10000000001', '05550000001', 'misafir1@ornek.com', '1960-01-15'),
	(2, 'Hakan', 'Demir', '10000000002', '05550000002', 'misafir2@ornek.com', '1982-02-15'),
	(3, 'Ayşe', 'Korkmaz', '10000000003', '05550000003', 'misafir3@ornek.com', '1994-05-15'),
	(4, 'Kerem', 'Polat', '10000000004', '05550000004', 'misafir4@ornek.com', '1990-06-15'),
	(5, 'Burak', 'Demir', '10000000005', '05550000005', 'misafir5@ornek.com', '1997-06-15'),
	(6, 'Burak', 'Aydın', '10000000006', '05550000006', 'misafir6@ornek.com', '1975-01-15'),
	(7, 'Mehmet', 'Kaya', '10000000007', '05550000007', 'misafir7@ornek.com', '1974-09-15'),
	(8, 'Derya', 'Şahin', '10000000008', '05550000008', 'misafir8@ornek.com', '1961-08-15'),
	(9, 'Burak', 'Demir', '10000000009', '05550000009', 'misafir9@ornek.com', '1969-06-15'),
	(10, 'Fatma', 'Korkmaz', '10000000010', '05550000010', 'misafir10@ornek.com', '1982-06-15'),
	(11, 'Emre', 'Kaya', '10000000011', '05550000011', 'misafir11@ornek.com', '1997-06-15'),
	(12, 'Elif', 'Demir', '10000000012', '05550000012', 'misafir12@ornek.com', '1962-05-15'),
	(13, 'Ahmet', 'Özdemir', '10000000013', '05550000013', 'misafir13@ornek.com', '1983-02-15'),
	(14, 'Ece', 'Yıldız', '10000000014', '05550000014', 'misafir14@ornek.com', '1980-05-15'),
	(15, 'Zeynep', 'Öztürk', '10000000015', '05550000015', 'misafir15@ornek.com', '1973-04-15'),
	(16, 'Fatma', 'Çetin', '10000000016', '05550000016', 'misafir16@ornek.com', '2001-03-15'),
	(17, 'Selin', 'Arslan', '10000000017', '05550000017', 'misafir17@ornek.com', '1997-04-15'),
	(18, 'Deniz', 'Kurt', '10000000018', '05550000018', 'misafir18@ornek.com', '1971-01-15'),
	(19, 'Fatma', 'Çetin', '10000000019', '05550000019', 'misafir19@ornek.com', '1979-07-15'),
	(20, 'Can', 'Koç', '10000000020', '05550000020', 'misafir20@ornek.com', '2004-01-15'),
	(21, 'Zeynep', 'Aslan', '10000000021', '05550000021', 'misafir21@ornek.com', '1985-07-15'),
	(22, 'Derya', 'Korkmaz', '10000000022', '05550000022', 'misafir22@ornek.com', '1992-02-15'),
	(23, 'Selin', 'Özdemir', '10000000023', '05550000023', 'misafir23@ornek.com', '1976-02-15'),
	(24, 'Zeynep', 'Kılıç', '10000000024', '05550000024', 'misafir24@ornek.com', '1981-07-15'),
	(25, 'Zeynep', 'Özdemir', '10000000025', '05550000025', 'misafir25@ornek.com', '1970-02-15'),
	(26, 'Zeynep', 'Arslan', '10000000026', '05550000026', 'misafir26@ornek.com', '1984-09-15'),
	(27, 'Hakan', 'Çetin', '10000000027', '05550000027', 'misafir27@ornek.com', '1965-09-15'),
	(28, 'Burak', 'Erdoğan', '10000000028', '05550000028', 'misafir28@ornek.com', '1999-04-15'),
	(29, 'Derya', 'Korkmaz', '10000000029', '05550000029', 'misafir29@ornek.com', '1983-03-15'),
	(30, 'Ahmet', 'Çetin', '10000000030', '05550000030', 'misafir30@ornek.com', '1991-06-15'),
	(31, 'Ece', 'Polat', '10000000031', '05550000031', 'misafir31@ornek.com', '1978-03-15'),
	(32, 'Deniz', 'Öztürk', '10000000032', '05550000032', 'misafir32@ornek.com', '1980-06-15'),
	(33, 'Ahmet', 'Şahin', '10000000033', '05550000033', 'misafir33@ornek.com', '1994-07-15'),
	(34, 'Ece', 'Kurt', '10000000034', '05550000034', 'misafir34@ornek.com', '1993-04-15'),
	(35, 'Derya', 'Yıldız', '10000000035', '05550000035', 'misafir35@ornek.com', '1999-08-15'),
	(36, 'Ahmet', 'Kurt', '10000000036', '05550000036', 'misafir36@ornek.com', '1977-01-15'),
	(37, 'Kerem', 'Erdoğan', '10000000037', '05550000037', 'misafir37@ornek.com', '1968-05-15'),
	(38, 'Burak', 'Kaya', '10000000038', '05550000038', 'misafir38@ornek.com', '1985-09-15'),
	(39, 'Emre', 'Kara', '10000000039', '05550000039', 'misafir39@ornek.com', '1971-05-15'),
	(40, 'Fatma', 'Özdemir', '10000000040', '05550000040', 'misafir40@ornek.com', '1977-06-15'),
	(41, 'Can', 'Kara', '10000000041', '05550000041', 'misafir41@ornek.com', '1978-03-15'),
	(42, 'Ayşe', 'Arslan', '10000000042', '05550000042', 'misafir42@ornek.com', '1973-06-15'),
	(43, 'Ayşe', 'Demir', '10000000043', '05550000043', 'misafir43@ornek.com', '2004-07-15'),
	(44, 'Derya', 'Özdemir', '10000000044', '05550000044', 'misafir44@ornek.com', '1972-05-15'),
	(45, 'Kerem', 'Koç', '10000000045', '05550000045', 'misafir45@ornek.com', '1991-02-15'),
	(46, 'Elif', 'Kılıç', '10000000046', '05550000046', 'misafir46@ornek.com', '1981-05-15'),
	(47, 'Selin', 'Erdoğan', '10000000047', '05550000047', 'misafir47@ornek.com', '1982-07-15'),
	(48, 'Mehmet', 'Özdemir', '10000000048', '05550000048', 'misafir48@ornek.com', '1975-06-15'),
	(49, 'Kerem', 'Kaya', '10000000049', '05550000049', 'misafir49@ornek.com', '1984-06-15'),
	(50, 'Deniz', 'Özdemir', '10000000050', '05550000050', 'misafir50@ornek.com', '1992-04-15');

-- oda_tipi
INSERT INTO oda_tipi (id, ad, kapasite, aciklama, temel_fiyat) VALUES
	(1, 'Tek Kişilik', 1, 'Tek yataklı standart oda', 1500.00),
	(2, 'Çift Kişilik', 2, 'Çift kişilik yataklı oda', 2200.00),
	(3, 'Aile', 4, 'Bir çift ve iki tek yataklı geniş oda', 3200.00),
	(4, 'Suit', 2, 'Oturma alanı olan deniz manzaralı oda', 5000.00);

-- oda
INSERT INTO oda (id, oda_numarasi, kat, durum, oda_tipi_id) VALUES
	(7, '203', 2, 'bos', 3),
	(8, '204', 2, 'bos', 4),
	(9, '301', 3, 'bos', 1),
	(10, '302', 3, 'bos', 2),
	(11, '303', 3, 'bos', 3),
	(12, '304', 3, 'bos', 4),
	(13, '401', 4, 'bos', 1),
	(14, '402', 4, 'bos', 2),
	(15, '403', 4, 'bos', 3),
	(16, '404', 4, 'bos', 4),
	(17, '501', 5, 'bos', 1),
	(18, '502', 5, 'bos', 2),
	(19, '503', 5, 'bos', 3),
	(20, '504', 5, 'bos', 4),
	(1, '101', 1, 'bos', 1),
	(2, '102', 1, 'bos', 2),
	(3, '103', 1, 'bos', 3),
	(4, '104', 1, 'bos', 4),
	(5, '201', 2, 'bos', 1),
	(6, '202', 2, 'bos', 2);

-- personel
INSERT INTO personel (id, ad, soyad, gorev, ise_giris_tarihi) VALUES
	(1, 'Kemal', 'Ak', 'Resepsiyonist', '2026-12-23'),
	(2, 'Ali', 'Çetin', 'Temizlik Görevlisi', '2026-12-23'),
	(3, 'Hüseyin', 'Turan', 'Resepsiyonist', '2026-12-23'),
	(4, 'Ali', 'Yılmaz', 'Temizlik Görevlisi', '2026-12-23'),
	(5, 'Nur', 'Öz', 'Resepsiyonist', '2026-12-23'),
	(6, 'Hasan', 'Çetin', 'Temizlik Görevlisi', '2026-12-23'),
	(7, 'Hasan', 'Tekin', 'Resepsiyonist', '2026-12-23'),
	(8, 'Hüseyin', 'Öz', 'Temizlik Görevlisi', '2026-12-23'),
	(9, 'Nur', 'Er', 'Resepsiyonist', '2026-12-23'),
	(10, 'Hüseyin', 'Sönmez', 'Temizlik Görevlisi', '2026-12-23'),
	(11, 'Ayşe', 'Çetin', 'Resepsiyonist', '2026-12-23'),
	(12, 'Cem', 'Yılmaz', 'Temizlik Görevlisi', '2026-12-23'),
	(13, 'Esra', 'Yılmaz', 'Resepsiyonist', '2026-12-23'),
	(14, 'Hasan', 'Ak', 'Temizlik Görevlisi', '2026-12-23'),
	(15, 'Fatma', 'Tekin', 'Resepsiyonist', '2026-12-23'),
	(16, 'Hüseyin', 'Turan', 'Temizlik Görevlisi', '2026-12-23'),
	(17, 'Fatma', 'Öz', 'Resepsiyonist', '2026-12-23'),
	(18, 'Veli', 'Öz', 'Temizlik Görevlisi', '2026-12-23'),
	(19, 'Kemal', 'Koç', 'Resepsiyonist', '2026-12-23'),
	(20, 'Cem', 'Ak', 'Temizlik Görevlisi', '2026-12-23'),
	(21, 'Hasan', 'Turan', 'Resepsiyonist', '2026-12-23'),
	(22, 'Nur', 'Sönmez', 'Temizlik Görevlisi', '2026-12-23'),
	(23, 'Hüseyin', 'Koç', 'Resepsiyonist', '2026-12-23'),
	(24, 'Hüseyin', 'Tekin', 'Temizlik Görevlisi', '2026-12-23'),
	(25, 'Nur', 'Yılmaz', 'Resepsiyonist', '2026-12-23'),
	(26, 'Kemal', 'Öz', 'Temizlik Görevlisi', '2026-12-23'),
	(27, 'Ali', 'Tekin', 'Resepsiyonist', '2026-12-23'),
	(28, 'Hasan', 'Turan', 'Temizlik Görevlisi', '2026-12-23'),
	(29, 'Nur', 'Er', 'Resepsiyonist', '2026-12-23'),
	(30, 'Hasan', 'Gül', 'Temizlik Görevlisi', '2026-12-23'),
	(31, 'Ayşe', 'Yılmaz', 'Resepsiyonist', '2026-12-23'),
	(32, 'Esra', 'Sönmez', 'Temizlik Görevlisi', '2026-12-23'),
	(33, 'Esra', 'Ak', 'Resepsiyonist', '2026-12-23'),
	(34, 'Ayşe', 'Turan', 'Temizlik Görevlisi', '2026-12-23'),
	(35, 'Esra', 'Tekin', 'Resepsiyonist', '2026-12-23'),
	(36, 'Kemal', 'Yılmaz', 'Temizlik Görevlisi', '2026-12-23'),
	(37, 'Nur', 'Sönmez', 'Resepsiyonist', '2026-12-23'),
	(38, 'Veli', 'Koç', 'Temizlik Görevlisi', '2026-12-23'),
	(39, 'Ali', 'Sönmez', 'Resepsiyonist', '2026-12-23'),
	(40, 'Fatma', 'Çetin', 'Temizlik Görevlisi', '2026-12-23'),
	(41, 'Fatma', 'Sönmez', 'Resepsiyonist', '2026-12-23'),
	(42, 'Ali', 'Öz', 'Temizlik Görevlisi', '2026-12-23'),
	(43, 'Cem', 'Yılmaz', 'Resepsiyonist', '2026-12-23'),
	(44, 'Kemal', 'Koç', 'Temizlik Görevlisi', '2026-12-23'),
	(45, 'Veli', 'Ak', 'Resepsiyonist', '2026-12-23'),
	(46, 'Nur', 'Er', 'Temizlik Görevlisi', '2026-12-23'),
	(47, 'Ali', 'Turan', 'Resepsiyonist', '2026-12-23'),
	(48, 'Ayşe', 'Koç', 'Temizlik Görevlisi', '2026-12-23'),
	(49, 'Veli', 'Yılmaz', 'Resepsiyonist', '2026-12-23'),
	(50, 'Kemal', 'Öz', 'Temizlik Görevlisi', '2026-12-23'),
	(51, 'Hüseyin', 'Turan', 'Yönetici', '2026-12-23'),
	(52, 'Fatma', 'Yılmaz', 'Yönetici', '2026-12-23'),
	(53, 'Ayşe', 'Turan', 'Yönetici', '2026-12-23'),
	(54, 'Esra', 'Tekin', 'Yönetici', '2026-12-23'),
	(55, 'Veli', 'Tekin', 'Yönetici', '2026-12-23');

-- rezervasyon
INSERT INTO rezervasyon (id, misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum, olusturma_tarihi) VALUES
	(1, 1, 1, '2026-08-04', '2026-08-07', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(2, 2, 1, '2026-08-13', '2026-08-15', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(3, 3, 1, '2026-08-29', '2026-09-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(4, 4, 1, '2026-09-16', '2026-09-18', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(5, 5, 1, '2026-09-22', '2026-09-26', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(6, 6, 1, '2026-09-29', '2026-10-04', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(7, 7, 1, '2026-10-16', '2026-10-22', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(8, 8, 1, '2026-10-31', '2026-11-01', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(9, 9, 1, '2026-11-04', '2026-11-05', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(10, 10, 1, '2026-11-06', '2026-11-11', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(11, 11, 2, '2026-08-03', '2026-08-06', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(12, 12, 2, '2026-08-14', '2026-08-18', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(13, 13, 2, '2026-08-22', '2026-08-27', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(14, 14, 2, '2026-09-03', '2026-09-05', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(15, 15, 2, '2026-09-15', '2026-09-20', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(16, 16, 2, '2026-09-20', '2026-09-24', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(17, 17, 2, '2026-10-06', '2026-10-07', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(18, 18, 2, '2026-10-16', '2026-10-22', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(19, 19, 2, '2026-10-22', '2026-10-28', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(20, 20, 2, '2026-11-02', '2026-11-06', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(21, 21, 3, '2026-08-10', '2026-08-17', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(22, 22, 3, '2026-08-26', '2026-08-31', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(23, 23, 3, '2026-09-09', '2026-09-12', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(24, 24, 3, '2026-09-21', '2026-09-26', 3, 'iptal', '2026-12-23 15:39:53.359'),
	(25, 25, 3, '2026-10-06', '2026-10-10', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(26, 26, 3, '2026-10-10', '2026-10-12', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(27, 27, 3, '2026-10-25', '2026-10-29', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(28, 28, 3, '2026-11-05', '2026-11-11', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(29, 29, 3, '2026-11-25', '2026-11-26', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(30, 30, 3, '2026-12-06', '2026-12-11', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(31, 31, 4, '2026-08-15', '2026-08-20', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(32, 32, 4, '2026-08-27', '2026-09-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(33, 33, 4, '2026-09-07', '2026-09-10', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(34, 34, 4, '2026-09-24', '2026-09-28', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(35, 35, 4, '2026-10-09', '2026-10-16', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(36, 36, 4, '2026-10-29', '2026-10-30', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(37, 37, 4, '2026-11-12', '2026-11-13', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(38, 38, 4, '2026-11-19', '2026-11-22', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(39, 39, 4, '2026-12-03', '2026-12-05', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(40, 40, 4, '2026-12-08', '2026-12-14', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(41, 41, 5, '2026-08-03', '2026-08-07', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(42, 42, 5, '2026-08-16', '2026-08-22', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(43, 43, 5, '2026-08-22', '2026-08-26', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(44, 44, 5, '2026-09-08', '2026-09-09', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(45, 45, 5, '2026-09-22', '2026-09-28', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(46, 46, 5, '2026-10-12', '2026-10-17', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(47, 47, 5, '2026-10-18', '2026-10-21', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(48, 48, 5, '2026-10-30', '2026-11-01', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(49, 49, 5, '2026-11-15', '2026-11-21', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(50, 50, 5, '2026-12-01', '2026-12-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(51, 1, 6, '2026-08-07', '2026-08-14', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(52, 2, 6, '2026-08-14', '2026-08-20', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(53, 3, 6, '2026-08-26', '2026-08-27', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(54, 4, 6, '2026-09-01', '2026-09-08', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(55, 5, 6, '2026-09-12', '2026-09-18', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(56, 6, 6, '2026-10-01', '2026-10-04', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(57, 7, 6, '2026-10-15', '2026-10-20', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(58, 8, 6, '2026-10-30', '2026-11-03', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(59, 9, 6, '2026-11-16', '2026-11-19', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(60, 10, 6, '2026-11-24', '2026-11-26', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(61, 11, 7, '2026-08-11', '2026-08-16', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(62, 12, 7, '2026-08-16', '2026-08-22', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(63, 13, 7, '2026-09-02', '2026-09-05', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(64, 14, 7, '2026-09-10', '2026-09-13', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(65, 15, 7, '2026-09-18', '2026-09-21', 4, 'iptal', '2026-12-23 15:39:53.359'),
	(66, 16, 7, '2026-09-25', '2026-10-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(67, 17, 7, '2026-10-14', '2026-10-17', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(68, 18, 7, '2026-10-18', '2026-10-22', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(69, 19, 7, '2026-10-27', '2026-11-03', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(70, 20, 7, '2026-11-10', '2026-11-16', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(71, 21, 8, '2026-08-09', '2026-08-14', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(72, 22, 8, '2026-08-15', '2026-08-19', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(73, 23, 8, '2026-08-31', '2026-09-01', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(74, 24, 8, '2026-09-15', '2026-09-17', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(75, 25, 8, '2026-09-24', '2026-09-30', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(76, 26, 8, '2026-10-08', '2026-10-11', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(77, 27, 8, '2026-10-11', '2026-10-12', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(78, 28, 8, '2026-10-13', '2026-10-17', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(79, 29, 8, '2026-10-23', '2026-10-29', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(80, 30, 8, '2026-11-09', '2026-11-14', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(81, 31, 9, '2026-08-08', '2026-08-14', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(82, 32, 9, '2026-08-25', '2026-08-31', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(83, 33, 9, '2026-09-06', '2026-09-07', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(84, 34, 9, '2026-09-15', '2026-09-16', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(85, 35, 9, '2026-09-28', '2026-10-05', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(86, 36, 9, '2026-10-11', '2026-10-12', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(87, 37, 9, '2026-10-21', '2026-10-28', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(88, 38, 9, '2026-10-29', '2026-11-04', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(89, 39, 9, '2026-11-13', '2026-11-16', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(90, 40, 9, '2026-11-21', '2026-11-28', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(91, 41, 10, '2026-08-05', '2026-08-07', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(92, 42, 10, '2026-08-15', '2026-08-18', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(93, 43, 10, '2026-08-24', '2026-08-31', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(94, 44, 10, '2026-09-05', '2026-09-10', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(95, 45, 10, '2026-09-13', '2026-09-18', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(96, 46, 10, '2026-09-26', '2026-10-01', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(97, 47, 10, '2026-10-15', '2026-10-20', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(98, 48, 10, '2026-10-29', '2026-11-03', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(99, 49, 10, '2026-11-09', '2026-11-14', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(100, 50, 10, '2026-11-22', '2026-11-26', 1, 'tamamlandi', '2026-12-23 15:39:53.359');
-- rezervasyon
INSERT INTO rezervasyon (id, misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi, durum, olusturma_tarihi) VALUES
	(101, 1, 11, '2026-08-03', '2026-08-08', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(102, 2, 11, '2026-08-15', '2026-08-21', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(103, 3, 11, '2026-08-29', '2026-09-03', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(104, 4, 11, '2026-09-14', '2026-09-17', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(105, 5, 11, '2026-09-19', '2026-09-24', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(106, 6, 11, '2026-10-01', '2026-10-03', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(107, 7, 11, '2026-10-16', '2026-10-17', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(108, 8, 11, '2026-10-22', '2026-10-23', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(109, 9, 11, '2026-10-26', '2026-10-31', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(110, 10, 11, '2026-11-06', '2026-11-10', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(111, 11, 12, '2026-08-05', '2026-08-10', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(112, 12, 12, '2026-08-23', '2026-08-27', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(113, 13, 12, '2026-09-08', '2026-09-10', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(114, 14, 12, '2026-09-21', '2026-09-26', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(115, 15, 12, '2026-10-07', '2026-10-08', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(116, 16, 12, '2026-10-17', '2026-10-23', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(117, 17, 12, '2026-10-30', '2026-11-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(118, 18, 12, '2026-11-15', '2026-11-17', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(119, 19, 12, '2026-11-30', '2026-12-02', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(120, 20, 12, '2026-12-08', '2026-12-11', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(121, 21, 13, '2026-08-12', '2026-08-14', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(122, 22, 13, '2026-08-17', '2026-08-20', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(123, 23, 13, '2026-09-02', '2026-09-04', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(124, 24, 13, '2026-09-14', '2026-09-21', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(125, 25, 13, '2026-09-25', '2026-10-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(126, 26, 13, '2026-10-05', '2026-10-08', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(127, 27, 13, '2026-10-17', '2026-10-21', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(128, 28, 13, '2026-11-01', '2026-11-06', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(129, 29, 13, '2026-11-18', '2026-11-24', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(130, 30, 13, '2026-11-29', '2026-11-30', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(131, 31, 14, '2026-08-11', '2026-08-12', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(132, 32, 14, '2026-08-19', '2026-08-23', 2, 'iptal', '2026-12-23 15:39:53.359'),
	(133, 33, 14, '2026-08-30', '2026-09-06', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(134, 34, 14, '2026-09-10', '2026-09-16', 2, 'iptal', '2026-12-23 15:39:53.359'),
	(135, 35, 14, '2026-09-26', '2026-10-02', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(136, 36, 14, '2026-10-02', '2026-10-05', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(137, 37, 14, '2026-10-11', '2026-10-16', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(138, 38, 14, '2026-10-25', '2026-10-31', 2, 'iptal', '2026-12-23 15:39:53.359'),
	(139, 39, 14, '2026-11-01', '2026-11-05', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(140, 40, 14, '2026-11-16', '2026-11-20', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(141, 41, 15, '2026-08-05', '2026-08-09', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(142, 42, 15, '2026-08-13', '2026-08-15', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(143, 43, 15, '2026-08-19', '2026-08-21', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(144, 44, 15, '2026-08-24', '2026-08-31', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(145, 45, 15, '2026-08-31', '2026-09-02', 2, 'iptal', '2026-12-23 15:39:53.359'),
	(146, 46, 15, '2026-09-06', '2026-09-09', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(147, 47, 15, '2026-09-23', '2026-09-27', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(148, 48, 15, '2026-10-02', '2026-10-05', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(149, 49, 15, '2026-10-11', '2026-10-18', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(150, 50, 15, '2026-10-27', '2026-11-02', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(151, 1, 16, '2026-08-09', '2026-08-15', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(152, 2, 16, '2026-08-24', '2026-08-26', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(153, 3, 16, '2026-08-27', '2026-08-31', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(154, 4, 16, '2026-09-08', '2026-09-10', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(155, 5, 16, '2026-09-11', '2026-09-14', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(156, 6, 16, '2026-09-26', '2026-10-03', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(157, 7, 16, '2026-10-13', '2026-10-19', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(158, 8, 16, '2026-10-19', '2026-10-25', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(159, 9, 16, '2026-10-30', '2026-10-31', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(160, 10, 16, '2026-11-12', '2026-11-18', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(161, 11, 17, '2026-08-13', '2026-08-15', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(162, 12, 17, '2026-08-25', '2026-08-28', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(163, 13, 17, '2026-09-01', '2026-09-08', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(164, 14, 17, '2026-09-18', '2026-09-24', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(165, 15, 17, '2026-10-04', '2026-10-11', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(166, 16, 17, '2026-10-24', '2026-10-27', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(167, 17, 17, '2026-10-27', '2026-11-01', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(168, 18, 17, '2026-11-11', '2026-11-18', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(169, 19, 17, '2026-12-02', '2026-12-05', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(170, 20, 17, '2026-12-15', '2026-12-19', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(171, 21, 18, '2026-08-14', '2026-08-17', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(172, 22, 18, '2026-08-17', '2026-08-22', 2, 'iptal', '2026-12-23 15:39:53.359'),
	(173, 23, 18, '2026-08-26', '2026-08-31', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(174, 24, 18, '2026-09-11', '2026-09-16', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(175, 25, 18, '2026-09-27', '2026-09-29', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(176, 26, 18, '2026-10-04', '2026-10-09', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(177, 27, 18, '2026-10-12', '2026-10-13', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(178, 28, 18, '2026-10-13', '2026-10-20', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(179, 29, 18, '2026-10-22', '2026-10-25', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(180, 30, 18, '2026-10-28', '2026-11-01', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(181, 31, 19, '2026-08-10', '2026-08-17', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(182, 32, 19, '2026-08-23', '2026-08-30', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(183, 33, 19, '2026-09-13', '2026-09-17', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(184, 34, 19, '2026-09-25', '2026-10-01', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(185, 35, 19, '2026-10-06', '2026-10-13', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(186, 36, 19, '2026-10-20', '2026-10-22', 3, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(187, 37, 19, '2026-11-05', '2026-11-09', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(188, 38, 19, '2026-11-22', '2026-11-23', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(189, 39, 19, '2026-11-29', '2026-12-02', 4, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(190, 40, 19, '2026-12-12', '2026-12-17', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(191, 41, 20, '2026-08-04', '2026-08-05', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(192, 42, 20, '2026-08-18', '2026-08-20', 2, 'iptal', '2026-12-23 15:39:53.359'),
	(193, 43, 20, '2026-08-29', '2026-08-30', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(194, 44, 20, '2026-09-11', '2026-09-13', 1, 'iptal', '2026-12-23 15:39:53.359'),
	(195, 45, 20, '2026-09-18', '2026-09-25', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(196, 46, 20, '2026-10-03', '2026-10-04', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(197, 47, 20, '2026-10-10', '2026-10-12', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(198, 48, 20, '2026-10-12', '2026-10-18', 2, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(199, 49, 20, '2026-10-28', '2026-11-04', 1, 'tamamlandi', '2026-12-23 15:39:53.359'),
	(200, 50, 20, '2026-11-11', '2026-11-17', 2, 'tamamlandi', '2026-12-23 15:39:53.359');

-- konaklama
INSERT INTO konaklama (id, rezervasyon_id, personel_id, gerceklesen_giris, gerceklesen_cikis) VALUES
	(1, 1, 1, '2026-08-04 00:00:00', '2026-08-07 00:00:00'),
	(2, 2, 2, '2026-08-13 00:00:00', '2026-08-15 00:00:00'),
	(3, 3, 3, '2026-08-29 00:00:00', '2026-09-02 00:00:00'),
	(4, 4, 4, '2026-09-16 00:00:00', '2026-09-18 00:00:00'),
	(5, 6, 5, '2026-09-29 00:00:00', '2026-10-04 00:00:00'),
	(6, 7, 6, '2026-10-16 00:00:00', '2026-10-22 00:00:00'),
	(7, 8, 7, '2026-10-31 00:00:00', '2026-11-01 00:00:00'),
	(8, 9, 8, '2026-11-04 00:00:00', '2026-11-05 00:00:00'),
	(9, 10, 9, '2026-11-06 00:00:00', '2026-11-11 00:00:00'),
	(10, 11, 10, '2026-08-03 00:00:00', '2026-08-06 00:00:00'),
	(11, 12, 11, '2026-08-14 00:00:00', '2026-08-18 00:00:00'),
	(12, 13, 12, '2026-08-22 00:00:00', '2026-08-27 00:00:00'),
	(13, 14, 13, '2026-09-03 00:00:00', '2026-09-05 00:00:00'),
	(14, 15, 14, '2026-09-15 00:00:00', '2026-09-20 00:00:00'),
	(15, 16, 15, '2026-09-20 00:00:00', '2026-09-24 00:00:00'),
	(16, 17, 16, '2026-10-06 00:00:00', '2026-10-07 00:00:00'),
	(17, 18, 17, '2026-10-16 00:00:00', '2026-10-22 00:00:00'),
	(18, 19, 18, '2026-10-22 00:00:00', '2026-10-28 00:00:00'),
	(19, 20, 19, '2026-11-02 00:00:00', '2026-11-06 00:00:00'),
	(20, 21, 20, '2026-08-10 00:00:00', '2026-08-17 00:00:00'),
	(21, 22, 21, '2026-08-26 00:00:00', '2026-08-31 00:00:00'),
	(22, 23, 22, '2026-09-09 00:00:00', '2026-09-12 00:00:00'),
	(23, 25, 23, '2026-10-06 00:00:00', '2026-10-10 00:00:00'),
	(24, 26, 24, '2026-10-10 00:00:00', '2026-10-12 00:00:00'),
	(25, 27, 25, '2026-10-25 00:00:00', '2026-10-29 00:00:00'),
	(26, 28, 26, '2026-11-05 00:00:00', '2026-11-11 00:00:00'),
	(27, 31, 27, '2026-08-15 00:00:00', '2026-08-20 00:00:00'),
	(28, 32, 28, '2026-08-27 00:00:00', '2026-09-02 00:00:00'),
	(29, 33, 29, '2026-09-07 00:00:00', '2026-09-10 00:00:00'),
	(30, 34, 30, '2026-09-24 00:00:00', '2026-09-28 00:00:00'),
	(31, 35, 31, '2026-10-09 00:00:00', '2026-10-16 00:00:00'),
	(32, 36, 32, '2026-10-29 00:00:00', '2026-10-30 00:00:00'),
	(33, 37, 33, '2026-11-12 00:00:00', '2026-11-13 00:00:00'),
	(34, 38, 34, '2026-11-19 00:00:00', '2026-11-22 00:00:00'),
	(35, 39, 35, '2026-12-03 00:00:00', '2026-12-05 00:00:00'),
	(36, 40, 36, '2026-12-08 00:00:00', '2026-12-14 00:00:00'),
	(37, 41, 37, '2026-08-03 00:00:00', '2026-08-07 00:00:00'),
	(38, 42, 38, '2026-08-16 00:00:00', '2026-08-22 00:00:00'),
	(39, 43, 39, '2026-08-22 00:00:00', '2026-08-26 00:00:00'),
	(40, 44, 40, '2026-09-08 00:00:00', '2026-09-09 00:00:00'),
	(41, 45, 41, '2026-09-22 00:00:00', '2026-09-28 00:00:00'),
	(42, 47, 42, '2026-10-18 00:00:00', '2026-10-21 00:00:00'),
	(43, 48, 43, '2026-10-30 00:00:00', '2026-11-01 00:00:00'),
	(44, 49, 44, '2026-11-15 00:00:00', '2026-11-21 00:00:00'),
	(45, 50, 45, '2026-12-01 00:00:00', '2026-12-02 00:00:00'),
	(46, 51, 46, '2026-08-07 00:00:00', '2026-08-14 00:00:00'),
	(47, 52, 47, '2026-08-14 00:00:00', '2026-08-20 00:00:00'),
	(48, 53, 48, '2026-08-26 00:00:00', '2026-08-27 00:00:00'),
	(49, 54, 49, '2026-09-01 00:00:00', '2026-09-08 00:00:00'),
	(50, 55, 50, '2026-09-12 00:00:00', '2026-09-18 00:00:00');

-- kullanici
INSERT INTO kullanici (id, kullanici_adi, sifre_hash, rol, misafir_id, personel_id) VALUES
	(1, 'personel1@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 1),
	(2, 'personel2@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 2),
	(3, 'personel3@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 3),
	(4, 'personel4@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 4),
	(5, 'personel5@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 5),
	(6, 'personel6@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 6),
	(7, 'personel7@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 7),
	(8, 'personel8@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 8),
	(9, 'personel9@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 9),
	(10, 'personel10@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 10),
	(11, 'personel11@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 11),
	(12, 'personel12@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 12),
	(13, 'personel13@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 13),
	(14, 'personel14@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 14),
	(15, 'personel15@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 15),
	(16, 'personel16@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 16),
	(17, 'personel17@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 17),
	(18, 'personel18@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 18),
	(19, 'personel19@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 19),
	(20, 'personel20@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 20),
	(21, 'personel21@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 21),
	(22, 'personel22@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 22),
	(23, 'personel23@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 23),
	(24, 'personel24@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 24),
	(25, 'personel25@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 25),
	(26, 'personel26@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 26),
	(27, 'personel27@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 27),
	(28, 'personel28@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 28),
	(29, 'personel29@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 29),
	(30, 'personel30@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 30),
	(31, 'personel31@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 31),
	(32, 'personel32@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 32),
	(33, 'personel33@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 33),
	(34, 'personel34@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 34),
	(35, 'personel35@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 35),
	(36, 'personel36@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 36),
	(37, 'personel37@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 37),
	(38, 'personel38@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 38),
	(39, 'personel39@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 39),
	(40, 'personel40@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 40),
	(41, 'personel41@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 41),
	(42, 'personel42@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 42),
	(43, 'personel43@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 43),
	(44, 'personel44@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 44),
	(45, 'personel45@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 45),
	(46, 'personel46@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 46),
	(47, 'personel47@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 47),
	(48, 'personel48@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 48),
	(49, 'personel49@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 49),
	(50, 'personel50@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'resepsiyon', NULL, 50),
	(51, 'admin1@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'yonetici', NULL, 51),
	(52, 'admin2@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'yonetici', NULL, 52),
	(53, 'admin3@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'yonetici', NULL, 53),
	(54, 'admin4@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'yonetici', NULL, 54),
	(55, 'admin5@otel.com', '$2b$10$WhJdv99oeLWWxSajBJz7f.ZyAwxttMMhuR03thvG1AHhiQ2gIr1Na', 'yonetici', NULL, 55);

-- odeme
INSERT INTO odeme (id, konaklama_id, tutar, odeme_turu, tarih) VALUES
	(1, 1, 8209.00, 'havale', '2026-08-04 00:00:00'),
	(2, 2, 6827.00, 'kredi_karti', '2026-08-13 00:00:00'),
	(3, 3, 9615.00, 'kredi_karti', '2026-08-29 00:00:00'),
	(4, 4, 4587.00, 'kredi_karti', '2026-09-16 00:00:00'),
	(5, 5, 2502.00, 'havale', '2026-09-29 00:00:00'),
	(6, 6, 11451.00, 'kredi_karti', '2026-10-16 00:00:00'),
	(7, 7, 10135.00, 'havale', '2026-10-31 00:00:00'),
	(8, 8, 9973.00, 'nakit', '2026-11-04 00:00:00'),
	(9, 9, 1783.00, 'kredi_karti', '2026-11-06 00:00:00'),
	(10, 10, 5711.00, 'nakit', '2026-08-03 00:00:00'),
	(11, 11, 5539.00, 'kredi_karti', '2026-08-14 00:00:00'),
	(12, 12, 8985.00, 'nakit', '2026-08-22 00:00:00'),
	(13, 13, 3234.00, 'nakit', '2026-09-03 00:00:00'),
	(14, 14, 10818.00, 'havale', '2026-09-15 00:00:00'),
	(15, 15, 8133.00, 'havale', '2026-09-20 00:00:00'),
	(16, 16, 3988.00, 'nakit', '2026-10-06 00:00:00'),
	(17, 17, 11968.00, 'havale', '2026-10-16 00:00:00'),
	(18, 18, 4452.00, 'havale', '2026-10-22 00:00:00'),
	(19, 19, 8283.00, 'kredi_karti', '2026-11-02 00:00:00'),
	(20, 20, 8159.00, 'kredi_karti', '2026-08-10 00:00:00'),
	(21, 21, 7642.00, 'nakit', '2026-08-26 00:00:00'),
	(22, 22, 7384.00, 'havale', '2026-09-09 00:00:00'),
	(23, 23, 3782.00, 'kredi_karti', '2026-10-06 00:00:00'),
	(24, 24, 4844.00, 'nakit', '2026-10-10 00:00:00'),
	(25, 25, 8197.00, 'nakit', '2026-10-25 00:00:00'),
	(26, 26, 3668.00, 'nakit', '2026-11-05 00:00:00'),
	(27, 27, 5329.00, 'havale', '2026-08-15 00:00:00'),
	(28, 28, 6914.00, 'havale', '2026-08-27 00:00:00'),
	(29, 29, 1620.00, 'nakit', '2026-09-07 00:00:00'),
	(30, 30, 2103.00, 'kredi_karti', '2026-09-24 00:00:00'),
	(31, 31, 8096.00, 'havale', '2026-10-09 00:00:00'),
	(32, 32, 4405.00, 'havale', '2026-10-29 00:00:00'),
	(33, 33, 9487.00, 'havale', '2026-11-12 00:00:00'),
	(34, 34, 10451.00, 'havale', '2026-11-19 00:00:00'),
	(35, 35, 9514.00, 'havale', '2026-12-03 00:00:00'),
	(36, 36, 5093.00, 'nakit', '2026-12-08 00:00:00'),
	(37, 37, 5477.00, 'kredi_karti', '2026-08-03 00:00:00'),
	(38, 38, 7765.00, 'havale', '2026-08-16 00:00:00'),
	(39, 39, 8059.00, 'kredi_karti', '2026-08-22 00:00:00'),
	(40, 40, 2164.00, 'kredi_karti', '2026-09-08 00:00:00'),
	(41, 41, 4237.00, 'havale', '2026-09-22 00:00:00'),
	(42, 42, 6113.00, 'nakit', '2026-10-18 00:00:00'),
	(43, 43, 7269.00, 'kredi_karti', '2026-10-30 00:00:00'),
	(44, 44, 10416.00, 'nakit', '2026-11-15 00:00:00'),
	(45, 45, 7532.00, 'kredi_karti', '2026-12-01 00:00:00'),
	(46, 46, 10616.00, 'havale', '2026-08-07 00:00:00'),
	(47, 47, 11235.00, 'kredi_karti', '2026-08-14 00:00:00'),
	(48, 48, 4581.00, 'havale', '2026-08-26 00:00:00'),
	(49, 49, 3217.00, 'havale', '2026-09-01 00:00:00'),
	(50, 50, 6646.00, 'nakit', '2026-09-12 00:00:00');

-- sezon_fiyati
INSERT INTO sezon_fiyati (id, oda_tipi_id, baslangic_tarihi, bitis_tarihi, gecelik_fiyat) VALUES
	(1, 1, '2026-01-01', '2026-03-31', 1200.00),
	(2, 1, '2026-04-01', '2026-05-31', 1500.00),
	(3, 1, '2026-06-01', '2026-09-30', 2250.00),
	(4, 1, '2026-10-01', '2026-12-31', 1500.00),
	(5, 1, '2027-01-01', '2027-03-31', 1200.00),
	(6, 1, '2027-04-01', '2027-05-31', 1500.00),
	(7, 1, '2027-06-01', '2027-09-30', 2250.00),
	(8, 1, '2027-10-01', '2027-12-31', 1500.00),
	(9, 2, '2026-01-01', '2026-03-31', 1760.00),
	(10, 2, '2026-04-01', '2026-05-31', 2200.00),
	(11, 2, '2026-06-01', '2026-09-30', 3300.00),
	(12, 2, '2026-10-01', '2026-12-31', 2200.00),
	(13, 2, '2027-01-01', '2027-03-31', 1760.00),
	(14, 2, '2027-04-01', '2027-05-31', 2200.00),
	(15, 2, '2027-06-01', '2027-09-30', 3300.00),
	(16, 2, '2027-10-01', '2027-12-31', 2200.00),
	(17, 3, '2026-01-01', '2026-03-31', 2560.00),
	(18, 3, '2026-04-01', '2026-05-31', 3200.00),
	(19, 3, '2026-06-01', '2026-09-30', 4800.00),
	(20, 3, '2026-10-01', '2026-12-31', 3200.00),
	(21, 3, '2027-01-01', '2027-03-31', 2560.00),
	(22, 3, '2027-04-01', '2027-05-31', 3200.00),
	(23, 3, '2027-06-01', '2027-09-30', 4800.00),
	(24, 3, '2027-10-01', '2027-12-31', 3200.00),
	(25, 4, '2026-01-01', '2026-03-31', 4000.00),
	(26, 4, '2026-04-01', '2026-05-31', 5000.00),
	(27, 4, '2026-06-01', '2026-09-30', 7500.00),
	(28, 4, '2026-10-01', '2026-12-31', 5000.00),
	(29, 4, '2027-01-01', '2027-03-31', 4000.00),
	(30, 4, '2027-04-01', '2027-05-31', 5000.00),
	(31, 4, '2027-06-01', '2027-09-30', 7500.00),
	(32, 4, '2027-10-01', '2027-12-31', 5000.00);

-- temizlik_kaydi
INSERT INTO temizlik_kaydi (id, oda_id, personel_id, temizlik_tarihi, durum) VALUES
	(1, 1, 1, '2026-08-04 00:00:00', 'Temizlendi'),
	(2, 1, 2, '2026-08-13 00:00:00', 'Temizlik Bekliyor'),
	(3, 1, 3, '2026-08-29 00:00:00', 'Kirli'),
	(4, 1, 4, '2026-09-16 00:00:00', 'Temizlendi'),
	(5, 1, 5, '2026-09-29 00:00:00', 'Kirli'),
	(6, 1, 6, '2026-10-16 00:00:00', 'Temizlendi'),
	(7, 1, 7, '2026-10-31 00:00:00', 'Temizlik Bekliyor'),
	(8, 1, 8, '2026-11-04 00:00:00', 'Kirli'),
	(9, 1, 9, '2026-11-06 00:00:00', 'Kirli'),
	(10, 2, 10, '2026-08-03 00:00:00', 'Temizlendi'),
	(11, 2, 11, '2026-08-14 00:00:00', 'Kirli'),
	(12, 2, 12, '2026-08-22 00:00:00', 'Kirli'),
	(13, 2, 13, '2026-09-03 00:00:00', 'Temizlik Bekliyor'),
	(14, 2, 14, '2026-09-15 00:00:00', 'Kirli'),
	(15, 2, 15, '2026-09-20 00:00:00', 'Temizlik Bekliyor'),
	(16, 2, 16, '2026-10-06 00:00:00', 'Kirli'),
	(17, 2, 17, '2026-10-16 00:00:00', 'Temizlendi'),
	(18, 2, 18, '2026-10-22 00:00:00', 'Temizlik Bekliyor'),
	(19, 2, 19, '2026-11-02 00:00:00', 'Kirli'),
	(20, 3, 20, '2026-08-10 00:00:00', 'Temizlendi'),
	(21, 3, 21, '2026-08-26 00:00:00', 'Temizlendi'),
	(22, 3, 22, '2026-09-09 00:00:00', 'Temizlik Bekliyor'),
	(23, 3, 23, '2026-10-06 00:00:00', 'Temizlik Bekliyor'),
	(24, 3, 24, '2026-10-10 00:00:00', 'Temizlendi'),
	(25, 3, 25, '2026-10-25 00:00:00', 'Temizlik Bekliyor'),
	(26, 3, 26, '2026-11-05 00:00:00', 'Temizlik Bekliyor'),
	(27, 4, 27, '2026-08-15 00:00:00', 'Temizlendi'),
	(28, 4, 28, '2026-08-27 00:00:00', 'Kirli'),
	(29, 4, 29, '2026-09-07 00:00:00', 'Temizlik Bekliyor'),
	(30, 4, 30, '2026-09-24 00:00:00', 'Temizlendi'),
	(31, 4, 31, '2026-10-09 00:00:00', 'Temizlendi'),
	(32, 4, 32, '2026-10-29 00:00:00', 'Kirli'),
	(33, 4, 33, '2026-11-12 00:00:00', 'Temizlik Bekliyor'),
	(34, 4, 34, '2026-11-19 00:00:00', 'Temizlik Bekliyor'),
	(35, 4, 35, '2026-12-03 00:00:00', 'Temizlendi'),
	(36, 4, 36, '2026-12-08 00:00:00', 'Temizlik Bekliyor'),
	(37, 5, 37, '2026-08-03 00:00:00', 'Temizlendi'),
	(38, 5, 38, '2026-08-16 00:00:00', 'Kirli'),
	(39, 5, 39, '2026-08-22 00:00:00', 'Temizlendi'),
	(40, 5, 40, '2026-09-08 00:00:00', 'Temizlendi'),
	(41, 5, 41, '2026-09-22 00:00:00', 'Temizlendi'),
	(42, 5, 42, '2026-10-18 00:00:00', 'Temizlik Bekliyor'),
	(43, 5, 43, '2026-10-30 00:00:00', 'Temizlendi'),
	(44, 5, 44, '2026-11-15 00:00:00', 'Temizlik Bekliyor'),
	(45, 5, 45, '2026-12-01 00:00:00', 'Temizlendi'),
	(46, 6, 46, '2026-08-07 00:00:00', 'Temizlendi'),
	(47, 6, 47, '2026-08-14 00:00:00', 'Temizlendi'),
	(48, 6, 48, '2026-08-26 00:00:00', 'Kirli'),
	(49, 6, 49, '2026-09-01 00:00:00', 'Temizlik Bekliyor'),
	(50, 6, 50, '2026-09-12 00:00:00', 'Temizlik Bekliyor');

-- Yeni kayıtların id'si kaldığı yerden devam etsin
SELECT setval('ek_hizmet_id_seq', 8, true);
SELECT setval('konaklama_hizmeti_id_seq', 1, false);
SELECT setval('konaklama_id_seq', 50, true);
SELECT setval('kullanici_id_seq', 55, true);
SELECT setval('misafir_id_seq', 50, true);
SELECT setval('oda_id_seq', 20, true);
SELECT setval('oda_tipi_id_seq', 4, true);
SELECT setval('odeme_id_seq', 50, true);
SELECT setval('personel_id_seq', 55, true);
SELECT setval('rezervasyon_id_seq', 200, true);
SELECT setval('sezon_fiyati_id_seq', 32, true);
SELECT setval('temizlik_kaydi_id_seq', 50, true);

COMMIT;

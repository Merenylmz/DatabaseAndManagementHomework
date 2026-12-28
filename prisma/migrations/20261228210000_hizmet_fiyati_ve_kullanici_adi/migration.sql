ALTER TABLE "konaklama_hizmeti" ADD COLUMN "birim_fiyat" DECIMAL(10,2);

UPDATE "konaklama_hizmeti" kh SET "birim_fiyat" = eh."fiyat" FROM "ek_hizmet" eh WHERE eh."id" = kh."ek_hizmet_id";

ALTER TABLE "konaklama_hizmeti" ALTER COLUMN "birim_fiyat" SET NOT NULL;

ALTER TABLE "kullanici" ALTER COLUMN "kullanici_adi" SET DATA TYPE VARCHAR(100);

import { z } from "zod/v3";

// Veritabanında fiyat DECIMAL(10,2): virgülden önce en fazla 8 basamak olabilir
export const EN_YUKSEK_FIYAT = 99999999.99;

// Yeni oda tipi eklerken gelen istek bu kurallara uymalı
export const odaTipiEkleSchema = z.object({
  ad: z.string({ required_error: "Ad zorunludur" }).min(1, "Ad boş olamaz").max(50, "Ad en fazla 50 karakter olabilir"),
  kapasite: z
    .number({ required_error: "Kapasite zorunludur", invalid_type_error: "Kapasite bir sayı olmalı" })
    .int("Kapasite tam sayı olmalı")
    .positive("Kapasite en az 1 olmalı"),
  aciklama: z.string().optional(),
  temel_fiyat: z
    .number({ required_error: "Temel fiyat zorunludur", invalid_type_error: "Temel fiyat bir sayı olmalı" })
    .positive("Temel fiyat 0'dan büyük olmalı")
    .max(EN_YUKSEK_FIYAT, "Temel fiyat en fazla 99.999.999,99 ₺ olabilir"),
});

// Güncellemede alanların hepsi isteğe bağlı
export const odaTipiGuncelleSchema = odaTipiEkleSchema.partial();

export type OdaTipiEkle = z.infer<typeof odaTipiEkleSchema>;
export type OdaTipiGuncelle = z.infer<typeof odaTipiGuncelleSchema>;

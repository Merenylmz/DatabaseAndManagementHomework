import { z } from "zod/v3";

export const odaEkleSchema = z.object({
  oda_numarasi: z
    .string({ required_error: "Oda numarası zorunludur" })
    .min(1, "Oda numarası boş olamaz")
    .max(10, "Oda numarası en fazla 10 karakter olabilir"),
  kat: z.number({ required_error: "Kat zorunludur", invalid_type_error: "Kat bir sayı olmalı" }).int("Kat tam sayı olmalı"),
  oda_tipi_id: z
    .number({ required_error: "Oda tipi seçilmeli", invalid_type_error: "Oda tipi seçilmeli" })
    .int()
    .positive("Oda tipi seçilmeli"),
  durum: z
    .enum(["bos", "dolu", "temizlikte", "bakimda"], { errorMap: () => ({ message: "Geçersiz oda durumu" }) })
    .optional(),
});

export const odaGuncelleSchema = odaEkleSchema.partial();

const tarih = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-AA-GG biçiminde olmalı");

export const bosOdaAraSchema = z
  .object({
    giris: tarih,
    cikis: tarih,
    odaTipiId: z.coerce.number().int().positive().optional(),
  })
  .refine((v) => v.cikis > v.giris, { message: "Çıkış tarihi girişten sonra olmalı", path: ["cikis"] });

export type OdaEkle = z.infer<typeof odaEkleSchema>;
export type OdaGuncelle = z.infer<typeof odaGuncelleSchema>;

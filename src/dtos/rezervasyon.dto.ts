import { z } from "zod/v3";

const tarih = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-AA-GG biçiminde olmalı");

export const rezervasyonEkleSchema = z.object({
  oda_id: z.number({ required_error: "Oda seçilmeli", invalid_type_error: "Oda seçilmeli" }).int().positive("Oda seçilmeli"),
  giris_tarihi: tarih,
  cikis_tarihi: tarih,
  kisi_sayisi: z
    .number({ required_error: "Kişi sayısı zorunludur", invalid_type_error: "Kişi sayısı bir sayı olmalı" })
    .int("Kişi sayısı tam sayı olmalı")
    .positive("Kişi sayısı en az 1 olmalı"),
  // Sadece resepsiyon ve yönetici başkası adına rezervasyon yaparken gönderir
  misafir_id: z.number().int().positive().optional(),
});

export type RezervasyonEkle = z.infer<typeof rezervasyonEkleSchema>;

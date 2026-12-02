import { z } from "zod/v3";
import { EN_YUKSEK_FIYAT } from "./odaTipi.dto";

const tarih = (alan: string) =>
  z.coerce.date({ errorMap: () => ({ message: `${alan} geçerli bir tarih olmalı` }) });

// Tarihler "2026-12-01" gibi yazı olarak gelir, coerce bunları Date'e çevirir
export const sezonFiyatiEkleSchema = z.object({
  oda_tipi_id: z
    .number({ required_error: "Oda tipi seçilmeli", invalid_type_error: "Oda tipi seçilmeli" })
    .int()
    .positive("Oda tipi seçilmeli"),
  baslangic_tarihi: tarih("Başlangıç tarihi"),
  bitis_tarihi: tarih("Bitiş tarihi"),
  gecelik_fiyat: z
    .number({ required_error: "Gecelik fiyat zorunludur", invalid_type_error: "Gecelik fiyat bir sayı olmalı" })
    .positive("Gecelik fiyat 0'dan büyük olmalı")
    .max(EN_YUKSEK_FIYAT, "Gecelik fiyat en fazla 99.999.999,99 ₺ olabilir"),
});

export const sezonFiyatiGuncelleSchema = sezonFiyatiEkleSchema.partial();

export type SezonFiyatiEkle = z.infer<typeof sezonFiyatiEkleSchema>;
export type SezonFiyatiGuncelle = z.infer<typeof sezonFiyatiGuncelleSchema>;

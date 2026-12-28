import { z } from "zod/v3";

export const misafirGuncelleSchema = z.object({
  ad: z
    .string()
    .min(2, "Ad en az 2 karakter olmalıdır.")
    .max(50, "Ad en fazla 50 karakter olabilir.")
    .optional(),
  soyad: z
    .string()
    .min(2, "Soyad en az 2 karakter olmalıdır.")
    .max(50, "Soyad en fazla 50 karakter olabilir.")
    .optional(),
  kimlik_no: z
    .string()
    .min(5, "Kimlik / pasaport numarası en az 5 karakter olmalıdır.")
    .max(20, "Kimlik / pasaport numarası en fazla 20 karakter olabilir.")
    .optional(),
  dogum_tarihi: z.coerce
    .date({ invalid_type_error: "Geçerli bir doğum tarihi giriniz." })
    .optional(),
  e_posta: z.string().email("Geçerli bir e-posta giriniz.").max(100, "E-posta en fazla 100 karakter olabilir.").optional(),
  telefon: z
    .string()
    .min(10, "Telefon numarası en az 10 karakter olmalıdır.")
    .max(20, "Telefon numarası en fazla 20 karakter olabilir.")
    .optional(),
});

export type MisafirGuncelleDto = z.infer<typeof misafirGuncelleSchema>;

import { z } from "zod/v3";

const takvimdeVar = (yazi: string) => {
  const t = new Date(yazi);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === yazi;
};

export const tarih = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-AA-GG biçiminde olmalı")
  .refine(takvimdeVar, "Geçerli bir tarih giriniz");

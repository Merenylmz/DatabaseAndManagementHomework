import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { fonksiyonCagir, viewOku } from "../utils/sqlCagir";

// vw_oda_durumu view'ının döndürdüğü satırın şekli
type OdaDurumu = {
  oda_id: number;
  oda_numarasi: string;
  kat: number;
  oda_tipi: string;
  durum: string | null;
  son_temizlik: Date | null;
};

// aylik_rapor fonksiyonunun döndürdüğü satırın şekli
type AylikRapor = {
  toplam_oda: number;
  gun_sayisi: number;
  dolu_gece: number;
  doluluk_orani: Prisma.Decimal | null;
  gelir: Prisma.Decimal;
};

// View 2
export const odaDurumlari = () => viewOku<OdaDurumu>("vw_oda_durumu");

// Prosedür 3. Fonksiyon her zaman tek satır döner.
export const aylikRapor = async (yil: number, ay: number) => {
  const satirlar = await fonksiyonCagir<AylikRapor>("aylik_rapor", [Prisma.sql`${yil}::int`, Prisma.sql`${ay}::int`]);
  return satirlar[0];
};

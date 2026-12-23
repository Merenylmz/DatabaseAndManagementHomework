import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const listele = (odaTipiId?: number) =>
  prisma.sezonFiyati.findMany({
    where: odaTipiId ? { oda_tipi_id: odaTipiId } : undefined,
    orderBy: [{ oda_tipi_id: "asc" }, { baslangic_tarihi: "asc" }],
    include: { oda_tipi: { select: { ad: true } } },
  });

export const idIleBul = (id: number) => prisma.sezonFiyati.findUnique({ where: { id } });

// Aynı oda tipinde verilen tarihlerle kesişen sezon. haricId: güncellenen kaydın kendisi sayılmaz.
export const cakisanBul = (odaTipiId: number, baslangic: Date, bitis: Date, haricId?: number) =>
  prisma.sezonFiyati.findFirst({
    where: {
      oda_tipi_id: odaTipiId,
      id: haricId ? { not: haricId } : undefined,
      baslangic_tarihi: { lte: bitis },
      bitis_tarihi: { gte: baslangic },
    },
  });

export const ekle = (data: Prisma.SezonFiyatiUncheckedCreateInput) => prisma.sezonFiyati.create({ data });

export const guncelle = (id: number, data: Prisma.SezonFiyatiUncheckedUpdateInput) =>
  prisma.sezonFiyati.update({ where: { id }, data });

export const sil = (id: number) => prisma.sezonFiyati.delete({ where: { id } });

export const tipeGoreSil = (oda_tipi_id: number, db: Db = prisma) =>
  db.sezonFiyati.deleteMany({ where: { oda_tipi_id } });

import { Prisma, RezervasyonDurumu } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const ekle = (data: Prisma.RezervasyonUncheckedCreateInput) => prisma.rezervasyon.create({ data });

export const konaklamalariylaBul = (id: number) =>
  prisma.rezervasyon.findUnique({ where: { id }, include: { konaklamalar: true } });

export const odayaGoreSay = (oda_id: number) => prisma.rezervasyon.count({ where: { oda_id } });

export const durumGuncelle = (id: number, durum: RezervasyonDurumu, db: Db = prisma) =>
  db.rezervasyon.update({ where: { id }, data: { durum } });

export const misafirinkileriGetir = (misafir_id: number) =>
  prisma.rezervasyon.findMany({
    where: { misafir_id },
    orderBy: { giris_tarihi: "desc" },
    include: {
      oda: { select: { oda_numarasi: true, oda_tipi: { select: { ad: true } } } },
      // Check-in yapılmış ama çıkışı yapılmamış rezervasyon arayüzde "Otelde" görünür
      konaklamalar: { select: { gerceklesen_giris: true, gerceklesen_cikis: true } },
    },
  });

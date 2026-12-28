import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { viewOku } from "../utils/sqlCagir";
import { Db } from "./ortak";

// View 1
export const bugunkuHareketler = () => viewOku<Record<string, unknown>>("vw_bugunku_hareketler");

export const idIleBul = (id: number, db: Db = prisma) => db.konaklama.findUnique({ where: { id } });

export const kilitle = (id: number, tx: Db) => tx.$queryRaw`SELECT id FROM konaklama WHERE id = ${id}::int FOR UPDATE`;

export const rezervasyonuylaBul = (id: number, db: Db = prisma) =>
  db.konaklama.findUnique({ where: { id }, include: { rezervasyon: true } });

export const ekle = (data: Prisma.KonaklamaUncheckedCreateInput, db: Db = prisma) =>
  db.konaklama.create({
    data,
    include: { rezervasyon: { include: { oda: true, misafir: true } } },
  });

export const cikisYap = (id: number, db: Db = prisma) =>
  db.konaklama.update({ where: { id }, data: { gerceklesen_cikis: new Date() } });

export const hizmetEkle = (data: Prisma.Konaklama_HizmetiUncheckedCreateInput, db: Db = prisma) =>
  db.konaklama_Hizmeti.create({ data, include: { ek_hizmet: true } });

// Prosedür 2: sezon fiyatları + ek hizmetler
export const toplamTutar = async (id: number, db: Db = prisma) => {
  const satirlar = await db.$queryRaw<{ toplam_tutar: Prisma.Decimal | null }[]>`
    SELECT fn_konaklama_toplam_tutar(${id}::int) AS toplam_tutar
  `;
  return Number(satirlar[0].toplam_tutar ?? 0);
};

// Çıkışı yapılmış konaklamalar, ödemeleri ve ek hizmetleriyle birlikte
export const misafirinGecmisi = (misafir_id: number) =>
  prisma.konaklama.findMany({
    where: { rezervasyon: { misafir_id }, gerceklesen_cikis: { not: null } },
    orderBy: { gerceklesen_giris: "desc" },
    select: {
      id: true,
      gerceklesen_giris: true,
      gerceklesen_cikis: true,
      rezervasyon: {
        select: {
          id: true,
          kisi_sayisi: true,
          oda: { select: { oda_numarasi: true, oda_tipi: { select: { ad: true } } } },
        },
      },
      konaklama_hizmeti: { select: { adet: true, ek_hizmet: { select: { ad: true, fiyat: true } } } },
      odemeler: { select: { tutar: true, odeme_turu: true, tarih: true } },
    },
  });

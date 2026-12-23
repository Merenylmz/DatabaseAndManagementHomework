import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";

// Kayıtlar ve toplam sayı aynı transaction'da okunur
export const sayfaGetir = (where: Prisma.Islem_LogWhereInput, atla: number, adet: number) =>
  prisma.$transaction([
    prisma.islem_Log.findMany({ where, orderBy: { id: "desc" }, skip: atla, take: adet }),
    prisma.islem_Log.count({ where }),
  ]);

export const sonKayitlar = (adet: number) =>
  prisma.$queryRaw<Record<string, unknown>[]>`SELECT * FROM islem_log ORDER BY id DESC LIMIT ${adet}`;

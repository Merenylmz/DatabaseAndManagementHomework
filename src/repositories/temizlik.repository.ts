import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";

export const ekle = (data: Prisma.Temizlik_KaydiUncheckedCreateInput) =>
  prisma.temizlik_Kaydi.create({ data, include: { oda: true, personel: true } });

export const odayaGoreSay = (oda_id: number) => prisma.temizlik_Kaydi.count({ where: { oda_id } });

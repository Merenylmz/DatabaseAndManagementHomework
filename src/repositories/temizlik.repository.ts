import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const ekle = (data: Prisma.Temizlik_KaydiUncheckedCreateInput, db: Db = prisma) =>
  db.temizlik_Kaydi.create({ data, include: { oda: true, personel: true } });

export const odayaGoreSay = (oda_id: number) => prisma.temizlik_Kaydi.count({ where: { oda_id } });

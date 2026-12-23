import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const idIleBul = (id: number) => prisma.kullanici.findUnique({ where: { id } });

export const kullaniciAdiIleBul = (kullanici_adi: string) => prisma.kullanici.findFirst({ where: { kullanici_adi } });

// Şifre hash'i dışarı çıkmasın diye sadece gerekli alanlar döner
export const ekle = (data: Prisma.KullaniciCreateInput, db: Db = prisma) =>
  db.kullanici.create({ data, select: { id: true, kullanici_adi: true, rol: true } });

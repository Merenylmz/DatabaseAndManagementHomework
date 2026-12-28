import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const idIleBul = (id: number) => prisma.kullanici.findUnique({ where: { id } });

export const kullaniciAdiIleBul = (kullanici_adi: string) => prisma.kullanici.findFirst({ where: { kullanici_adi } });

// Şifre hash'i dışarı çıkmasın diye sadece gerekli alanlar döner
export const ekle = (data: Prisma.KullaniciCreateInput, db: Db = prisma) =>
  db.kullanici.create({ data, select: { id: true, kullanici_adi: true, rol: true } });

export const misafirinAdiniGuncelle = (misafir_id: number, kullanici_adi: string, db: Db = prisma) =>
  db.kullanici.updateMany({ where: { misafir_id }, data: { kullanici_adi } });

export const misafirinkiniSil = (misafir_id: number, db: Db = prisma) => db.kullanici.deleteMany({ where: { misafir_id } });

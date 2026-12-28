import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const hepsiniGetir = () => prisma.misafir.findMany();

export const idIleBul = (id: number) => prisma.misafir.findUnique({ where: { id } });

export const ekle = (data: Prisma.MisafirCreateInput, db: Db = prisma) => db.misafir.create({ data });

export const guncelle = (id: number, data: Prisma.MisafirUpdateInput, db: Db = prisma) =>
  db.misafir.update({ where: { id }, data });

export const sil = (id: number, db: Db = prisma) => db.misafir.delete({ where: { id } });

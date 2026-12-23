import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const hepsiniGetir = () => prisma.odaTipi.findMany({ orderBy: { id: "asc" } });

export const idIleBul = (id: number) => prisma.odaTipi.findUnique({ where: { id } });

export const ekle = (data: Prisma.OdaTipiCreateInput) => prisma.odaTipi.create({ data });

export const guncelle = (id: number, data: Prisma.OdaTipiUpdateInput) =>
  prisma.odaTipi.update({ where: { id }, data });

export const sil = (id: number, db: Db = prisma) => db.odaTipi.delete({ where: { id } });

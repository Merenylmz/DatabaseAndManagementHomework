import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";

export const hepsiniGetir = () => prisma.ek_Hizmet.findMany();

export const idIleBul = (id: number) => prisma.ek_Hizmet.findUnique({ where: { id } });

export const ekle = (data: Prisma.Ek_HizmetCreateInput) => prisma.ek_Hizmet.create({ data });

export const guncelle = (id: number, data: Prisma.Ek_HizmetUpdateInput) =>
  prisma.ek_Hizmet.update({ where: { id }, data });

export const sil = (id: number) => prisma.ek_Hizmet.delete({ where: { id } });

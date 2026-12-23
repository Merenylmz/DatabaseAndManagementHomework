import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";

export const hepsiniGetir = () => prisma.personel.findMany();

export const idIleBul = (id: number) => prisma.personel.findUnique({ where: { id } });

export const ekle = (data: Prisma.PersonelCreateInput) => prisma.personel.create({ data });

export const guncelle = (id: number, data: Prisma.PersonelUpdateInput) =>
  prisma.personel.update({ where: { id }, data });

export const sil = (id: number) => prisma.personel.delete({ where: { id } });

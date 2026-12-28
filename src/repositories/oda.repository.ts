import { OdaDurumu, Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { fonksiyonCagir } from "../utils/sqlCagir";
import { Db } from "./ortak";

// bos_odalar fonksiyonunun döndürdüğü satırın şekli
type BosOda = {
  oda_id: number;
  oda_numarasi: string;
  kat: number;
  oda_tipi: string;
  kapasite: number;
  temel_fiyat: Prisma.Decimal;
};

export const hepsiniGetir = () =>
  prisma.oda.findMany({
    orderBy: { oda_numarasi: "asc" },
    include: { oda_tipi: { select: { ad: true } } },
  });

export const idIleBul = (id: number, db: Db = prisma) => db.oda.findUnique({ where: { id } });

export const kilitle = (id: number, tx: Db) => tx.$queryRaw`SELECT id FROM oda WHERE id = ${id}::int FOR UPDATE`;

export const tipiyleBul = (id: number) => prisma.oda.findUnique({ where: { id }, include: { oda_tipi: true } });

export const numaraIleBul = (oda_numarasi: string) => prisma.oda.findUnique({ where: { oda_numarasi } });

export const tipeGoreSay = (oda_tipi_id: number) => prisma.oda.count({ where: { oda_tipi_id } });

export const ekle = (data: Prisma.OdaUncheckedCreateInput) => prisma.oda.create({ data });

export const guncelle = (id: number, data: Prisma.OdaUncheckedUpdateInput) =>
  prisma.oda.update({ where: { id }, data });

export const durumGuncelle = (id: number, durum: OdaDurumu, db: Db = prisma) =>
  db.oda.update({ where: { id }, data: { durum } });

export const sil = (id: number) => prisma.oda.delete({ where: { id } });

// Prosedür 1
export const bosOdalar = (giris: string, cikis: string, odaTipiId?: number) =>
  fonksiyonCagir<BosOda>("bos_odalar", [
    Prisma.sql`${giris}::date`,
    Prisma.sql`${cikis}::date`,
    Prisma.sql`${odaTipiId ?? null}::int`,
  ]);

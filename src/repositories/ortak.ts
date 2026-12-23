import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";

// Repository fonksiyonları normalde prisma ile, transaction içinde ise tx ile çalışır
export type Db = Prisma.TransactionClient;

// İçindeki adımlardan biri hata verirse hepsi geri alınır (ROLLBACK)
export const transactionIcinde = <T>(islem: (tx: Db) => Promise<T>) => prisma.$transaction(islem);

import { Prisma } from "@prisma/client";
import prisma from "../config/dbPrisma";
import { Db } from "./ortak";

export const ekle = (data: Prisma.OdemeUncheckedCreateInput, db: Db = prisma) => db.odeme.create({ data });

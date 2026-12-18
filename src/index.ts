import "dotenv/config";
import express, { Response, Request, NextFunction } from "express";
import cors from "cors";
import prisma from "./config/dbPrisma";
import startServer from "./utils/startServer";
import { errorHandler } from "./middlewares/errorHandler";
import { ApiResponse } from "./utils/ApiResponse";

import ekhizmetRoutes from "./routes/ekHizmet.routes";
import personelRoutes from "./routes/personel.routes";
import misafirRoutes from "./routes/misafir.routes";
import resepsiyonRoutes from "./routes/resepsiyon.routes";
import authRoutes from "./routes/auth.routes";
import odaTipiRoutes from "./routes/odaTipi.routes";
import odaRoutes from "./routes/oda.routes";
import sezonFiyatiRoutes from "./routes/sezonFiyati.routes";
import rezervasyonApiRoutes from "./routes/rezervasyon.routes";
import raporRoutes from "./routes/rapor.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await prisma.$queryRaw`SELECT NOW() as server_time`;
        res.status(200).send(ApiResponse.success("Database Connected", result));
    } catch (error) {
        next(error);
    }
});

app.use("/api/auth", authRoutes);
app.use("/api/ekhizmet", ekhizmetRoutes);
app.use("/api/personel", personelRoutes);
app.use("/api/misafir", misafirRoutes);
app.use("/api/resepsiyon", resepsiyonRoutes);
app.use("/api/oda-tipi", odaTipiRoutes);
app.use("/api/oda", odaRoutes);
app.use("/api/sezon-fiyati", sezonFiyatiRoutes);
app.use("/api/rezervasyon", rezervasyonApiRoutes);
app.use("/api/rapor", raporRoutes);

app.use(errorHandler);
startServer();
export default app;

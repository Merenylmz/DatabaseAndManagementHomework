import "dotenv/config";

const anahtar = process.env.JWT_SECRET;
if (!anahtar) throw new Error("JWT_SECRET tanımlı değil, .env dosyasına ekleyin");

export const JWT_SECRET: string = anahtar;

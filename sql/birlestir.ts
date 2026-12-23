import fs from "fs";
import path from "path";

// Migration'ları, sql/ klasöründeki dosyaları ve örnek veriyi tek bir sql/otel_tam.sql dosyasında toplar.
// Böylece boş bir veritabanı tek dosyayla kurulabilir.
const sqlKlasoru = __dirname;
const migrationKlasoru = path.join(__dirname, "..", "prisma", "migrations");
const ciktiDosyasi = path.join(sqlKlasoru, "otel_tam.sql");

// Migration klasörlerinin adı tarihle başladığı için alfabetik sıra, oluşturulma sırasıdır.
const migrationlar = fs
  .readdirSync(migrationKlasoru)
  .filter((klasor) => fs.existsSync(path.join(migrationKlasoru, klasor, "migration.sql")))
  .sort();

// calistir.ts ile aynı dosyalar, aynı sırayla.
const sqlDosyalari = fs
  .readdirSync(sqlKlasoru)
  .filter((dosya) => dosya.endsWith(".sql"))
  .filter((dosya) => !dosya.startsWith("test_") && dosya !== "otel_tam.sql")
  .sort();

const parcalar: string[] = [];

parcalar.push(
  "-- Otel Rezervasyon Sistemi: tüm veritabanı tek dosyada.",
  "-- Bu dosya sql/birlestir.ts ile otomatik oluşturulur, elle düzenlemeyin.",
  "-- Kullanım (boş bir veritabanında): psql -d otel_db -f sql/otel_tam.sql",
  "-- Hepsi tek transaction içinde: bir hata çıkarsa hiçbir şey kaydedilmez.",
  "",
  "BEGIN;",
  ""
);

parcalar.push("-- 1. BÖLÜM: TABLOLAR (Prisma migration'ları)", "");
for (const klasor of migrationlar) {
  const icerik = fs.readFileSync(path.join(migrationKlasoru, klasor, "migration.sql"), "utf8");
  parcalar.push("-- Kaynak: prisma/migrations/" + klasor + "/migration.sql", icerik.trim(), "");
}

parcalar.push("-- 2. BÖLÜM: CHECK KURALLARI, TRIGGER, PROSEDÜR, VIEW VE İNDEKSLER", "");
for (const dosya of sqlDosyalari) {
  const icerik = fs.readFileSync(path.join(sqlKlasoru, dosya), "utf8");
  parcalar.push("-- Kaynak: sql/" + dosya, icerik.trim(), "");
}

// Trigger'lardan sonra yüklenir: çakışma kontrolünden geçer ve islem_log'u trigger doldurur.
parcalar.push("-- 3. BÖLÜM: ÖRNEK VERİ", "");
const ornekVeri = fs.readFileSync(path.join(sqlKlasoru, "ornek_veri", "ornek_veri.sql"), "utf8");
parcalar.push("-- Kaynak: sql/ornek_veri/ornek_veri.sql", ornekVeri.trim(), "");

parcalar.push("COMMIT;", "");

fs.writeFileSync(ciktiDosyasi, parcalar.join("\n"));
console.log(
  "sql/otel_tam.sql oluşturuldu: " + migrationlar.length + " migration, " + sqlDosyalari.length + " SQL dosyası ve örnek veri."
);

const API = process.env.TEST_API_URL || "http://localhost:3002/api";
const ek = Date.now().toString().slice(-6);

let gecen = 0;
let kalan = 0;

type Cevap = { status: number; body: any };

const istek = async (yontem: string, yol: string, token?: string, govde?: object): Promise<Cevap> => {
  const res = await fetch(API + yol, {
    method: yontem,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: govde ? JSON.stringify(govde) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
};

const kontrol = (no: string, ad: string, tamam: boolean, detay: unknown = "") => {
  if (tamam) gecen++;
  else kalan++;
  console.log(`${tamam ? "GEÇTİ" : "KALDI"}  ${no}  ${ad}  ${tamam ? "" : JSON.stringify(detay)}`);
};

const giris = (email: string, sifre: string) => istek("POST", "/auth/giris", undefined, { email, sifre });

const kayit = (harf: string, degisen: object = {}) =>
  istek("POST", "/auth/kayit", undefined, {
    ad: "Test", soyad: "Resepsiyon", kimlik_no: "R" + harf + ek, dogum_tarihi: "1995-05-05",
    e_posta: `r${harf}${ek}@ornek.com`, telefon: "05550000000", sifre: "test123", ...degisen,
  });

const gun = (fark: number) => new Date(Date.now() + fark * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA");
const ayniAnda = (adet: number, is: () => Promise<Cevap>) => Promise.all(Array.from({ length: adet }, is));
const say = (cevaplar: Cevap[], kod: number) => cevaplar.filter((c) => c.status === kod).length;

const main = async () => {
  const Y = (await giris("admin1@otel.com", "personel123")).body.token as string;
  const R = (await giris("personel1@otel.com", "personel123")).body.token as string;
  if (!Y || !R) throw new Error("Seed kullanıcılarıyla giriş yapılamadı");
  const misafirId = (await kayit("a")).body.data.guest.id as number;
  const M = (await giris(`ra${ek}@ornek.com`, "test123")).body.token as string;

  const tipId = (await istek("POST", "/oda-tipi", Y, { ad: "Rsp " + ek, kapasite: 2, temel_fiyat: 1000 })).body.data.id;
  const hizmet = (await istek("POST", "/ekhizmet", Y, { ad: "Hizmet " + ek, fiyat: 250 })).body.yeniVeri;
  let sira = 0;
  const odaEkle = async () =>
    (await istek("POST", "/oda", Y, { oda_numarasi: "R" + sira++ + ek, kat: 8, oda_tipi_id: tipId })).body.data.id as number;
  const odaDurumu = async (id: number) =>
    (await istek("GET", "/oda", Y)).body.data.find((o: any) => o.id === id).durum as string;
  const rezerve = (oda_id: number, giris_tarihi: string, cikis_tarihi: string) =>
    istek("POST", "/rezervasyon", M, { oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi: 1 });
  const checkIn = (rezervasyon_id: number) => istek("POST", "/resepsiyon/check-in", R, { rezervasyon_id });
  const checkOut = (konaklama_id: number) =>
    istek("POST", "/resepsiyon/check-out", R, { konaklama_id, odeme_turu: "nakit" });
  const temizlik = (oda_id: number, durum: string) => istek("POST", "/resepsiyon/temizlik", R, { oda_id, durum });

  console.log("\n1. Rezervasyon");
  const oda1 = await odaEkle();
  let cler = await ayniAnda(8, () => rezerve(oda1, gun(100), gun(103)));
  kontrol("RZ1", "Aynı anda gelen 8 rezervasyondan sadece biri kabul edilir", say(cler, 201) === 1 && say(cler, 409) === 7, cler);
  let c = await rezerve(oda1, "2030-02-30", "2030-03-05");
  kontrol("RZ2", "Takvimde olmayan tarih (30 Şubat) reddedilir", c.status === 400, c);
  c = await rezerve(oda1, "2030-13-45", "2030-14-01");
  kontrol("RZ3", "Geçersiz ay 500 değil 400 döner", c.status === 400, c);
  const bakimOdasi = await odaEkle();
  await istek("PUT", "/oda/" + bakimOdasi, Y, { durum: "bakimda" });
  c = await rezerve(bakimOdasi, gun(1), gun(2));
  kontrol("RZ4", "Bakımdaki odaya rezervasyon yapılamaz", c.status === 409, c);

  console.log("\n2. Check-in");
  const oda2 = await odaEkle();
  const ileri = (await rezerve(oda2, gun(3), gun(5))).body.data.id;
  c = await checkIn(ileri);
  kontrol("CI1", "Giriş günü gelmemiş rezervasyona check-in yapılamaz", c.status === 400, c);
  const rez = (await rezerve(oda2, gun(0), gun(3))).body.data.id;
  const hareketVar = async () =>
    (await istek("GET", "/resepsiyon/bugunku-hareketler", R)).body.list.some((h: any) => h.rezervasyon_id === rez);
  kontrol("CI2", "Bugünkü giriş hareket listesinde görünür", await hareketVar());
  await istek("PUT", "/oda/" + oda2, Y, { durum: "dolu" });
  c = await checkIn(rez);
  kontrol("CI3", "Dolu odaya check-in yapılamaz", c.status === 400, c);
  await istek("PUT", "/oda/" + oda2, Y, { durum: "bos" });
  cler = await ayniAnda(4, () => checkIn(rez));
  kontrol("CI4", "Aynı anda gelen 4 check-in'den sadece biri geçer", say(cler, 201) === 1, cler);
  const konaklamaId = cler.find((x) => x.status === 201)?.body.konaklama.id;
  kontrol("CI5", "Check-in odayı dolu yapar, satır listeden düşer", (await odaDurumu(oda2)) === "dolu" && !(await hareketVar()));

  console.log("\n3. Ek hizmet ve check-out");
  c = await istek("POST", "/resepsiyon/ek-hizmet", R, { konaklama_id: konaklamaId, ek_hizmet_id: hizmet.id, adet: 2 });
  kontrol("CO1", "Ek hizmet eklenir", c.status === 201, c);
  await istek("PUT", "/ekhizmet/" + hizmet.id, Y, { ad: hizmet.ad, fiyat: 9999 });
  cler = await ayniAnda(3, () => checkOut(konaklamaId));
  const cikis = cler.find((x) => x.status === 200);
  kontrol("CO2", "Aynı anda gelen 3 check-out'tan sadece biri geçer", say(cler, 200) === 1, cler);
  kontrol("CO3", "Tutar 1 gece + eski fiyattan 2 hizmet = 1500", cikis?.body.hesaplanan_tutar === 1500, cikis);
  c = await checkOut(konaklamaId);
  kontrol("CO4", "İkinci check-out hatası message alanında döner", c.status === 400 && !!c.body.message, c);
  c = await rezerve(oda2, gun(1), gun(3));
  kontrol("CO5", "Erken çıkıştan sonra kalan geceler yeniden satılır", c.status === 201, c);

  console.log("\n4. Temizlik");
  await temizlik(oda2, "Kısmi Temizlik");
  kontrol("T1", "Kısmi temizlik odayı boşa almaz", (await odaDurumu(oda2)) === "temizlikte");
  await temizlik(oda2, "Temizlendi");
  kontrol("T2", "Temizlendi kaydı odayı boşa alır", (await odaDurumu(oda2)) === "bos");
  await temizlik(oda2, "Bakım Gerekli");
  kontrol("T3", "Bakım Gerekli kaydı odayı bakıma alır", (await odaDurumu(oda2)) === "bakimda");

  console.log("\n5. Hesap");
  c = await kayit("a", { kimlik_no: "YENI" + ek });
  kontrol("H1", "Aynı e-postayla kayıt anlaşılır mesajla reddedilir", c.status === 409 && !c.body.message.includes("prisma"), c);
  const uzun = "u".repeat(50) + ek + "@ornek.com";
  c = await kayit("u", { e_posta: uzun });
  kontrol("H2", "50 karakterden uzun e-postayla kayıt olunur", c.status === 201, c);
  await istek("PUT", "/misafir/" + misafirId, Y, { e_posta: `yeni${ek}@ornek.com` });
  c = await giris(`yeni${ek}@ornek.com`, "test123");
  kontrol("H3", "E-posta değişince yeni e-postayla giriş yapılır", c.status === 200, c);
  c = await istek("PUT", "/misafir/" + misafirId, Y, { e_posta: uzun });
  kontrol("H4", "Başkasının e-postası alınamaz", c.status === 409, c);
  c = await istek("DELETE", "/misafir/" + misafirId, Y);
  const h = await giris(`yeni${ek}@ornek.com`, "test123");
  kontrol("H5", "Rezervasyonu olan misafir silinemez, hesabı da durur", c.status === 409 && h.status === 200, [c, h]);
  const silinecek = (await kayit("s")).body.data.guest.id;
  await istek("DELETE", "/misafir/" + silinecek, Y);
  c = await giris(`rs${ek}@ornek.com`, "test123");
  kontrol("H6", "Silinen misafir giriş yapamaz", c.status === 401, c);
  c = await kayit("s");
  kontrol("H7", "Silinen misafir aynı e-postayla yeniden kayıt olur", c.status === 201, c);

  console.log(`\nSonuç: ${gecen} geçti, ${kalan} kaldı.`);
  if (kalan > 0) process.exit(1);
};

main().catch((hata) => {
  console.error("Test çalıştırılamadı:", hata.message);
  process.exit(1);
});

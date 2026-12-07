// Oda ve rezervasyon test senaryolarını çalışan API üzerinde sırayla dener.
// Kullanım: önce backend'i başlat (npm run dev), sonra: npx ts-node testler/oda_rezervasyon.test.ts
// Her çalıştırmada yeni kayıtlar eklediği için deneme veritabanında çalıştırılması önerilir.

const API = process.env.TEST_API_URL || "http://localhost:3002/api";
const ek = Date.now().toString().slice(-6);

let gecen = 0;
let kalan = 0;

type Cevap = { status: number; body: any };

const istek = async (yontem: string, yol: string, token?: string, govde?: object): Promise<Cevap> => {
  const res = await fetch(API + yol, {
    method: yontem,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: govde ? JSON.stringify(govde) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
};

const kontrol = (no: string, ad: string, cevap: Cevap, beklenenKod: number, ekKosul = true) => {
  const tamam = cevap.status === beklenenKod && ekKosul;
  if (tamam) gecen++;
  else kalan++;
  const mesaj = cevap.body?.message ? " - " + cevap.body.message : "";
  console.log(`${tamam ? "GEÇTİ" : "KALDI"}  ${no}  ${ad}  (beklenen ${beklenenKod}, gelen ${cevap.status}${mesaj})`);
};

const girisYap = async (email: string, sifre: string) => {
  const cevap = await istek("POST", "/auth/giris", undefined, { email, sifre });
  if (!cevap.body.token) throw new Error(email + " ile giriş yapılamadı");
  return cevap.body.token as string;
};

const misafirKaydet = async (harf: string) => {
  const email = `test${harf}${ek}@ornek.com`;
  const cevap = await istek("POST", "/auth/kayit", undefined, {
    ad: "Test",
    soyad: "Misafir" + harf.toUpperCase(),
    kimlik_no: "T" + harf + ek,
    dogum_tarihi: "1995-05-05",
    e_posta: email,
    telefon: "0555" + ek + "0",
    sifre: "test123",
  });
  const token = await girisYap(email, "test123");
  return { token, misafirId: cevap.body.data?.guest?.id as number };
};

const main = async () => {
  const yonetici = await girisYap("admin1@otel.com", "personel123");
  const resepsiyon = await girisYap("personel1@otel.com", "personel123");
  const misafirA = await misafirKaydet("a");
  const misafirB = await misafirKaydet("b");

  console.log("\n1. Oda tipi");
  let c = await istek("GET", "/oda-tipi");
  kontrol("OT1", "Giriş yapmadan oda tipleri listelenir", c, 200, Array.isArray(c.body.data));

  c = await istek("POST", "/oda-tipi", yonetici, { ad: "Test Tipi " + ek, kapasite: 2, temel_fiyat: 1500 });
  kontrol("OT2", "Yönetici oda tipi ekler", c, 201);
  const odaTipiId = c.body.data?.id;

  c = await istek("POST", "/oda-tipi", yonetici, { ad: "Bedava", kapasite: 2, temel_fiyat: 0 });
  kontrol("OT3", "Temel fiyatı 0 olan oda tipi reddedilir", c, 400);

  c = await istek("POST", "/oda-tipi", misafirA.token, { ad: "Yetkisiz", kapasite: 2, temel_fiyat: 100 });
  kontrol("OT4", "Misafir oda tipi ekleyemez", c, 403);

  c = await istek("POST", "/oda-tipi", undefined, { ad: "Tokensiz", kapasite: 2, temel_fiyat: 100 });
  kontrol("OT5", "Giriş yapmadan oda tipi eklenemez", c, 401);

  console.log("\n2. Oda");
  const odaNo = "T" + ek;
  c = await istek("POST", "/oda", yonetici, { oda_numarasi: odaNo, kat: 9, oda_tipi_id: odaTipiId });
  kontrol("O1", "Yönetici oda ekler", c, 201, c.body.data?.durum === "bos");
  const odaId = c.body.data?.id;

  c = await istek("POST", "/oda", yonetici, { oda_numarasi: odaNo, kat: 9, oda_tipi_id: odaTipiId });
  kontrol("O2", "Aynı oda numarası ikinci kez eklenemez", c, 409);

  c = await istek("POST", "/oda", yonetici, { oda_numarasi: "Y" + ek, kat: 9, oda_tipi_id: 999999 });
  kontrol("O3", "Olmayan oda tipine oda eklenemez", c, 400);

  c = await istek("GET", "/oda", resepsiyon);
  kontrol("O4", "Resepsiyon odaları listeler", c, 200, Array.isArray(c.body.data));

  c = await istek("GET", "/oda", misafirA.token);
  kontrol("O5", "Misafir oda listesini göremez", c, 403);

  c = await istek("PUT", "/oda/" + odaId, yonetici, { kat: 10 });
  kontrol("O6", "Yönetici odanın katını günceller", c, 200, c.body.data?.kat === 10);

  c = await istek("POST", "/oda", yonetici, { oda_numarasi: "S" + ek, kat: 9, oda_tipi_id: odaTipiId });
  c = await istek("DELETE", "/oda/" + c.body.data?.id, yonetici);
  kontrol("O7", "Rezervasyonu olmayan oda silinir", c, 200);

  console.log("\n3. Sezon fiyatı");
  c = await istek("POST", "/sezon-fiyati", yonetici, {
    oda_tipi_id: odaTipiId, baslangic_tarihi: "2030-07-01", bitis_tarihi: "2030-08-31", gecelik_fiyat: 2500,
  });
  kontrol("S1", "Yönetici yaz sezonu fiyatı ekler", c, 201);

  c = await istek("POST", "/sezon-fiyati", yonetici, {
    oda_tipi_id: odaTipiId, baslangic_tarihi: "2030-08-15", bitis_tarihi: "2030-09-15", gecelik_fiyat: 2000,
  });
  kontrol("S2", "Tarihleri çakışan ikinci sezon reddedilir", c, 409);

  c = await istek("POST", "/sezon-fiyati", yonetici, {
    oda_tipi_id: odaTipiId, baslangic_tarihi: "2030-10-10", bitis_tarihi: "2030-10-01", gecelik_fiyat: 2000,
  });
  kontrol("S3", "Bitişi başlangıçtan önce olan sezon reddedilir", c, 400);

  console.log("\n4. Boş oda arama");
  const aramaYolu = `/oda/bos?giris=2030-07-10&cikis=2030-07-13&odaTipiId=${odaTipiId}`;
  c = await istek("GET", aramaYolu, misafirA.token);
  const odaListede = (veri: any) => Array.isArray(veri) && veri.some((o: any) => o.oda_id === odaId);
  kontrol("B1", "Yeni oda boş oda aramasında çıkar", c, 200, odaListede(c.body.data));

  c = await istek("GET", "/oda/bos?giris=2030-07-13&cikis=2030-07-10", misafirA.token);
  kontrol("B2", "Çıkışı girişten önce olan arama reddedilir", c, 400);

  console.log("\n5. Rezervasyon");
  c = await istek("POST", "/rezervasyon", misafirA.token, {
    oda_id: odaId, giris_tarihi: "2030-07-10", cikis_tarihi: "2030-07-13", kisi_sayisi: 2,
  });
  kontrol("R1", "Misafir boş odaya rezervasyon yapar", c, 201, c.body.data?.durum === "onayli");
  const rezervasyonId = c.body.data?.id;

  c = await istek("GET", aramaYolu, misafirA.token);
  kontrol("R2", "Rezerve edilen oda artık boş oda aramasında çıkmaz", c, 200, !odaListede(c.body.data));

  c = await istek("POST", "/rezervasyon", misafirB.token, {
    oda_id: odaId, giris_tarihi: "2030-07-12", cikis_tarihi: "2030-07-15", kisi_sayisi: 1,
  });
  kontrol("R3", "Aynı odaya çakışan tarihte rezervasyon reddedilir (Trigger 1)", c, 409);

  c = await istek("POST", "/rezervasyon", misafirB.token, {
    oda_id: odaId, giris_tarihi: "2030-07-13", cikis_tarihi: "2030-07-15", kisi_sayisi: 1,
  });
  kontrol("R4", "Önceki misafirin çıkış günü giriş yapılabilir", c, 201);

  c = await istek("POST", "/rezervasyon", misafirA.token, {
    oda_id: odaId, giris_tarihi: "2020-01-01", cikis_tarihi: "2020-01-03", kisi_sayisi: 1,
  });
  kontrol("R5", "Geçmiş tarihe rezervasyon yapılamaz", c, 400);

  c = await istek("POST", "/rezervasyon", misafirA.token, {
    oda_id: odaId, giris_tarihi: "2030-09-01", cikis_tarihi: "2030-09-03", kisi_sayisi: 5,
  });
  kontrol("R6", "Oda kapasitesinden fazla kişi reddedilir", c, 400);

  c = await istek("POST", "/rezervasyon", misafirA.token, {
    oda_id: odaId, giris_tarihi: "2030-09-05", cikis_tarihi: "2030-09-05", kisi_sayisi: 1,
  });
  kontrol("R7", "Giriş ve çıkışı aynı gün olan rezervasyon reddedilir", c, 400);

  c = await istek("POST", "/rezervasyon", misafirA.token, {
    oda_id: 999999, giris_tarihi: "2030-09-01", cikis_tarihi: "2030-09-03", kisi_sayisi: 1,
  });
  kontrol("R8", "Olmayan odaya rezervasyon yapılamaz", c, 404);

  c = await istek("POST", "/rezervasyon", resepsiyon, {
    oda_id: odaId, giris_tarihi: "2030-09-01", cikis_tarihi: "2030-09-03", kisi_sayisi: 1,
  });
  kontrol("R9", "Resepsiyon misafir seçmeden rezervasyon yapamaz", c, 400);

  c = await istek("POST", "/rezervasyon", resepsiyon, {
    oda_id: odaId, giris_tarihi: "2030-09-01", cikis_tarihi: "2030-09-03", kisi_sayisi: 1, misafir_id: misafirB.misafirId,
  });
  kontrol("R10", "Resepsiyon misafir adına rezervasyon yapar", c, 201, c.body.data?.misafir_id === misafirB.misafirId);

  c = await istek("GET", "/rezervasyon/benim", misafirA.token);
  const benimkiler = c.body.data ?? [];
  kontrol("R11", "Misafir sadece kendi rezervasyonlarını görür", c, 200,
    benimkiler.length === 1 && benimkiler[0].id === rezervasyonId);

  console.log("\n6. İptal");
  c = await istek("PATCH", `/rezervasyon/${rezervasyonId}/iptal`, misafirB.token);
  kontrol("I1", "Misafir başkasının rezervasyonunu iptal edemez", c, 403);

  c = await istek("PATCH", `/rezervasyon/${rezervasyonId}/iptal`, misafirA.token);
  kontrol("I2", "Misafir kendi rezervasyonunu iptal eder", c, 200, c.body.data?.durum === "iptal");

  c = await istek("PATCH", `/rezervasyon/${rezervasyonId}/iptal`, misafirA.token);
  kontrol("I3", "İptal edilmiş rezervasyon tekrar iptal edilemez", c, 409);

  c = await istek("POST", "/rezervasyon", misafirB.token, {
    oda_id: odaId, giris_tarihi: "2030-07-10", cikis_tarihi: "2030-07-13", kisi_sayisi: 1,
  });
  kontrol("I4", "İptal edilen tarihlere yeniden rezervasyon yapılabilir", c, 201);

  c = await istek("DELETE", "/oda/" + odaId, yonetici);
  kontrol("I5", "Rezervasyonu olan oda silinemez", c, 409);

  c = await istek("GET", "/rapor/islem-gecmisi?tablo=rezervasyon&islem=UPDATE&limit=20", yonetici);
  const iptalLogu = (c.body.data?.kayitlar ?? []).some(
    (log: any) => log.yeni_veri?.id === rezervasyonId && log.yeni_veri?.durum === "iptal"
  );
  kontrol("I6", "İptal işlemi işlem geçmişine yazılır (Trigger 3)", c, 200, iptalLogu);

  console.log(`\nSonuç: ${gecen} geçti, ${kalan} kaldı.`);
  if (kalan > 0) process.exit(1);
};

main().catch((hata) => {
  console.error("Test çalıştırılamadı:", hata.message);
  process.exit(1);
});

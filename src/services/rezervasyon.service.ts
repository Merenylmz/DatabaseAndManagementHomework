import * as rezervasyonRepository from "../repositories/rezervasyon.repository";
import * as konaklamaRepository from "../repositories/konaklama.repository";
import * as kullaniciRepository from "../repositories/kullanici.repository";
import * as misafirRepository from "../repositories/misafir.repository";
import * as odaRepository from "../repositories/oda.repository";
import { transactionIcinde } from "../repositories/ortak";
import { RezervasyonEkle } from "../dtos/rezervasyon.dto";
import { rezervasyonOnayMailiGonder } from "../utils/mail";

const hata = (mesaj: string, statusCode: number) => Object.assign(new Error(mesaj), { statusCode });

// Token'da sadece kullanıcı id'si var, misafir id'sini kullanici tablosundan buluyoruz
const kendiMisafirId = async (kullaniciId: number) => {
  const kullanici = await kullaniciRepository.idIleBul(kullaniciId);
  if (!kullanici?.misafir_id) throw hata("Bu hesaba bağlı misafir kaydı yok", 400);
  return kullanici.misafir_id;
};

// Misafir kendi adına rezervasyon yapar, resepsiyon ve yönetici misafir_id göndermek zorunda
const misafirIdBul = async (kullaniciId: number, rol: string, gelenMisafirId?: number) => {
  if (rol === "misafir") return await kendiMisafirId(kullaniciId);

  if (!gelenMisafirId) throw hata("misafir_id gönderilmeli", 400);
  const misafir = await misafirRepository.idIleBul(gelenMisafirId);
  if (!misafir) throw hata("Misafir bulunamadı", 404);
  return misafir.id;
};

const rezervasyonOlustur = async (veri: RezervasyonEkle, kullaniciId: number, rol: string) => {
  if (veri.cikis_tarihi <= veri.giris_tarihi) throw hata("Çıkış tarihi girişten sonra olmalı", 400);
  // en-CA bugünün tarihini YYYY-AA-GG biçiminde verir, gelen tarihle yazı olarak karşılaştırılabilir
  const bugun = new Date().toLocaleDateString("en-CA");
  if (veri.giris_tarihi < bugun) throw hata("Geçmiş bir tarihe rezervasyon yapılamaz", 400);

  const misafirId = await misafirIdBul(kullaniciId, rol, veri.misafir_id);

  const oda = await odaRepository.tipiyleBul(veri.oda_id);
  if (!oda) throw hata("Oda bulunamadı", 404);
  if (oda.durum === "bakimda") throw hata("Bu oda bakımda, rezervasyon yapılamaz", 409);
  if (veri.kisi_sayisi > oda.oda_tipi.kapasite) {
    throw hata(`Bu oda en fazla ${oda.oda_tipi.kapasite} kişiliktir`, 400);
  }

  try {
    const rezervasyon = await rezervasyonRepository.ekle({
      misafir_id: misafirId,
      oda_id: veri.oda_id,
      giris_tarihi: new Date(veri.giris_tarihi),
      cikis_tarihi: new Date(veri.cikis_tarihi),
      kisi_sayisi: veri.kisi_sayisi,
      // Ayrı bir onay adımı yok, check-in sadece onaylı rezervasyonu kabul ediyor
      durum: "onayli",
    });
    const misafir = await misafirRepository.idIleBul(misafirId);
    if (misafir?.e_posta) {
      void rezervasyonOnayMailiGonder({
        aliciEmail: misafir.e_posta,
        misafirAdSoyad: `${misafir.ad} ${misafir.soyad}`,
        rezervasyonId: rezervasyon.id,
        odaNumarasi: oda.oda_numarasi,
        odaTipi: oda.oda_tipi.ad,
        girisTarihi: veri.giris_tarihi,
        cikisTarihi: veri.cikis_tarihi,
        kisiSayisi: veri.kisi_sayisi,
      }).catch((err) => {
        console.error("Rezervasyon onay e-postası gönderilemedi:", err);
      });
    }
    return rezervasyon;
  } catch (error: any) {
    if (String(error?.message).includes("Oda bu tarihlerde dolu")) {
      throw hata("Oda bu tarihlerde dolu", 409);
    }
    throw error;
  }
};

// Kayıt silinmez, durumu "iptal" olur. Böylece geçmiş ve log korunur.
const rezervasyonIptal = async (id: number, kullaniciId: number, rol: string) => {
  if (!Number.isInteger(id) || id <= 0) throw hata("Geçersiz id", 400);

  const misafirId = rol === "misafir" ? await kendiMisafirId(kullaniciId) : null;

  return await transactionIcinde(async (tx) => {
    await rezervasyonRepository.kilitle(id, tx);
    const rezervasyon = await rezervasyonRepository.konaklamalariylaBul(id, tx);
    if (!rezervasyon) throw hata("Rezervasyon bulunamadı", 404);

    // Misafir sadece kendi rezervasyonunu iptal edebilir
    if (misafirId !== null && rezervasyon.misafir_id !== misafirId) {
      throw hata("Bu rezervasyon size ait değil", 403);
    }

    if (rezervasyon.durum === "iptal") throw hata("Rezervasyon zaten iptal edilmiş", 409);
    if (rezervasyon.durum === "tamamlandi") throw hata("Tamamlanmış rezervasyon iptal edilemez", 409);
    if (rezervasyon.konaklamalar.length > 0) throw hata("Check-in yapılmış rezervasyon iptal edilemez", 409);

    return await rezervasyonRepository.durumGuncelle(id, "iptal", tx);
  });
};

const rezervasyonlarim = async (kullaniciId: number) => {
  const misafirId = await kendiMisafirId(kullaniciId);
  return await rezervasyonRepository.misafirinkileriGetir(misafirId);
};

// Çıkışı yapılmış konaklamalar, ödemeleri ve aldığı ek hizmetlerle birlikte
const gecmisKonaklamalar = async (kullaniciId: number) => {
  const misafirId = await kendiMisafirId(kullaniciId);
  return await konaklamaRepository.misafirinGecmisi(misafirId);
};

export { rezervasyonOlustur, rezervasyonIptal, rezervasyonlarim, gecmisKonaklamalar };

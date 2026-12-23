import { OdaEkle, OdaGuncelle } from "../dtos/oda.dto";
import * as odaRepository from "../repositories/oda.repository";
import * as odaTipiRepository from "../repositories/odaTipi.repository";
import * as rezervasyonRepository from "../repositories/rezervasyon.repository";
import * as temizlikRepository from "../repositories/temizlik.repository";

const hata = (mesaj: string, statusCode: number) => Object.assign(new Error(mesaj), { statusCode });

const odaBul = async (id: number) => {
  if (!Number.isInteger(id) || id <= 0) throw hata("Geçersiz id", 400);
  const oda = await odaRepository.idIleBul(id);
  if (!oda) throw hata("Oda bulunamadı", 404);
  return oda;
};

// Eklemede ve güncellemede aynı iki kontrol gerekiyor
const kontrolEt = async (veri: OdaGuncelle, haricId?: number) => {
  if (veri.oda_tipi_id !== undefined) {
    const odaTipi = await odaTipiRepository.idIleBul(veri.oda_tipi_id);
    if (!odaTipi) throw hata("Seçilen oda tipi bulunamadı", 400);
  }
  if (veri.oda_numarasi !== undefined) {
    const ayniNumara = await odaRepository.numaraIleBul(veri.oda_numarasi);
    if (ayniNumara && ayniNumara.id !== haricId) throw hata("Bu oda numarası zaten kullanılıyor", 409);
  }
};

const odalariGetir = async () => {
  return await odaRepository.hepsiniGetir();
};

const odaEkle = async (veri: OdaEkle) => {
  await kontrolEt(veri);
  return await odaRepository.ekle(veri);
};

const odaGuncelle = async (id: number, veri: OdaGuncelle) => {
  await odaBul(id);
  await kontrolEt(veri, id);
  return await odaRepository.guncelle(id, veri);
};

const odaSil = async (id: number) => {
  await odaBul(id);

  // Geçmiş kayıtları kaybetmemek için rezervasyonu veya temizlik kaydı olan oda silinmez
  const rezervasyonSayisi = await rezervasyonRepository.odayaGoreSay(id);
  const temizlikSayisi = await temizlikRepository.odayaGoreSay(id);
  if (rezervasyonSayisi + temizlikSayisi > 0) {
    throw hata("Bu odanın rezervasyon veya temizlik kaydı var, silinemez. Gerekirse durumunu 'bakimda' yapın", 409);
  }

  return await odaRepository.sil(id);
};

const bosOdalariAra = async (giris: string, cikis: string, odaTipiId?: number) => {
  return await odaRepository.bosOdalar(giris, cikis, odaTipiId);
};

export { odalariGetir, odaEkle, odaGuncelle, odaSil, bosOdalariAra };

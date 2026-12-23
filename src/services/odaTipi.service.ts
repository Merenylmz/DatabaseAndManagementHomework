import * as odaTipiRepository from "../repositories/odaTipi.repository";
import * as odaRepository from "../repositories/oda.repository";
import * as sezonFiyatiRepository from "../repositories/sezonFiyati.repository";
import { transactionIcinde } from "../repositories/ortak";
import { OdaTipiEkle, OdaTipiGuncelle } from "../dtos/odaTipi.dto";

// errorHandler, hatadaki statusCode'a bakarak cevap kodunu seçer
const hata = (mesaj: string, statusCode: number) => Object.assign(new Error(mesaj), { statusCode });

const odaTipiBul = async (id: number) => {
  if (!Number.isInteger(id) || id <= 0) throw hata("Geçersiz id", 400);
  const odaTipi = await odaTipiRepository.idIleBul(id);
  if (!odaTipi) throw hata("Oda tipi bulunamadı", 404);
  return odaTipi;
};

const odaTipleriniGetir = async () => {
  return await odaTipiRepository.hepsiniGetir();
};

const odaTipiEkle = async (veri: OdaTipiEkle) => {
  return await odaTipiRepository.ekle(veri);
};

const odaTipiGuncelle = async (id: number, veri: OdaTipiGuncelle) => {
  await odaTipiBul(id);
  return await odaTipiRepository.guncelle(id, veri);
};

const odaTipiSil = async (id: number) => {
  await odaTipiBul(id);

  // Bu tipe bağlı oda varsa silmeye izin verme
  const odaSayisi = await odaRepository.tipeGoreSay(id);
  if (odaSayisi > 0) throw hata(`Bu oda tipine bağlı ${odaSayisi} oda var, önce onları silin`, 409);

  // Sezon fiyatları bu tipe ait, onlarla birlikte tek transaction'da sil
  return await transactionIcinde(async (tx) => {
    await sezonFiyatiRepository.tipeGoreSil(id, tx);
    return await odaTipiRepository.sil(id, tx);
  });
};

export { odaTipleriniGetir, odaTipiEkle, odaTipiGuncelle, odaTipiSil };

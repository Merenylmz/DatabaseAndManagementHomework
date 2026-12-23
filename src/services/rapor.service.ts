import * as raporRepository from "../repositories/rapor.repository";
import * as islemLogRepository from "../repositories/islemLog.repository";
import { IslemGecmisiFiltre } from "../dtos/rapor.dto";

const odaDurumlari = async () => {
  const odalar = await raporRepository.odaDurumlari();
  return odalar.sort((a, b) => a.oda_numarasi.localeCompare(b.oda_numarasi, "tr", { numeric: true }));
};

const aylikRapor = async (yil: number, ay: number) => {
  // NUMERIC değerler JSON'da yazı olarak gitmesin diye sayıya çevriliyor
  const r = await raporRepository.aylikRapor(yil, ay);
  return {
    yil,
    ay,
    toplam_oda: r.toplam_oda,
    gun_sayisi: r.gun_sayisi,
    dolu_gece: r.dolu_gece,
    doluluk_orani: Number(r.doluluk_orani ?? 0),
    gelir: Number(r.gelir),
  };
};

// Log tablosu hızla büyüdüğü için hepsini değil, istenen sayfayı en yeniden başlayarak getiriyoruz
const islemGecmisi = async ({ tablo, islem, sayfa, limit }: IslemGecmisiFiltre) => {
  const where = { tablo_adi: tablo, islem_turu: islem };
  const [kayitlar, toplam] = await islemLogRepository.sayfaGetir(where, (sayfa - 1) * limit, limit);
  return { kayitlar, toplam, sayfa, limit, toplam_sayfa: Math.ceil(toplam / limit) };
};

export { odaDurumlari, aylikRapor, islemGecmisi };

import { OdemeTuru } from '@prisma/client';
import * as ekHizmetRepository from "../repositories/ekHizmet.repository";
import * as islemLogRepository from "../repositories/islemLog.repository";
import * as konaklamaRepository from "../repositories/konaklama.repository";
import * as kullaniciRepository from "../repositories/kullanici.repository";
import * as odaRepository from "../repositories/oda.repository";
import * as odemeRepository from "../repositories/odeme.repository";
import * as rezervasyonRepository from "../repositories/rezervasyon.repository";
import * as temizlikRepository from "../repositories/temizlik.repository";
import { transactionIcinde } from "../repositories/ortak";

const gunlukResepsiyonIslemleriniGetir = async() => {
    return await konaklamaRepository.bugunkuHareketler();
}

const checkInService = async(rezervasyonId: number, kullaniciId: number, bodyPersonalId?: number) => {
    const reservation = await rezervasyonRepository.konaklamalariylaBul(rezervasyonId);

    if (!reservation) {
        throw new Error('Rezervasyon Bulanamadı.');
    }
    if (reservation.durum != 'onayli') {
        throw new Error('Sadece Onaylı Rezervasyonlar Check-in işlemi yapılabilir.');
    }

    if (reservation.konaklamalar.length > 0) {
        throw new Error('Bu Rezervasyon için zaten Check-in işlemi yapılmış.');
    }

    const user = await kullaniciRepository.idIleBul(kullaniciId);

    const personalId  = user?.personel_id ?? bodyPersonalId;
    if (!personalId) {
        throw new Error('İşlemi Yapılacak Personel bilgisi bulunamadı.');
    }

    return await konaklamaRepository.ekle({
        rezervasyon_id: rezervasyonId,
        personel_id: personalId,
        gerceklesen_giris: new Date()
    });
}

const konaklamaHizmetEkle = async(konaklamaId: number, ekHizmetId: number, adet: number) => {

    if (adet <= 0) {
        throw new Error('Adet bilgisi en az 1 olmalıdır.');
    }

    const accomodation = await konaklamaRepository.idIleBul(konaklamaId);

    if (!accomodation) {
        throw new Error('Konaklama Kaydı bulunamadı.');
    }

    if (accomodation.gerceklesen_cikis !== null) {
        throw new Error('Çıkışı Yapılmış bir konaklamaya ek hizmet eklenemez.');
    }

    const additionalService = await ekHizmetRepository.idIleBul(ekHizmetId);
    if (!additionalService) {
        throw new Error('Ek Hizmet Bulunamadı.');
    }

    return await konaklamaRepository.hizmetEkle({
        konaklama_id: accomodation.id,
        ek_hizmet_id: additionalService.id,
        adet,
    });
}
const temizlikKaydiEkle = async(odaId:number, kullaniciId: number, durum: string = 'Temizlendi', bodyPersonalId: number | undefined) => {

    const room = await odaRepository.idIleBul(odaId);
    if (!room) {
        throw new Error('Oda Bulunamadı.');
    }
    
    const user = await kullaniciRepository.idIleBul(kullaniciId);
    if (!user) {
        throw new Error('Temizliği Yapan personel bulunamadı');
    }

    const personalId = user?.personel_id ?? bodyPersonalId;
    if (!personalId) {
        throw new Error('Temizliği yapan personel bilgisi bulunamadı.');
    }

    const registry = await temizlikRepository.ekle({
        oda_id: odaId,
        personel_id: personalId,
        durum,
    });

    if (room.durum === 'temizlikte' && durum.toLowerCase().includes('temiz')) {
        await odaRepository.durumGuncelle(odaId, 'bos');
    }

    return registry;
}

const checkOutService = async(konaklamaId: Number, odemeTuru: OdemeTuru) =>{
    const validPaymentTypes: OdemeTuru[] = ['nakit','havale','kredi_karti'];
    if (!validPaymentTypes.includes(odemeTuru)) {
        throw new Error('Geçersiz Ödeme Türü. (Nakit, Havale/ EFT veya Kredi Kartı)');        
    }

    return await transactionIcinde(async(tx)=>{
        const accomodation = await konaklamaRepository.rezervasyonuylaBul(Number(konaklamaId), tx);

        if (!accomodation) {
            throw new Error('Konaklama kaydı bulunamadı.');
        }

        if (accomodation.gerceklesen_cikis !== null) {
            throw new Error('Bu konaklama için zaten check-out yapılmış.');
        }

        const totalAmount = await konaklamaRepository.toplamTutar(Number(konaklamaId), tx);

        const updatedAccomodation = await konaklamaRepository.cikisYap(Number(konaklamaId), tx);

        const payment = await odemeRepository.ekle({
            konaklama_id: Number(konaklamaId),
            tutar: totalAmount,
            odeme_turu: odemeTuru
        }, tx);

        await rezervasyonRepository.durumGuncelle(accomodation.rezervasyon_id, 'tamamlandi', tx);

        const updatedRoom = await odaRepository.durumGuncelle(accomodation.rezervasyon.oda_id, 'temizlikte', tx);

        return {
            konaklama: updatedAccomodation,
            hesaplanan_tutar: totalAmount,
            odeme: payment,
            oda: updatedRoom
        }
    });
}

const islemGecmisiniGetirService = async () => {
    const satirlar = await islemLogRepository.sonKayitlar(100);

    return satirlar.map((satir) =>
        Object.fromEntries(
            Object.entries(satir).map(([k, v]) => [k, typeof v === 'bigint' ? Number(v) : v])
        )
    );
};
export {gunlukResepsiyonIslemleriniGetir, checkInService, konaklamaHizmetEkle, temizlikKaydiEkle, checkOutService, islemGecmisiniGetirService};
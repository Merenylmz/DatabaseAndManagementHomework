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

const gunYazisi = (tarih: Date) => tarih.toISOString().slice(0, 10);
const bugunYazisi = () => new Date().toLocaleDateString('en-CA');

const checkInService = async(rezervasyonId: number, kullaniciId: number, bodyPersonalId?: number) => {
    const user = await kullaniciRepository.idIleBul(kullaniciId);

    const personalId  = user?.personel_id ?? bodyPersonalId;
    if (!personalId) {
        throw new Error('İşlemi Yapılacak Personel bilgisi bulunamadı.');
    }

    return await transactionIcinde(async(tx) => {
        await rezervasyonRepository.kilitle(rezervasyonId, tx);
        const reservation = await rezervasyonRepository.konaklamalariylaBul(rezervasyonId, tx);

        if (!reservation) {
            throw new Error('Rezervasyon Bulunamadı.');
        }
        if (reservation.durum !== 'onayli') {
            throw new Error('Sadece Onaylı Rezervasyonlar Check-in işlemi yapılabilir.');
        }
        if (reservation.konaklamalar.length > 0) {
            throw new Error('Bu Rezervasyon için zaten Check-in işlemi yapılmış.');
        }

        const bugun = bugunYazisi();
        if (bugun < gunYazisi(reservation.giris_tarihi)) {
            throw new Error('Giriş tarihi gelmemiş rezervasyona check-in yapılamaz.');
        }
        if (bugun >= gunYazisi(reservation.cikis_tarihi)) {
            throw new Error('Rezervasyonun tarihi geçmiş, check-in yapılamaz.');
        }

        await odaRepository.kilitle(reservation.oda_id, tx);
        const room = await odaRepository.idIleBul(reservation.oda_id, tx);
        if (room?.durum === 'dolu') {
            throw new Error('Oda şu an dolu, önce önceki misafirin çıkışı yapılmalı.');
        }
        if (room?.durum === 'temizlikte') {
            throw new Error('Oda temizlikte, önce temizlik kaydı girilmeli.');
        }
        if (room?.durum === 'bakimda') {
            throw new Error('Oda bakımda, check-in yapılamaz.');
        }

        return await konaklamaRepository.ekle({
            rezervasyon_id: rezervasyonId,
            personel_id: personalId,
            gerceklesen_giris: new Date()
        }, tx);
    });
}

const konaklamaHizmetEkle = async(konaklamaId: number, ekHizmetId: number, adet: number) => {

    if (adet <= 0) {
        throw new Error('Adet bilgisi en az 1 olmalıdır.');
    }

    const additionalService = await ekHizmetRepository.idIleBul(ekHizmetId);
    if (!additionalService) {
        throw new Error('Ek Hizmet Bulunamadı.');
    }

    return await transactionIcinde(async(tx) => {
        await konaklamaRepository.kilitle(konaklamaId, tx);
        const accomodation = await konaklamaRepository.idIleBul(konaklamaId, tx);

        if (!accomodation) {
            throw new Error('Konaklama Kaydı bulunamadı.');
        }

        if (accomodation.gerceklesen_cikis !== null) {
            throw new Error('Çıkışı Yapılmış bir konaklamaya ek hizmet eklenemez.');
        }

        return await konaklamaRepository.hizmetEkle({
            konaklama_id: accomodation.id,
            ek_hizmet_id: additionalService.id,
            adet,
            birim_fiyat: additionalService.fiyat,
        }, tx);
    });
}

const temizlikKaydiEkle = async(odaId:number, kullaniciId: number, durum: string = 'Temizlendi', bodyPersonalId: number | undefined) => {
    const user = await kullaniciRepository.idIleBul(kullaniciId);
    if (!user) {
        throw new Error('Temizliği Yapan personel bulunamadı');
    }

    const personalId = user.personel_id ?? bodyPersonalId;
    if (!personalId) {
        throw new Error('Temizliği yapan personel bilgisi bulunamadı.');
    }

    return await transactionIcinde(async(tx) => {
        await odaRepository.kilitle(odaId, tx);
        const room = await odaRepository.idIleBul(odaId, tx);
        if (!room) {
            throw new Error('Oda Bulunamadı.');
        }

        if (room.durum === 'temizlikte' && durum === 'Temizlendi') {
            await odaRepository.durumGuncelle(odaId, 'bos', tx);
        } else if (room.durum !== 'dolu' && durum === 'Bakım Gerekli') {
            await odaRepository.durumGuncelle(odaId, 'bakimda', tx);
        }

        return await temizlikRepository.ekle({
            oda_id: odaId,
            personel_id: personalId,
            durum,
        }, tx);
    });
}

const checkOutService = async(konaklamaId: Number, odemeTuru: OdemeTuru) =>{
    const validPaymentTypes: OdemeTuru[] = ['nakit','havale','kredi_karti'];
    if (!validPaymentTypes.includes(odemeTuru)) {
        throw new Error('Geçersiz Ödeme Türü. (Nakit, Havale/ EFT veya Kredi Kartı)');        
    }

    return await transactionIcinde(async(tx)=>{
        await konaklamaRepository.kilitle(Number(konaklamaId), tx);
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

        const { giris_tarihi, cikis_tarihi } = accomodation.rezervasyon;
        const enErkenCikis = new Date(giris_tarihi.getTime() + 24 * 60 * 60 * 1000);
        const bugun = new Date(bugunYazisi());
        const gercekCikis = bugun > enErkenCikis ? bugun : enErkenCikis;
        await rezervasyonRepository.tamamla(
            accomodation.rezervasyon_id,
            gercekCikis < cikis_tarihi ? gercekCikis : cikis_tarihi,
            tx
        );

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
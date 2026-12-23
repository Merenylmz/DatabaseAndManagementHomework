import * as personelRepository from "../repositories/personel.repository";

const hataOlustur = (mesaj: string, statusCode: number) => {
    const err: any = new Error(mesaj);
    err.statusCode = statusCode;
    err.status = statusCode;
    return err;
};

const personelleriGetir = async () => {
    return await personelRepository.hepsiniGetir();
};

const personelEkle = async (dataset: any) => {
    return await personelRepository.ekle({
        ad: dataset.ad,
        soyad: dataset.soyad,
        gorev: dataset.gorev,
        ise_giris_tarihi: new Date()
    });
};

const personelGuncelle = async (id: number, dataset: { ad?: string; soyad?: string; gorev?: string }) => {
    const currentPersonal = await personelRepository.idIleBul(id);
    if (!currentPersonal) {
        throw hataOlustur("Personel bulunamadı.", 404);
    }

    return await personelRepository.guncelle(id, dataset);
};

const personelSil = async (id: number) => {
    const currentPersonel = await personelRepository.idIleBul(id);
    if (!currentPersonel) {
        throw hataOlustur("Personel bulunamadı.", 404);
    }

    try {
        return await personelRepository.sil(id);
    } catch (error: any) {
        if (error?.code === 'P2003') {
            throw hataOlustur(
                "Bu personel bir kullanıcı hesabına veya temizlik kaydına bağlı olduğu için silinemez.",
                409
            );
        }
        throw error;
    }
};

export { personelleriGetir, personelEkle, personelGuncelle, personelSil };

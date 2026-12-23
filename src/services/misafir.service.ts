import * as kullaniciRepository from "../repositories/kullanici.repository";
import * as misafirRepository from "../repositories/misafir.repository";

const hataOlustur = (mesaj: string, statusCode: number) => {
    const err: any = new Error(mesaj);
    err.statusCode = statusCode;
    err.status = statusCode;
    return err;
};

const tumMisafirListele = async () => {
    return await misafirRepository.hepsiniGetir();
};

const misafirSil = async (id: number) => {
    try {
        return await misafirRepository.sil(id);
    } catch (error: any) {
        if (error?.code === 'P2003') {
            throw hataOlustur(
                'Bu misafire ait rezervasyon veya kullanıcı kaydı bulunduğu için silinemez.',
                409
            );
        }
        if (error?.code === 'P2025') {
            throw hataOlustur('Misafir bulunamadı.', 404);
        }
        throw error;
    }
};

const misafirGuncelle = async (id: number, dataset: any) => {
    return await misafirRepository.guncelle(id, dataset);
};

// Token'daki id kullanıcının id'sidir, misafir id'si kullanici tablosundan bulunur
const profilBulKullaniciId = async (kullaniciId: number) => {
    const kullanici = await kullaniciRepository.idIleBul(kullaniciId);
    if (!kullanici?.misafir_id) return null;
    return await misafirRepository.idIleBul(kullanici.misafir_id);
};

export { tumMisafirListele, misafirSil, misafirGuncelle, profilBulKullaniciId };

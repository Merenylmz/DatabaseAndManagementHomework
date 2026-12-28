import * as kullaniciRepository from "../repositories/kullanici.repository";
import * as misafirRepository from "../repositories/misafir.repository";
import { transactionIcinde } from "../repositories/ortak";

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
        return await transactionIcinde(async (tx) => {
            await kullaniciRepository.misafirinkiniSil(id, tx);
            return await misafirRepository.sil(id, tx);
        });
    } catch (error: any) {
        if (error?.code === 'P2003') {
            throw hataOlustur(
                'Bu misafire ait rezervasyon bulunduğu için silinemez.',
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
    try {
        return await transactionIcinde(async (tx) => {
            const misafir = await misafirRepository.guncelle(id, dataset, tx);
            if (dataset.e_posta) await kullaniciRepository.misafirinAdiniGuncelle(id, dataset.e_posta, tx);
            return misafir;
        });
    } catch (error: any) {
        if (error?.code === 'P2002') {
            throw hataOlustur('Bu e-posta ya da kimlik numarası başka bir kayıtta kullanılıyor.', 409);
        }
        if (error?.code === 'P2025') {
            throw hataOlustur('Misafir bulunamadı.', 404);
        }
        throw error;
    }
};

// Token'daki id kullanıcının id'sidir, misafir id'si kullanici tablosundan bulunur
const profilBulKullaniciId = async (kullaniciId: number) => {
    const kullanici = await kullaniciRepository.idIleBul(kullaniciId);
    if (!kullanici?.misafir_id) return null;
    return await misafirRepository.idIleBul(kullanici.misafir_id);
};

export { tumMisafirListele, misafirSil, misafirGuncelle, profilBulKullaniciId };

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const hataOlustur = (mesaj: string, statusCode: number) => {
    const err: any = new Error(mesaj);
    err.statusCode = statusCode;
    err.status = statusCode;
    return err;
};

const personelleriGetir = async () => {
    return await prisma.personel.findMany();
};

const personelEkle = async (dataset: any) => {
    return await prisma.personel.create({
        data: {
            ad: dataset.ad,
            soyad: dataset.soyad,
            gorev: dataset.gorev,
            ise_giris_tarihi: new Date()
        }
    });
};

const personelGuncelle = async (id: number, dataset: { ad?: string; soyad?: string; gorev?: string }) => {
    const currentPersonal = await prisma.personel.findUnique({ where: { id } });
    if (!currentPersonal) {
        throw hataOlustur("Personel bulunamadı.", 404);
    }

    return await prisma.personel.update({
        where: { id },
        data: dataset
    });
};

const personelSil = async (id: number) => {
    const currentPersonel = await prisma.personel.findUnique({ where: { id } });
    if (!currentPersonel) {
        throw hataOlustur("Personel bulunamadı.", 404);
    }

    try {
        return await prisma.personel.delete({ where: { id } });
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

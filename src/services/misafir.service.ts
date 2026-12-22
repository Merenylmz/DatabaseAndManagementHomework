import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const hataOlustur = (mesaj: string, statusCode: number) => {
    const err: any = new Error(mesaj);
    err.statusCode = statusCode;
    err.status = statusCode;
    return err;
};

const tumMisafirListele = async () => {
    return await prisma.misafir.findMany();
};

const misafirSil = async (id: number) => {
    try {
        return await prisma.misafir.delete({ where: { id } });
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
    return await prisma.misafir.update({ where: { id }, data: dataset });
};

const profilBulKullaniciId = async (kullanicisiId: number) => {
    return await prisma.misafir.findFirst({ where: { id: kullanicisiId } });
};

export { tumMisafirListele, misafirSil, misafirGuncelle, profilBulKullaniciId };

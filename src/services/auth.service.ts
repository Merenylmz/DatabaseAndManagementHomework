import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/jwt';
import * as kullaniciRepository from "../repositories/kullanici.repository";
import * as misafirRepository from "../repositories/misafir.repository";
import { transactionIcinde } from "../repositories/ortak";


const misafirKayitOlService = async(veri: any) =>{
    const hashedPassword = await bcrypt.hash(veri.sifre, 10);

    const newAccount = await transactionIcinde(async(tx)=>{
        const user = await kullaniciRepository.ekle({
            kullanici_adi: veri.e_posta || veri.kullanici_adi,
            sifre_hash: hashedPassword,
            rol: "misafir",
        }, tx);

        const guest = await misafirRepository.ekle({
            ad: veri.ad,
            soyad: veri.soyad,
            kimlik_no: veri.kimlik_no,
            dogum_tarihi: veri.dogum_tarihi,
            e_posta: veri.e_posta,
            telefon: veri.telefon,
            kullanici: {
                connect: {id: user.id}
            }
        }, tx);
        return {user, guest};
    }).catch((error: any) => {
        if (error?.code === 'P2002') {
            throw Object.assign(new Error('Bu e-posta ya da kimlik numarasıyla kayıtlı bir hesap zaten var.'), { statusCode: 409 });
        }
        throw error;
    });

    return newAccount;
};

const girisYapService = async(email: string, sifre: string) =>{
    const user = await kullaniciRepository.kullaniciAdiIleBul(email);
    if (!user) {
        throw new Error("Bu E-Posta Adresiyle uyumlu bir hesap bulunamadı.");
    }

    const isItPasswordCorrect = await bcrypt.compare(sifre, user.sifre_hash);
    if (!isItPasswordCorrect) {
        throw new Error('Hatalı Şifre Girdiniz.');
    }

    const token = jwt.sign({id: user.id, rol: user.rol, email: user.kullanici_adi}, 
        JWT_SECRET, {expiresIn: '12h'});
    

    return {
        message: "Giriş işlemi Başarılı",
        token: token,
        user_info: {
            id: user.id,
            rol: user.rol,
            email: user.kullanici_adi
        }
    };
};


export {misafirKayitOlService, girisYapService};

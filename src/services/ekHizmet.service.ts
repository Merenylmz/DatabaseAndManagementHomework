import * as ekHizmetRepository from "../repositories/ekHizmet.repository";

type ekHizmetSetType = {ad: string, fiyat: number};

const ekHizmetleriGetir = async()=>{
    return await ekHizmetRepository.hepsiniGetir();
}


const ekHizmetEkle = async(dataset: ekHizmetSetType)=>{
    return await ekHizmetRepository.ekle({ad: dataset.ad, fiyat: dataset.fiyat});
}


const ekHizmetGuncelle = async (id: number, dataset: ekHizmetSetType) => {
    const currentServices = await ekHizmetRepository.idIleBul(id);
    if (!currentServices) {throw new Error("Güncellenmek istenen hizmet bulunamadı")}

    return await ekHizmetRepository.guncelle(id, dataset);
}


const ekHizmetSil = async(id: number) =>{
    const currentServices = await ekHizmetRepository.idIleBul(id);
    if (!currentServices) {throw new Error("Güncellenmek istenen hizmet bulunamadı")}

    return await ekHizmetRepository.sil(id);
}

export {ekHizmetleriGetir, ekHizmetEkle, ekHizmetGuncelle, ekHizmetSil};
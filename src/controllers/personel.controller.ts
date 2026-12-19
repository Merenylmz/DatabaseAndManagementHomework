import { Request, Response } from 'express';
import * as personelService from '../services/personal.service';

const personelListele = async (req: Request, res: Response) => {
    try {
        const data = await personelService.personelleriGetir();
        res.status(200).json({ veri: data, status: true });
    } catch (error: any) {
        res.status(error.statusCode || 500).json({ message: error.message || "Sunucu hatası", status: false });
    }
};

const personelEkle = async (req: Request, res: Response) => {
    try {
        const data = await personelService.personelEkle(req.body);
        res.status(201).json({ veri: data, status: true });
    } catch (error: any) {
        res.status(error.statusCode || 400).json({ message: error.message || "Personel eklenemedi", status: false });
    }
};

const personelGuncelle = async (req: Request, res: Response) => {
    try {
        const id = parseInt((req.params as any).id);
        const data = await personelService.personelGuncelle(id, req.body);
        res.status(200).json({ veri: data, status: true });
    } catch (error: any) {
        res.status(error.statusCode || 400).json({ message: error.message || "Personel güncellenemedi", status: false });
    }
};

const personelSil = async (req: Request, res: Response) => {
    try {
        const id = parseInt((req.params as any).id);
        await personelService.personelSil(id);
        res.status(200).json({ status: true, message: "Personel kaydı silindi." });
    } catch (error: any) {
        res.status(error.statusCode || 500).json({ message: error.message || "Personel silinemedi", status: false });
    }
};

export { personelListele, personelEkle, personelGuncelle, personelSil };

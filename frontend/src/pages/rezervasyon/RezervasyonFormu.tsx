import axios from 'axios'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'

// Arama sonucundaki satırdan formun ihtiyaç duyduğu alanlar
type SecilenOda = {
  oda_id: number
  oda_numarasi: string
  oda_tipi: string
  kat: number
  kapasite: number
  temel_fiyat: string
}

type Props = {
  oda: SecilenOda
  giris: string
  cikis: string
  // Rezervasyon oluşunca ya da oda dolu çıkınca arama sayfası listeyi yeniler
  sonuc: (basarili: boolean, mesaj: string) => void
  vazgec: () => void
}

const GUN = 24 * 60 * 60 * 1000

const tarihYaz = (tarih: string) => new Date(`${tarih}T00:00`).toLocaleDateString('tr-TR')

function RezervasyonFormu({ oda, giris, cikis, sonuc, vazgec }: Props) {
  const [kisiSayisi, setKisiSayisi] = useState(1)
  const [hata, setHata] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  const geceSayisi = Math.round((Date.parse(cikis) - Date.parse(giris)) / GUN)
  const tahminiToplam = geceSayisi * Number(oda.temel_fiyat)

  // Dar ekranda kart panonun üstünde kalır, seçilen oda görünsün diye forma kaydırılır
  const kutu = useRef<HTMLFormElement>(null)
  useEffect(() => {
    kutu.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  const onayla = async (e: FormEvent) => {
    e.preventDefault()
    setHata(null)
    setGonderiliyor(true)
    try {
      await api.post('/rezervasyon', {
        oda_id: oda.oda_id,
        giris_tarihi: giris,
        cikis_tarihi: cikis,
        kisi_sayisi: kisiSayisi,
      })
      sonuc(true, `Oda ${oda.oda_numarasi} için rezervasyonunuz oluşturuldu.`)
    } catch (err) {
      // 409: Trigger 1 çakışmayı yakaladı, yani oda bu arada başkası tarafından alındı
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        sonuc(false, hataMesaji(err))
      } else {
        setHata(hataMesaji(err))
      }
    } finally {
      setGonderiliyor(false)
    }
  }

  return (
    <form className="secim" onSubmit={onayla} ref={kutu}>
      <div className="secim-oda">
        <span className="buyuk">{oda.oda_numarasi}</span>
        <span className="soluk">
          {oda.oda_tipi}, {oda.kapasite} kişilik, {oda.kat}. kat
        </span>
      </div>

      <div className="satirlar">
        <div className="satir">
          <span>
            {tarihYaz(giris)} – {tarihYaz(cikis)}
          </span>
          <span className="dolgu" />
          <span className="tutar">{geceSayisi} gece</span>
        </div>
        <div className="satir">
          <span>Gecelik temel fiyat</span>
          <span className="dolgu" />
          <span className="tutar">{Number(oda.temel_fiyat).toLocaleString('tr-TR')} ₺</span>
        </div>
        <div className="satir toplam">
          <span>Tahmini toplam</span>
          <span className="dolgu" />
          <span className="tutar">{tahminiToplam.toLocaleString('tr-TR')} ₺</span>
        </div>
      </div>
      <p className="soluk kucuk">Kesin tutar, her gecenin sezon fiyatına göre çıkışta hesaplanır.</p>

      <label className="alan">
        <span>Kişi sayısı (en fazla {oda.kapasite})</span>
        <input
          type="number"
          min={1}
          max={oda.kapasite}
          value={kisiSayisi}
          onChange={(e) => setKisiSayisi(Number(e.target.value))}
          required
        />
      </label>

      {hata && <p className="hata">{hata}</p>}

      <div className="dugmeler">
        <button type="submit" className="ana-dugme" disabled={gonderiliyor}>
          {gonderiliyor ? 'Gönderiliyor...' : 'Bu odayı ayır'}
        </button>
        <button type="button" className="metin-dugme" onClick={vazgec} disabled={gonderiliyor}>
          Anahtarı geri as
        </button>
      </div>
    </form>
  )
}

export default RezervasyonFormu

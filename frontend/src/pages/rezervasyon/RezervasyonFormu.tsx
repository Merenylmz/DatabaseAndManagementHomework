import axios from 'axios'
import { useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'

// Arama sonucundaki satırdan formun ihtiyaç duyduğu alanlar
type SecilenOda = {
  oda_id: number
  oda_numarasi: string
  oda_tipi: string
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
    <form className="rezervasyon-kutu" onSubmit={onayla}>
      <h2>Rezervasyonu onaylayın</h2>
      <p>
        <b>Oda {oda.oda_numarasi}</b> · {oda.oda_tipi} · {tarihYaz(giris)} – {tarihYaz(cikis)} · {geceSayisi} gece
      </p>
      <p>
        Gecelik temel fiyat: {Number(oda.temel_fiyat).toLocaleString('tr-TR')} ₺
        <br />
        <small className="soluk">Kesin tutar, sezon fiyatına göre çıkışta hesaplanır.</small>
      </p>

      <label>
        Kişi sayısı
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
          {gonderiliyor ? 'Gönderiliyor...' : 'Onayla'}
        </button>
        <button type="button" onClick={vazgec} disabled={gonderiliyor}>
          Vazgeç
        </button>
      </div>
    </form>
  )
}

export default RezervasyonFormu

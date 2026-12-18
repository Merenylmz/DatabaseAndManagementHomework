import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'
import './Yonetim.css'

type EkHizmet = {
  id: number
  ad: string
  fiyat: number | string
}

function EkHizmetYonetimiSayfasi() {
  const [hizmetler, setHizmetler] = useState<EkHizmet[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [mesaj, setMesaj] = useState<string | null>(null)

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [ad, setAd] = useState('')
  const [fiyat, setFiyat] = useState('')
  const [kaydediliyor, setKaydediliyor] = useState(false)

  const listele = useCallback(async () => {
    setYukleniyor(true)
    setHata(null)
    try {
      const cevap = await api.get<{ veriler?: EkHizmet[]; data?: EkHizmet[] }>('/ekhizmet')
      setHizmetler(cevap.data.veriler ?? cevap.data.data ?? [])
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    void listele()
  }, [listele])

  const formuSifirla = () => {
    setDuzenlenenId(null)
    setAd('')
    setFiyat('')
  }

  const duzenleSec = (h: EkHizmet) => {
    setDuzenlenenId(h.id)
    setAd(h.ad)
    setFiyat(String(h.fiyat))
    setMesaj(null)
    setHata(null)
  }

  const kaydet = async (e: FormEvent) => {
    e.preventDefault()
    setMesaj(null)
    setHata(null)
    setKaydediliyor(true)

    try {
      const govde = { ad: ad.trim(), fiyat: Number(fiyat) }
      if (duzenlenenId !== null) {
        await api.put(`/ekhizmet/${duzenlenenId}`, govde)
        setMesaj('Ek hizmet güncellendi.')
      } else {
        await api.post('/ekhizmet', govde)
        setMesaj('Yeni ek hizmet eklendi.')
      }
      formuSifirla()
      await listele()
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setKaydediliyor(false)
    }
  }

  const sil = async (h: EkHizmet) => {
    if (!window.confirm(`"${h.ad}" hizmetini silmek istediğinize emin misiniz?`)) return
    setMesaj(null)
    setHata(null)
    try {
      await api.delete(`/ekhizmet/${h.id}`)
      setMesaj('Ek hizmet silindi.')
      if (duzenlenenId === h.id) formuSifirla()
      await listele()
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }

  return (
    <main className="sayfa">
      <div className="yonetim-baslik">
        <div>
          <h1>Ek hizmet yönetimi</h1>
          <p className="soluk" style={{ margin: '0.2rem 0 0' }}>
            Otelde sunulan ek hizmetleri ve ücretlerini yönetin
          </p>
        </div>
        <button type="button" onClick={() => void listele()} disabled={yukleniyor}>
          Yenile
        </button>
      </div>

      <section className="yonetim-kart">
        <h2>{duzenlenenId !== null ? `Ek hizmeti düzenle (#${duzenlenenId})` : 'Yeni ek hizmet ekle'}</h2>
        <form className="yonetim-form" onSubmit={kaydet}>
          <div className="yonetim-alan">
            <label htmlFor="hizmetAd">Hizmet Adı</label>
            <input
              id="hizmetAd"
              type="text"
              value={ad}
              onChange={(e) => setAd(e.target.value)}
              placeholder="Örn. Kahvaltı, Spa, Havaalanı Transferi"
              required
              minLength={2}
            />
          </div>

          <div className="yonetim-alan">
            <label htmlFor="hizmetFiyat">Fiyat (₺)</label>
            <input
              id="hizmetFiyat"
              type="number"
              min={1}
              step="0.01"
              value={fiyat}
              onChange={(e) => setFiyat(e.target.value)}
              placeholder="Örn. 350"
              required
            />
          </div>

          <div className="yonetim-aksiyonlar">
            <button type="submit" className="btn-birincil" disabled={kaydediliyor}>
              {kaydediliyor ? 'Kaydediliyor...' : duzenlenenId !== null ? 'Güncelle' : 'Ekle'}
            </button>
            {duzenlenenId !== null && (
              <button type="button" onClick={formuSifirla}>
                Vazgeç
              </button>
            )}
          </div>
        </form>

        {mesaj && <p className="basarili">{mesaj}</p>}
        {hata && <p className="hata">{hata}</p>}
      </section>

      <section className="yonetim-kart">
        <h2>Mevcut ek hizmetler</h2>
        {yukleniyor ? (
          <p className="soluk">Yükleniyor...</p>
        ) : hizmetler.length === 0 ? (
          <p className="soluk">Henüz kayıtlı ek hizmet bulunmuyor.</p>
        ) : (
          <div className="tablo-sarici">
            <table className="yonetim-tablo">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Hizmet Adı</th>
                  <th>Fiyat</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {hizmetler.map((h) => (
                  <tr key={h.id}>
                    <td>#{h.id}</td>
                    <td>{h.ad}</td>
                    <td>{Number(h.fiyat).toLocaleString('tr-TR')} ₺</td>
                    <td>
                      <div className="yonetim-aksiyonlar">
                        <button type="button" onClick={() => duzenleSec(h)}>
                          Düzenle
                        </button>
                        <button type="button" className="btn-tehlike" onClick={() => void sil(h)}>
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default EkHizmetYonetimiSayfasi
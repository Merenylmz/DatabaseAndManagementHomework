import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'
import './Yonetim.css'

type Personel = {
  id: number
  ad: string
  soyad: string
  gorev: string
  ise_giris_tarihi?: string
}

const tarihFormatla = (deger?: string) => {
  if (!deger) return '-'
  const t = new Date(deger)
  return Number.isNaN(t.getTime()) ? deger : t.toLocaleDateString('tr-TR')
}

function PersonelYonetimiSayfasi() {
  const [personeller, setPersoneller] = useState<Personel[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [mesaj, setMesaj] = useState<string | null>(null)

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [ad, setAd] = useState('')
  const [soyad, setSoyad] = useState('')
  const [gorev, setGorev] = useState('')
  const [kaydediliyor, setKaydediliyor] = useState(false)

  const listele = useCallback(async () => {
    setYukleniyor(true)
    setHata(null)
    try {
      const cevap = await api.get<{ veri?: Personel[]; data?: Personel[] }>('/personel')
      setPersoneller(cevap.data.veri ?? cevap.data.data ?? [])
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
    setSoyad('')
    setGorev('')
  }

  const duzenleSec = (p: Personel) => {
    setDuzenlenenId(p.id)
    setAd(p.ad)
    setSoyad(p.soyad)
    setGorev(p.gorev)
    setMesaj(null)
    setHata(null)
  }

  const kaydet = async (e: FormEvent) => {
    e.preventDefault()
    setMesaj(null)
    setHata(null)
    setKaydediliyor(true)

    try {
      const govde = { ad: ad.trim(), soyad: soyad.trim(), gorev: gorev.trim() }
      if (duzenlenenId !== null) {
        await api.put(`/personel/${duzenlenenId}`, govde)
        setMesaj('Personel bilgileri güncellendi.')
      } else {
        await api.post('/personel', govde)
        setMesaj('Yeni personel eklendi.')
      }
      formuSifirla()
      await listele()
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setKaydediliyor(false)
    }
  }

  const sil = async (p: Personel) => {
    if (!window.confirm(`${p.ad} ${p.soyad} adlı personeli silmek istediğinize emin misiniz?`)) return
    setMesaj(null)
    setHata(null)
    try {
      await api.delete(`/personel/${p.id}`)
      setMesaj('Personel silindi.')
      if (duzenlenenId === p.id) formuSifirla()
      await listele()
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }

  return (
    <main className="sayfa">
      <div className="yonetim-baslik">
        <div>
          <h1>Personel yönetimi</h1>
          <p className="soluk" style={{ margin: '0.2rem 0 0' }}>
            Otel personel kayıtlarını ekleyin, güncelleyin veya kaldırın
          </p>
        </div>
        <button type="button" onClick={() => void listele()} disabled={yukleniyor}>
          Yenile
        </button>
      </div>

      <section className="yonetim-kart">
        <h2>{duzenlenenId !== null ? `Personeli düzenle (#${duzenlenenId})` : 'Yeni personel ekle'}</h2>
        <form className="yonetim-form" onSubmit={kaydet}>
          <div className="yonetim-alan">
            <label htmlFor="personelAd">Ad</label>
            <input
              id="personelAd"
              type="text"
              value={ad}
              onChange={(e) => setAd(e.target.value)}
              required
              minLength={2}
            />
          </div>

          <div className="yonetim-alan">
            <label htmlFor="personelSoyad">Soyad</label>
            <input
              id="personelSoyad"
              type="text"
              value={soyad}
              onChange={(e) => setSoyad(e.target.value)}
              required
              minLength={2}
            />
          </div>

          <div className="yonetim-alan">
            <label htmlFor="personelGorev">Görev</label>
            <input
              id="personelGorev"
              type="text"
              value={gorev}
              onChange={(e) => setGorev(e.target.value)}
              placeholder="Örn. Resepsiyonist, Kat Görevlisi"
              required
              minLength={2}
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
        <h2>Personel listesi</h2>
        {yukleniyor ? (
          <p className="soluk">Yükleniyor...</p>
        ) : personeller.length === 0 ? (
          <p className="soluk">Kayıtlı personel bulunmuyor.</p>
        ) : (
          <div className="tablo-sarici">
            <table className="yonetim-tablo">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ad Soyad</th>
                  <th>Görev</th>
                  <th>İşe Giriş</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {personeller.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.id}</td>
                    <td>{p.ad} {p.soyad}</td>
                    <td>{p.gorev}</td>
                    <td>{tarihFormatla(p.ise_giris_tarihi)}</td>
                    <td>
                      <div className="yonetim-aksiyonlar">
                        <button type="button" onClick={() => duzenleSec(p)}>
                          Düzenle
                        </button>
                        <button type="button" className="btn-tehlike" onClick={() => void sil(p)}>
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

export default PersonelYonetimiSayfasi
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'
import './Yonetim.css'

type Misafir = {
  id: number
  ad: string
  soyad: string
  kimlik_no: string
  dogum_tarihi?: string
  telefon: string
  e_posta: string
}

const inputTarih = (deger?: string) => {
  if (!deger) return ''
  const t = new Date(deger)
  if (Number.isNaN(t.getTime())) return ''
  return t.toISOString().slice(0, 10)
}

function MisafirListesiSayfasi() {
  const [misafirler, setMisafirler] = useState<Misafir[]>([])
  const [arama, setArama] = useState('')
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [mesaj, setMesaj] = useState<string | null>(null)

  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [ad, setAd] = useState('')
  const [soyad, setSoyad] = useState('')
  const [kimlikNo, setKimlikNo] = useState('')
  const [dogumTarihi, setDogumTarihi] = useState('')
  const [telefon, setTelefon] = useState('')
  const [ePosta, setEPosta] = useState('')
  const [kaydediliyor, setKaydediliyor] = useState(false)

  const listele = useCallback(async () => {
    setYukleniyor(true)
    setHata(null)
    try {
      const cevap = await api.get<{ data?: Misafir[] }>('/misafir')
      setMisafirler(cevap.data.data ?? [])
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    void listele()
  }, [listele])

  const filtrelenmis = useMemo(() => {
    const q = arama.trim().toLowerCase()
    if (!q) return misafirler
    return misafirler.filter((m) =>
      `${m.ad} ${m.soyad} ${m.kimlik_no} ${m.e_posta} ${m.telefon}`.toLowerCase().includes(q),
    )
  }, [misafirler, arama])

  const duzenleSec = (m: Misafir) => {
    setDuzenlenenId(m.id)
    setAd(m.ad)
    setSoyad(m.soyad)
    setKimlikNo(m.kimlik_no)
    setDogumTarihi(inputTarih(m.dogum_tarihi))
    setTelefon(m.telefon)
    setEPosta(m.e_posta)
    setMesaj(null)
    setHata(null)
  }

  const vazgec = () => {
    setDuzenlenenId(null)
  }

  const guncelle = async (e: FormEvent) => {
    e.preventDefault()
    if (duzenlenenId === null) return
    setMesaj(null)
    setHata(null)
    setKaydediliyor(true)

    try {
      await api.put(`/misafir/${duzenlenenId}`, {
        ad: ad.trim(),
        soyad: soyad.trim(),
        kimlik_no: kimlikNo.trim(),
        dogum_tarihi: dogumTarihi ? new Date(dogumTarihi).toISOString() : undefined,
        telefon: telefon.trim(),
        e_posta: ePosta.trim(),
      })
      setMesaj('Misafir bilgileri güncellendi.')
      setDuzenlenenId(null)
      await listele()
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setKaydediliyor(false)
    }
  }

  const sil = async (m: Misafir) => {
    if (!window.confirm(`${m.ad} ${m.soyad} adlı misafiri silmek istediğinize emin misiniz?`)) return
    setMesaj(null)
    setHata(null)
    try {
      await api.delete(`/misafir/${m.id}`)
      setMesaj('Misafir kaydı silindi.')
      if (duzenlenenId === m.id) setDuzenlenenId(null)
      await listele()
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }

  return (
    <main className="sayfa">
      <div className="yonetim-baslik">
        <div>
          <h1>Misafir listesi</h1>
          <p className="soluk" style={{ margin: '0.2rem 0 0' }}>
            Kayıtlı misafirleri arayın ve bilgilerini düzenleyin
          </p>
        </div>
        <div className="yonetim-aksiyonlar">
          <input
            type="search"
            className="arama-kutusu"
            placeholder="Ad, kimlik no, telefon veya e-posta ara..."
            value={arama}
            onChange={(e) => setArama(e.target.value)}
          />
          <button type="button" onClick={() => void listele()} disabled={yukleniyor}>
            Yenile
          </button>
        </div>
      </div>

      {mesaj && <p className="basarili">{mesaj}</p>}
      {hata && <p className="hata">{hata}</p>}

      {duzenlenenId !== null && (
        <section className="yonetim-kart">
          <h2>Misafiri düzenle (#{duzenlenenId})</h2>
          <form className="yonetim-form" onSubmit={guncelle}>
            <div className="yonetim-alan">
              <label htmlFor="mAd">Ad</label>
              <input id="mAd" type="text" value={ad} onChange={(e) => setAd(e.target.value)} required />
            </div>
            <div className="yonetim-alan">
              <label htmlFor="mSoyad">Soyad</label>
              <input id="mSoyad" type="text" value={soyad} onChange={(e) => setSoyad(e.target.value)} required />
            </div>
            <div className="yonetim-alan">
              <label htmlFor="mKimlik">Kimlik / Pasaport No</label>
              <input id="mKimlik" type="text" value={kimlikNo} onChange={(e) => setKimlikNo(e.target.value)} required />
            </div>
            <div className="yonetim-alan">
              <label htmlFor="mDogum">Doğum Tarihi</label>
              <input id="mDogum" type="date" value={dogumTarihi} onChange={(e) => setDogumTarihi(e.target.value)} />
            </div>
            <div className="yonetim-alan">
              <label htmlFor="mTel">Telefon</label>
              <input id="mTel" type="tel" value={telefon} onChange={(e) => setTelefon(e.target.value)} required />
            </div>
            <div className="yonetim-alan">
              <label htmlFor="mPosta">E-posta</label>
              <input id="mPosta" type="email" value={ePosta} onChange={(e) => setEPosta(e.target.value)} required />
            </div>
            <div className="yonetim-aksiyonlar">
              <button type="submit" className="btn-birincil" disabled={kaydediliyor}>
                {kaydediliyor ? 'Kaydediliyor...' : 'Güncelle'}
              </button>
              <button type="button" onClick={vazgec}>
                Vazgeç
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="yonetim-kart">
        <h2>Misafirler ({filtrelenmis.length})</h2>
        {yukleniyor ? (
          <p className="soluk">Yükleniyor...</p>
        ) : filtrelenmis.length === 0 ? (
          <p className="soluk">Eşleşen misafir kaydı bulunamadı.</p>
        ) : (
          <div className="tablo-sarici">
            <table className="yonetim-tablo">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ad Soyad</th>
                  <th>Kimlik No</th>
                  <th>Telefon</th>
                  <th>E-posta</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {filtrelenmis.map((m) => (
                  <tr key={m.id}>
                    <td>#{m.id}</td>
                    <td>{m.ad} {m.soyad}</td>
                    <td>{m.kimlik_no}</td>
                    <td>{m.telefon}</td>
                    <td>{m.e_posta}</td>
                    <td>
                      <div className="yonetim-aksiyonlar">
                        <button type="button" onClick={() => duzenleSec(m)}>
                          Düzenle
                        </button>
                        <button type="button" className="btn-tehlike" onClick={() => void sil(m)}>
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

export default MisafirListesiSayfasi
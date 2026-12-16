import { useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'

// Decimal sütunlar (temel_fiyat) JSON'da yazı olarak gelir
export type OdaTipi = {
  id: number
  ad: string
  kapasite: number
  aciklama: string | null
  temel_fiyat: string
}

type Props = {
  odaTipleri: OdaTipi[]
  yuklendi: boolean
  yenile: () => Promise<void>
}

const bosForm = { ad: '', kapasite: '', aciklama: '', temel_fiyat: '' }

function OdaTipiBolumu({ odaTipleri, yuklendi, yenile }: Props) {
  const [form, setForm] = useState(bosForm)
  // null: yeni kayıt ekleniyor, sayı: o id'li kayıt düzenleniyor
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)

  const formuTemizle = () => {
    setForm(bosForm)
    setDuzenlenenId(null)
  }

  const duzenle = (t: OdaTipi) => {
    setHata(null)
    setBilgi(null)
    setDuzenlenenId(t.id)
    setForm({
      ad: t.ad,
      kapasite: String(t.kapasite),
      aciklama: t.aciklama ?? '',
      temel_fiyat: String(Number(t.temel_fiyat)),
    })
  }

  const kaydet = async (e: FormEvent) => {
    e.preventDefault()
    setHata(null)
    setBilgi(null)
    setGonderiliyor(true)

    // Backend sayı bekliyor, kutulardan gelen yazıları sayıya çeviriyoruz
    const veri = {
      ad: form.ad.trim(),
      kapasite: Number(form.kapasite),
      aciklama: form.aciklama.trim(),
      temel_fiyat: Number(form.temel_fiyat),
    }

    try {
      if (duzenlenenId === null) {
        await api.post('/oda-tipi', veri)
        setBilgi(`"${veri.ad}" oda tipi eklendi.`)
      } else {
        await api.put(`/oda-tipi/${duzenlenenId}`, veri)
        setBilgi(`"${veri.ad}" oda tipi güncellendi.`)
      }
      formuTemizle()
      await yenile()
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setGonderiliyor(false)
    }
  }

  const sil = async (t: OdaTipi) => {
    if (!window.confirm(`"${t.ad}" oda tipini silmek istiyor musunuz? Sezon fiyatları da silinir.`)) return

    setHata(null)
    setBilgi(null)
    try {
      await api.delete(`/oda-tipi/${t.id}`)
      setBilgi(`"${t.ad}" oda tipi silindi.`)
      if (duzenlenenId === t.id) formuTemizle()
      await yenile()
    } catch (err) {
      // Bağlı oda varsa backend 409 ve açıklayıcı mesaj döner
      setHata(hataMesaji(err))
    }
  }

  return (
    <section>
      <h2 className="bolum-baslik">Oda tipleri</h2>

      <form className="arama-form" onSubmit={kaydet}>
        <label>
          Ad
          <input value={form.ad} maxLength={50} onChange={(e) => setForm({ ...form, ad: e.target.value })} required />
        </label>
        <label>
          Kapasite
          <input
            type="number"
            min={1}
            value={form.kapasite}
            onChange={(e) => setForm({ ...form, kapasite: e.target.value })}
            required
          />
        </label>
        <label>
          Temel fiyat (₺)
          <input
            type="number"
            min={0.01}
            max={99999999.99}
            step={0.01}
            value={form.temel_fiyat}
            onChange={(e) => setForm({ ...form, temel_fiyat: e.target.value })}
            required
          />
        </label>
        <label>
          Açıklama
          <input value={form.aciklama} onChange={(e) => setForm({ ...form, aciklama: e.target.value })} />
        </label>
        <div className="dugmeler">
          <button type="submit" className="ana-dugme" disabled={gonderiliyor}>
            {duzenlenenId === null ? 'Ekle' : 'Güncelle'}
          </button>
          {duzenlenenId !== null && (
            <button type="button" onClick={formuTemizle}>
              Vazgeç
            </button>
          )}
        </div>
      </form>

      {hata && <p className="hata">{hata}</p>}
      {bilgi && <p className="basarili">{bilgi}</p>}

      {!yuklendi ? null : odaTipleri.length === 0 ? (
        <p className="soluk">Henüz oda tipi yok.</p>
      ) : (
        <div className="tablo-kutu">
          <table className="tablo">
            <thead>
              <tr>
                <th>Ad</th>
                <th>Kapasite</th>
                <th>Temel fiyat</th>
                <th>Açıklama</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {odaTipleri.map((t) => (
                <tr key={t.id}>
                  <td>{t.ad}</td>
                  <td>{t.kapasite} kişi</td>
                  <td>{Number(t.temel_fiyat).toLocaleString('tr-TR')} ₺</td>
                  <td>{t.aciklama || '-'}</td>
                  <td>
                    <div className="dugmeler">
                      <button type="button" onClick={() => duzenle(t)}>
                        Düzenle
                      </button>
                      <button type="button" className="btn-tehlike" onClick={() => sil(t)}>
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
  )
}

export default OdaTipiBolumu

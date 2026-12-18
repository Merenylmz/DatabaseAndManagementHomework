import { useEffect, useState, type FormEvent } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import type { OdaTipi } from './OdaTipiBolumu'

type OdaDurumu = 'bos' | 'dolu' | 'temizlikte' | 'bakimda'

type Oda = {
  id: number
  oda_numarasi: string
  kat: number
  durum: OdaDurumu | null
  oda_tipi_id: number
  oda_tipi: { ad: string }
}

const durumYazisi: Record<OdaDurumu, string> = {
  bos: 'Boş',
  dolu: 'Dolu',
  temizlikte: 'Temizlikte',
  bakimda: 'Bakımda',
}

const bosForm = { oda_numarasi: '', kat: '', oda_tipi_id: '', durum: 'bos' as OdaDurumu }

function OdaBolumu({ odaTipleri }: { odaTipleri: OdaTipi[] }) {
  const [odalar, setOdalar] = useState<Oda[]>([])
  const [form, setForm] = useState(bosForm)
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)
  const [yuklendi, setYuklendi] = useState(false)

  const odalariGetir = async () => {
    try {
      const cevap = await api.get<ApiCevap<Oda[]>>('/oda')
      setOdalar(cevap.data.data ?? [])
      setYuklendi(true)
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }

  useEffect(() => {
    odalariGetir()
  }, [])

  const formuTemizle = () => {
    setForm(bosForm)
    setDuzenlenenId(null)
  }

  const duzenle = (o: Oda) => {
    setHata(null)
    setBilgi(null)
    setDuzenlenenId(o.id)
    setForm({
      oda_numarasi: o.oda_numarasi,
      kat: String(o.kat),
      oda_tipi_id: String(o.oda_tipi_id),
      durum: o.durum ?? 'bos',
    })
  }

  const kaydet = async (e: FormEvent) => {
    e.preventDefault()
    setHata(null)
    setBilgi(null)
    setGonderiliyor(true)

    const veri = {
      oda_numarasi: form.oda_numarasi.trim(),
      kat: Number(form.kat),
      oda_tipi_id: Number(form.oda_tipi_id),
      durum: form.durum,
    }

    try {
      if (duzenlenenId === null) {
        await api.post('/oda', veri)
        setBilgi(`Oda ${veri.oda_numarasi} eklendi.`)
      } else {
        await api.put(`/oda/${duzenlenenId}`, veri)
        setBilgi(`Oda ${veri.oda_numarasi} güncellendi.`)
      }
      formuTemizle()
      await odalariGetir()
    } catch (err) {
      // Aynı oda numarası varsa backend 409 ve açıklayıcı mesaj döner
      setHata(hataMesaji(err))
    } finally {
      setGonderiliyor(false)
    }
  }

  const sil = async (o: Oda) => {
    if (!window.confirm(`Oda ${o.oda_numarasi} silinsin mi?`)) return

    setHata(null)
    setBilgi(null)
    try {
      await api.delete(`/oda/${o.id}`)
      setBilgi(`Oda ${o.oda_numarasi} silindi.`)
      if (duzenlenenId === o.id) formuTemizle()
      await odalariGetir()
    } catch (err) {
      // Rezervasyonu olan oda silinmez, backend nedenini mesajda söyler
      setHata(hataMesaji(err))
    }
  }

  return (
    <section>
      <h2 className="bolum-baslik">Odalar</h2>

      <form className="arama-form" onSubmit={kaydet}>
        <label>
          Oda no
          <input
            value={form.oda_numarasi}
            maxLength={10}
            onChange={(e) => setForm({ ...form, oda_numarasi: e.target.value })}
            required
          />
        </label>
        <label>
          Kat
          <input type="number" value={form.kat} onChange={(e) => setForm({ ...form, kat: e.target.value })} required />
        </label>
        <label>
          Oda tipi
          <select value={form.oda_tipi_id} onChange={(e) => setForm({ ...form, oda_tipi_id: e.target.value })} required>
            <option value="">Seçin</option>
            {odaTipleri.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ad}
              </option>
            ))}
          </select>
        </label>
        <label>
          Durum
          <select value={form.durum} onChange={(e) => setForm({ ...form, durum: e.target.value as OdaDurumu })}>
            {Object.entries(durumYazisi).map(([deger, yazi]) => (
              <option key={deger} value={deger}>
                {yazi}
              </option>
            ))}
          </select>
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

      {!yuklendi ? null : odalar.length === 0 ? (
        <p className="soluk">Henüz oda yok.</p>
      ) : (
        <div className="tablo-kutu">
          <table className="tablo">
            <thead>
              <tr>
                <th>Oda no</th>
                <th>Kat</th>
                <th>Oda tipi</th>
                <th>Durum</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {odalar.map((o) => (
                <tr key={o.id}>
                  <td>{o.oda_numarasi}</td>
                  <td>{o.kat}</td>
                  <td>{o.oda_tipi.ad}</td>
                  <td>
                    <span className={`etiket etiket-${o.durum ?? 'bos'}`}>{durumYazisi[o.durum ?? 'bos']}</span>
                  </td>
                  <td>
                    <div className="dugmeler">
                      <button type="button" onClick={() => duzenle(o)}>
                        Düzenle
                      </button>
                      <button type="button" className="btn-tehlike" onClick={() => sil(o)}>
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

export default OdaBolumu

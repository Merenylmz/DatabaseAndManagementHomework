import { useEffect, useState, type FormEvent } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'

type OdaTipi = { id: number; ad: string }

// bos_odalar prosedürünün döndürdüğü satır. Decimal sütunlar JSON'da yazı olarak gelir.
type BosOda = {
  oda_id: number
  oda_numarasi: string
  kat: number
  oda_tipi: string
  kapasite: number
  temel_fiyat: string
}

// Tarih kutusu YYYY-AA-GG biçiminde değer ister
const bugun = () => new Date().toISOString().slice(0, 10)

function AramaSayfasi() {
  const [odaTipleri, setOdaTipleri] = useState<OdaTipi[]>([])
  const [giris, setGiris] = useState('')
  const [cikis, setCikis] = useState('')
  const [odaTipiId, setOdaTipiId] = useState('')

  // null: henüz arama yapılmadı, []: arama yapıldı ama boş oda yok
  const [odalar, setOdalar] = useState<BosOda[] | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)

  useEffect(() => {
    api
      .get<ApiCevap<OdaTipi[]>>('/oda-tipi')
      .then((cevap) => setOdaTipleri(cevap.data.data ?? []))
      .catch((err) => setHata(hataMesaji(err)))
  }, [])

  const ara = async (e: FormEvent) => {
    e.preventDefault()
    setHata(null)

    if (cikis <= giris) {
      setHata('Çıkış tarihi girişten sonra olmalı')
      return
    }

    setYukleniyor(true)
    try {
      const cevap = await api.get<ApiCevap<BosOda[]>>('/oda/bos', {
        params: { giris, cikis, odaTipiId: odaTipiId || undefined },
      })
      setOdalar(cevap.data.data ?? [])
    } catch (err) {
      setHata(hataMesaji(err))
      setOdalar(null)
    } finally {
      setYukleniyor(false)
    }
  }

  return (
    <main className="sayfa">
      <h1>Oda ara</h1>
      <p className="soluk">Konaklamak istediğiniz tarihleri seçin, o tarihlerde boş olan odaları listeleyelim.</p>

      <form className="arama-form" onSubmit={ara}>
        <label>
          Giriş tarihi
          <input type="date" value={giris} min={bugun()} onChange={(e) => setGiris(e.target.value)} required />
        </label>
        <label>
          Çıkış tarihi
          <input type="date" value={cikis} min={giris || bugun()} onChange={(e) => setCikis(e.target.value)} required />
        </label>
        <label>
          Oda tipi
          <select value={odaTipiId} onChange={(e) => setOdaTipiId(e.target.value)}>
            <option value="">Tümü</option>
            {odaTipleri.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ad}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={yukleniyor}>
          {yukleniyor ? 'Aranıyor...' : 'Ara'}
        </button>
      </form>

      {hata && <p className="hata">{hata}</p>}

      {odalar && odalar.length === 0 && <p className="soluk">Bu tarihlerde boş oda yok.</p>}

      {odalar && odalar.length > 0 && (
        <div className="tablo-kutu">
          <table className="tablo">
            <thead>
              <tr>
                <th>Oda no</th>
                <th>Kat</th>
                <th>Oda tipi</th>
                <th>Kapasite</th>
                <th>Gecelik fiyat</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {odalar.map((oda) => (
                <tr key={oda.oda_id}>
                  <td>{oda.oda_numarasi}</td>
                  <td>{oda.kat}</td>
                  <td>{oda.oda_tipi}</td>
                  <td>{oda.kapasite} kişi</td>
                  <td>{Number(oda.temel_fiyat).toLocaleString('tr-TR')} ₺</td>
                  <td>
                    {/* Rezervasyon yapma bir sonraki görevde bu düğmeye bağlanacak */}
                    <button type="button" disabled>
                      Rezervasyon yap
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default AramaSayfasi

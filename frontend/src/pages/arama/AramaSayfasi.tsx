import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import RezervasyonFormu from '../rezervasyon/RezervasyonFormu'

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

type Arama = { giris: string; cikis: string; odaTipiId: string }

type Bildirim = { basarili: boolean; mesaj: string }

// Tarih kutusu YYYY-AA-GG biçiminde değer ister. en-CA bu biçimi yerel saate göre verir.
const bugun = () => new Date().toLocaleDateString('en-CA')

function AramaSayfasi() {
  const [odaTipleri, setOdaTipleri] = useState<OdaTipi[]>([])
  const [giris, setGiris] = useState('')
  const [cikis, setCikis] = useState('')
  const [odaTipiId, setOdaTipiId] = useState('')

  // Listedeki odalar bu tarihlere göre bulundu. Kutular sonradan değişse de rezervasyon bu tarihlerle yapılır.
  const [aranan, setAranan] = useState<Arama | null>(null)
  // null: henüz arama yapılmadı, []: arama yapıldı ama boş oda yok
  const [odalar, setOdalar] = useState<BosOda[] | null>(null)
  const [secilenOda, setSecilenOda] = useState<BosOda | null>(null)
  const [bildirim, setBildirim] = useState<Bildirim | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [yukleniyor, setYukleniyor] = useState(false)

  useEffect(() => {
    api
      .get<ApiCevap<OdaTipi[]>>('/oda-tipi')
      .then((cevap) => setOdaTipleri(cevap.data.data ?? []))
      .catch((err) => setHata(hataMesaji(err)))
  }, [])

  const odalariGetir = async (arama: Arama) => {
    setYukleniyor(true)
    try {
      const cevap = await api.get<ApiCevap<BosOda[]>>('/oda/bos', {
        params: { giris: arama.giris, cikis: arama.cikis, odaTipiId: arama.odaTipiId || undefined },
      })
      setOdalar(cevap.data.data ?? [])
      setAranan(arama)
    } catch (err) {
      setHata(hataMesaji(err))
      setOdalar(null)
    } finally {
      setYukleniyor(false)
    }
  }

  const ara = (e: FormEvent) => {
    e.preventDefault()
    setHata(null)
    setBildirim(null)
    setSecilenOda(null)

    if (cikis <= giris) {
      setHata('Çıkış tarihi girişten sonra olmalı')
      return
    }
    odalariGetir({ giris, cikis, odaTipiId })
  }

  // Rezervasyon olsa da oda dolu çıksa da liste yenilenir, alınmış oda listeden düşer
  const rezervasyonSonucu = (basarili: boolean, mesaj: string) => {
    setSecilenOda(null)
    setBildirim({ basarili, mesaj })
    if (aranan) odalariGetir(aranan)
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

      {bildirim && (
        <p className={bildirim.basarili ? 'basarili' : 'hata'}>
          {bildirim.mesaj} {bildirim.basarili && <Link to="/rezervasyonlarim">Rezervasyonlarım</Link>}
        </p>
      )}

      {secilenOda && aranan && (
        <RezervasyonFormu
          key={secilenOda.oda_id}
          oda={secilenOda}
          giris={aranan.giris}
          cikis={aranan.cikis}
          sonuc={rezervasyonSonucu}
          vazgec={() => setSecilenOda(null)}
        />
      )}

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
                    <button
                      type="button"
                      onClick={() => {
                        setBildirim(null)
                        setSecilenOda(oda)
                      }}
                    >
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

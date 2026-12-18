import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import Pano from '../../components/Pano'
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

const kisaTarih = (tarih: string) =>
  new Date(`${tarih}T00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

const fiyatYaz = (fiyat: string) => `${Number(fiyat).toLocaleString('tr-TR')} ₺`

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

  const odaSec = (oda: BosOda) => {
    setBildirim(null)
    // Aynı anahtara tekrar tıklamak seçimi kaldırır
    setSecilenOda(secilenOda?.oda_id === oda.oda_id ? null : oda)
  }

  return (
    <main className="sayfa">
      <div className="giris-duzen">
        <section className="kayit-karti">
          <h1>Anahtarını seç</h1>
          <p className="soluk">Tarihleri gir. Panoda asılı duran her anahtar, o tarihlerde boş olan bir oda.</p>

          <form className="kart-form" onSubmit={ara}>
            <div className="izgara-2">
              <label className="alan">
                <span>Giriş</span>
                <input type="date" value={giris} min={bugun()} onChange={(e) => setGiris(e.target.value)} required />
              </label>
              <label className="alan">
                <span>Çıkış</span>
                <input type="date" value={cikis} min={giris || bugun()} onChange={(e) => setCikis(e.target.value)} required />
              </label>
            </div>
            <label className="alan">
              <span>Oda tipi</span>
              <select value={odaTipiId} onChange={(e) => setOdaTipiId(e.target.value)}>
                <option value="">Tümü</option>
                {odaTipleri.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.ad}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="ana-dugme" disabled={yukleniyor}>
              {yukleniyor ? 'Aranıyor...' : 'Boş odaları göster'}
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
        </section>

        {odalar && odalar.length > 0 && aranan ? (
          <Pano
            // Her yeni aramada pano yeniden kurulur, anahtarlar yeniden sallanır
            key={`${aranan.giris}-${aranan.cikis}-${aranan.odaTipiId}`}
            odalar={odalar}
            goster={(oda) => ({
              asili: true,
              alt: fiyatYaz(oda.temel_fiyat),
              etiket: `Oda ${oda.oda_numarasi}, ${oda.oda_tipi}, ${oda.kapasite} kişilik, gecelik ${fiyatYaz(oda.temel_fiyat)}`,
            })}
            seciliId={secilenOda?.oda_id}
            onSec={odaSec}
            baslik={`${kisaTarih(aranan.giris)} – ${kisaTarih(aranan.cikis)}`}
            aciklama={`${odalar.length} boş oda. Anahtarlıkların üstünde gecelik temel fiyat var.`}
            lejant={['bos']}
          />
        ) : (
          <section className="pano bos-pano">
            <div className="pano-ust">
              <h2>Anahtar panosu</h2>
            </div>
            <p>
              {odalar && odalar.length === 0
                ? 'Bu tarihlerde boş oda yok. Başka tarihler deneyin.'
                : 'Tarihleri seçip "Boş odaları göster" düğmesine basın, boş odaların anahtarları burada asılı görünsün.'}
            </p>
          </section>
        )}
      </div>
    </main>
  )
}

export default AramaSayfasi

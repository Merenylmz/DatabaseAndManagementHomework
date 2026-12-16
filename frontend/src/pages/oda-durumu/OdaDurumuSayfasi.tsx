import { useCallback, useEffect, useState } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import Pano, { type Gorunum } from '../../components/Pano'

type Durum = 'bos' | 'dolu' | 'temizlikte' | 'bakimda'

// vw_oda_durumu view'ının döndürdüğü satır (View 2)
type OdaDurumu = {
  oda_id: number
  oda_numarasi: string
  kat: number
  oda_tipi: string
  durum: Durum | null
  son_temizlik: string | null
}

const durumYazisi: Record<Durum, string> = {
  bos: 'Boş',
  dolu: 'Dolu',
  temizlikte: 'Temizlikte',
  bakimda: 'Bakımda',
}

const durumlar = Object.keys(durumYazisi) as Durum[]

const GUN = 24 * 60 * 60 * 1000

const temizlikYaz = (tarih: string) => {
  const zaman = new Date(tarih)
  const gunFarki = Math.floor((Date.now() - zaman.getTime()) / GUN)
  const once = gunFarki <= 0 ? 'bugün' : `${gunFarki} gün önce`
  return `${zaman.toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })} (${once})`
}

function OdaDurumuSayfasi() {
  const [odalar, setOdalar] = useState<OdaDurumu[]>([])
  // null: bütün odalar gösterilir
  const [secilenDurum, setSecilenDurum] = useState<Durum | null>(null)
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [secilenOdaId, setSecilenOdaId] = useState<number | null>(null)

  const odalariGetir = useCallback(async () => {
    setYukleniyor(true)
    setHata(null)
    try {
      const cevap = await api.get<ApiCevap<OdaDurumu[]>>('/rapor/oda-durumu')
      setOdalar(cevap.data.data ?? [])
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    odalariGetir()
  }, [odalariGetir])

  // Durumu boş gelen oda varsayılan olarak "boş" sayılır (şemadaki default değer)
  const durumu = (o: OdaDurumu): Durum => o.durum ?? 'bos'
  const sayi = (d: Durum) => odalar.filter((o) => durumu(o) === d).length
  const gosterilen = secilenDurum ? odalar.filter((o) => durumu(o) === secilenDurum) : odalar
  const secilenOda = odalar.find((o) => o.oda_id === secilenOdaId) ?? null

  // Boş oda pirinç anahtar, dolu oda boş çivi, temizlikteki oda mavi anahtar, bakımdaki oda kurdeleli anahtar
  const gorunum = (o: OdaDurumu): Gorunum => {
    const d = durumu(o)
    const etiket = `Oda ${o.oda_numarasi}, ${durumYazisi[d]}`
    if (d === 'dolu') return { asili: false, alt: 'dolu', etiket }
    if (d === 'temizlikte') return { asili: true, sinif: 'temizlikte', alt: 'temizlikte', etiket }
    if (d === 'bakimda') return { asili: true, kurdele: 'bakım', etiket }
    return { asili: true, alt: 'boş', etiket }
  }

  return (
    <main className="sayfa">
      <h1>Oda durumu</h1>
      <p className="soluk">Her odanın şu anki durumu ve en son ne zaman temizlendiği.</p>

      {/* Kutuya tıklayınca tablo o duruma göre süzülür, tekrar tıklayınca hepsi gösterilir */}
      <div className="ozet-kutular">
        {durumlar.map((d) => (
          <button
            key={d}
            type="button"
            className={`ozet-kutu${secilenDurum === d ? ' secili' : ''}`}
            onClick={() => setSecilenDurum(secilenDurum === d ? null : d)}
          >
            <span className={`etiket etiket-${d}`}>{durumYazisi[d]}</span>
            <b>{sayi(d)}</b>
          </button>
        ))}
      </div>

      <div className="dugmeler">
        <button type="button" onClick={odalariGetir} disabled={yukleniyor}>
          {yukleniyor ? 'Yükleniyor...' : 'Yenile'}
        </button>
        {secilenDurum && (
          <button type="button" onClick={() => setSecilenDurum(null)}>
            Tüm odaları göster
          </button>
        )}
      </div>

      {hata && <p className="hata">{hata}</p>}

      {/* Liste hiç gelmediyse (yükleniyor ya da hata) boş pano veya "oda yok" yazısı gösterilmez */}
      {odalar.length === 0 ? (
        !yukleniyor && !hata && <p className="soluk">Henüz oda yok.</p>
      ) : gosterilen.length === 0 ? (
        <p className="soluk">Bu durumda oda yok.</p>
      ) : (
        <>
          <div className="pano-duzen">
            <Pano
              odalar={gosterilen}
              goster={gorunum}
              seciliId={secilenOdaId}
              onSec={(o) => setSecilenOdaId(o.oda_id === secilenOdaId ? null : o.oda_id)}
              baslik="Anahtar panosu"
              aciklama={durumlar.map((d) => `${sayi(d)} ${durumYazisi[d].toLowerCase()}`).join(', ')}
              lejant={['bos', 'dolu', 'temizlik', 'bakim']}
            />

            <aside className="yan-panel" aria-live="polite">
              {secilenOda ? (
                <>
                  <span className="buyuk">{secilenOda.oda_numarasi}</span>
                  <p className="soluk">
                    {secilenOda.oda_tipi}, {secilenOda.kat}. kat
                  </p>
                  <div className="satirlar">
                    <div className="satir">
                      <span>Durum</span>
                      <span className="dolgu" />
                      <span className={`etiket etiket-${durumu(secilenOda)}`}>{durumYazisi[durumu(secilenOda)]}</span>
                    </div>
                    <div className="satir">
                      <span>Son temizlik</span>
                      <span className="dolgu" />
                      <span className="tutar">
                        {secilenOda.son_temizlik ? new Date(secilenOda.son_temizlik).toLocaleDateString('tr-TR') : 'kayıt yok'}
                      </span>
                    </div>
                  </div>
                  {secilenOda.son_temizlik && <p className="soluk">{temizlikYaz(secilenOda.son_temizlik)}</p>}
                </>
              ) : (
                <>
                  <h2>Oda seç</h2>
                  <p className="soluk">Panodan bir odaya tıkla: durumu ve en son ne zaman temizlendiği burada görünür.</p>
                </>
              )}
            </aside>
          </div>

          {/* View 2'nin ham çıktısı: sözlü sınavda göstermek için tablo olarak da duruyor */}
          <details className="bosluklu">
            <summary>Tablo olarak göster</summary>
            <div className="tablo-kutu bosluklu">
              <table className="tablo">
                <thead>
                  <tr>
                    <th>Oda no</th>
                    <th>Kat</th>
                    <th>Oda tipi</th>
                    <th>Durum</th>
                    <th>Son temizlik</th>
                  </tr>
                </thead>
                <tbody>
                  {gosterilen.map((o) => (
                    <tr key={o.oda_id}>
                      <td>{o.oda_numarasi}</td>
                      <td>{o.kat}</td>
                      <td>{o.oda_tipi}</td>
                      <td>
                        <span className={`etiket etiket-${durumu(o)}`}>{durumYazisi[durumu(o)]}</span>
                      </td>
                      <td className={o.son_temizlik ? undefined : 'soluk'}>
                        {o.son_temizlik ? temizlikYaz(o.son_temizlik) : 'Kayıt yok'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </main>
  )
}

export default OdaDurumuSayfasi

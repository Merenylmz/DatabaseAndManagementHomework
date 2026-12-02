import { useCallback, useEffect, useState } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'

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

      {/* Liste hiç gelmediyse (yükleniyor ya da hata) boş tablo veya "oda yok" yazısı gösterilmez */}
      {odalar.length === 0 ? (
        !yukleniyor && !hata && <p className="soluk">Henüz oda yok.</p>
      ) : gosterilen.length === 0 ? (
        <p className="soluk">Bu durumda oda yok.</p>
      ) : (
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
      )}
    </main>
  )
}

export default OdaDurumuSayfasi

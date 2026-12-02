import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { hataMesaji } from '../../api/istemci'
import './IslemGecmisiSayfasi.css'

type VeriNesnesi = Record<string, unknown>

type IslemLog = {
  id: number
  tablo_adi: string
  islem_turu: string
  eski_veri: VeriNesnesi | string | null
  yeni_veri: VeriNesnesi | string | null
  zaman: string
}

const nesneyeCevir = (veri: VeriNesnesi | string | null | undefined): VeriNesnesi | null => {
  if (!veri) return null
  if (typeof veri === 'object') return veri
  try {
    const parsed = JSON.parse(veri)
    return parsed && typeof parsed === 'object' ? (parsed as VeriNesnesi) : null
  } catch {
    return null
  }
}

const tarihFormatla = (deger?: string): string => {
  if (!deger) return '-'
  const t = new Date(deger)
  return Number.isNaN(t.getTime()) ? deger : t.toLocaleString('tr-TR')
}

const etiketSinifi = (islem: string): string => {
  const metin = islem.toLowerCase()
  if (metin.includes('insert') || metin.includes('ekle')) return 'ekle'
  if (metin.includes('update') || metin.includes('guncel') || metin.includes('güncel')) return 'guncelle'
  if (metin.includes('delete') || metin.includes('sil')) return 'sil'
  return ''
}

const kayitIdBul = (satir: IslemLog): string => {
  const veri = nesneyeCevir(satir.yeni_veri) ?? nesneyeCevir(satir.eski_veri)
  if (veri && veri.id !== undefined && veri.id !== null) {
    return `#${String(veri.id)}`
  }
  return '-'
}

const detayFormatla = (satir: IslemLog): string => {
  const yeni = nesneyeCevir(satir.yeni_veri)
  const eski = nesneyeCevir(satir.eski_veri)
  const hedef = yeni ?? eski

  if (hedef) {
    return Object.entries(hedef)
      .map(([k, v]) => `${k}: ${v ?? '-'}`)
      .join(' · ')
  }

  const ham = satir.yeni_veri ?? satir.eski_veri
  return typeof ham === 'string' && ham.trim() ? ham : '-'
}

function IslemGecmisiSayfasi() {
  const [loglar, setLoglar] = useState<IslemLog[]>([])
  const [arama, setArama] = useState('')
  const [islemFiltre, setIslemFiltre] = useState('HEPSI')
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)

  const listele = useCallback(async () => {
    setYukleniyor(true)
    setHata(null)
    try {
      const cevap = await api.get<{ list?: IslemLog[]; data?: IslemLog[] }>('/resepsiyon/islem-gecmisi')
      setLoglar(cevap.data.list ?? cevap.data.data ?? [])
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setYukleniyor(false)
    }
  }, [])

  useEffect(() => {
    void listele()
  }, [listele])

  const goruntulenenLoglar = useMemo(() => {
    const q = arama.trim().toLowerCase()

    return loglar.filter((satir) => {
      const islem = satir.islem_turu ?? ''
      const tablo = satir.tablo_adi ?? ''
      const kayitId = kayitIdBul(satir)
      const detay = detayFormatla(satir)

      const filtreUygun =
        islemFiltre === 'HEPSI' || islem.toUpperCase().includes(islemFiltre)

      const aramaUygun =
        !q || `${satir.id} ${tablo} ${islem} ${kayitId} ${detay}`.toLowerCase().includes(q)

      return filtreUygun && aramaUygun
    })
  }, [loglar, arama, islemFiltre])

  return (
    <main className="sayfa">
      <div className="log-baslik">
        <div>
          <h1>İşlem Geçmişi</h1>
          <p className="soluk" style={{ margin: '0.2rem 0 0' }}>
            Sistemde gerçekleşen son 100 veritabanı işlemi ({goruntulenenLoglar.length} kayıt)
          </p>
        </div>

        <div className="log-araclar">
          <input
            type="search"
            className="log-arama"
            placeholder="Tablo, kayıt ID veya detay ara..."
            value={arama}
            onChange={(e) => setArama(e.target.value)}
          />
          <select
            className="log-filtre"
            value={islemFiltre}
            onChange={(e) => setIslemFiltre(e.target.value)}
          >
            <option value="HEPSI">Tüm İşlemler</option>
            <option value="INSERT">INSERT</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
          </select>
          <button type="button" onClick={() => void listele()} disabled={yukleniyor}>
            {yukleniyor ? 'Yenileniyor...' : 'Yenile'}
          </button>
        </div>
      </div>

      <section className="log-kart">
        {hata && <p className="hata">{hata}</p>}

        {yukleniyor ? (
          <p className="soluk">İşlem geçmişi yükleniyor...</p>
        ) : goruntulenenLoglar.length === 0 ? (
          <p className="soluk">Gösterilecek işlem geçmişi kaydı bulunamadı.</p>
        ) : (
          <div className="log-tablo-sarici">
            <table className="log-tablo">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Tarih</th>
                  <th>Tablo</th>
                  <th>İşlem</th>
                  <th>Kayıt ID</th>
                  <th>Detay</th>
                </tr>
              </thead>
              <tbody>
                {goruntulenenLoglar.map((satir) => {
                  const islem = satir.islem_turu || '-'
                  return (
                    <tr key={satir.id}>
                      <td>#{satir.id}</td>
                      <td className="log-tarih">{tarihFormatla(satir.zaman)}</td>
                      <td>{satir.tablo_adi || '-'}</td>
                      <td>
                        <span className={`log-etiket ${etiketSinifi(islem)}`}>{islem}</span>
                      </td>
                      <td>{kayitIdBul(satir)}</td>
                      <td>
                        <div className="log-detay">{detayFormatla(satir)}</div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default IslemGecmisiSayfasi
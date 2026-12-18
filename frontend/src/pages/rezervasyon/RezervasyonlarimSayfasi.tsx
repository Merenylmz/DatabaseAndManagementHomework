import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'

type Durum = 'beklemede' | 'onayli' | 'iptal' | 'tamamlandi'

type OdaBilgisi = { oda_numarasi: string; oda_tipi: { ad: string } }

type Rezervasyon = {
  id: number
  giris_tarihi: string
  cikis_tarihi: string
  kisi_sayisi: number
  durum: Durum
  oda: OdaBilgisi
  konaklamalar: { gerceklesen_giris: string; gerceklesen_cikis: string | null }[]
}

// Decimal sütunlar (fiyat, tutar) JSON'da yazı olarak gelir
type Konaklama = {
  id: number
  gerceklesen_giris: string
  gerceklesen_cikis: string
  rezervasyon: { id: number; kisi_sayisi: number; oda: OdaBilgisi }
  konaklama_hizmeti: { adet: number; ek_hizmet: { ad: string; fiyat: string } }[]
  odemeler: { tutar: string; odeme_turu: string; tarih: string }[]
}

const durumYazisi: Record<Durum, string> = {
  beklemede: 'Beklemede',
  onayli: 'Onaylı',
  iptal: 'İptal',
  tamamlandi: 'Tamamlandı',
}

const bugun = () => new Date().toLocaleDateString('en-CA')

// Rezervasyon tarihleri gün olarak saklanır, saat farkı günü kaydırmasın diye sadece YYYY-AA-GG kısmını kullanıyoruz
const gunYaz = (tarih: string) => new Date(`${tarih.slice(0, 10)}T00:00`).toLocaleDateString('tr-TR')

const anYaz = (tarih: string) => new Date(tarih).toLocaleDateString('tr-TR')

const GUN = 24 * 60 * 60 * 1000
const geceSayisi = (r: Rezervasyon) =>
  Math.round((Date.parse(r.cikis_tarihi.slice(0, 10)) - Date.parse(r.giris_tarihi.slice(0, 10))) / GUN)

const paraYaz = (tutar: number) => `${tutar.toLocaleString('tr-TR')} ₺`

// Check-in yapılmış, henüz çıkış yapılmamış: misafir şu an otelde
const otelde = (r: Rezervasyon) => r.durum === 'onayli' && r.konaklamalar.some((k) => !k.gerceklesen_cikis)

// Check-in yapılmış rezervasyonu backend de iptal ettirmez
const iptalEdilebilir = (r: Rezervasyon) =>
  (r.durum === 'beklemede' || r.durum === 'onayli') &&
  r.konaklamalar.length === 0 &&
  r.giris_tarihi.slice(0, 10) >= bugun()

// İki liste aynı anda istenir, biri hata verirse ikisi de gösterilmez
const listeleriGetir = async () => {
  const [rCevap, kCevap] = await Promise.all([
    api.get<ApiCevap<Rezervasyon[]>>('/rezervasyon/benim'),
    api.get<ApiCevap<Konaklama[]>>('/rezervasyon/gecmis'),
  ])
  return { rezervasyonlar: rCevap.data.data ?? [], konaklamalar: kCevap.data.data ?? [] }
}

function RezervasyonlarimSayfasi() {
  const [rezervasyonlar, setRezervasyonlar] = useState<Rezervasyon[]>([])
  const [konaklamalar, setKonaklamalar] = useState<Konaklama[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [iptalEdilen, setIptalEdilen] = useState<number | null>(null)

  useEffect(() => {
    listeleriGetir()
      .then((l) => {
        setRezervasyonlar(l.rezervasyonlar)
        setKonaklamalar(l.konaklamalar)
      })
      .catch((err) => setHata(hataMesaji(err)))
      .finally(() => setYukleniyor(false))
  }, [])

  const iptalEt = async (r: Rezervasyon) => {
    if (!window.confirm(`Oda ${r.oda.oda_numarasi} rezervasyonunu iptal etmek istiyor musunuz?`)) return

    setHata(null)
    setBilgi(null)
    setIptalEdilen(r.id)
    try {
      await api.patch(`/rezervasyon/${r.id}/iptal`)
      setBilgi(`Oda ${r.oda.oda_numarasi} rezervasyonu iptal edildi.`)
      const l = await listeleriGetir()
      setRezervasyonlar(l.rezervasyonlar)
      setKonaklamalar(l.konaklamalar)
    } catch (err) {
      setHata(hataMesaji(err))
    } finally {
      setIptalEdilen(null)
    }
  }

  if (yukleniyor) {
    return (
      <main className="sayfa">
        <h1>Rezervasyonlarım</h1>
        <p className="soluk">Yükleniyor...</p>
      </main>
    )
  }

  return (
    <main className="sayfa">
      <h1>Rezervasyonlarım</h1>

      {hata && <p className="hata">{hata}</p>}
      {bilgi && <p className="basarili">{bilgi}</p>}

      {rezervasyonlar.length === 0 ? (
        <p className="soluk">
          Henüz rezervasyonunuz yok. <Link to="/arama">Oda arayın</Link>.
        </p>
      ) : (
        // Her rezervasyon bir konaklama fişi gibi: solda oda numarası, ortada tarihler, sağda işlem
        <div className="fisler">
          {rezervasyonlar.map((r) => (
            <article key={r.id} className={`fis${r.durum === 'iptal' || r.durum === 'tamamlandi' ? ' gecmis-fis' : ''}`}>
              <div className="fis-oda">
                <span className="buyuk">{r.oda.oda_numarasi}</span>
                <span className="soluk kucuk">{r.oda.oda_tipi.ad}</span>
              </div>
              <div>
                <b>
                  {gunYaz(r.giris_tarihi)} – {gunYaz(r.cikis_tarihi)}
                </b>
                <div className="soluk kucuk">
                  {geceSayisi(r)} gece, {r.kisi_sayisi} kişi, rezervasyon #{r.id}
                </div>
                {otelde(r) ? (
                  <span className="etiket etiket-otelde">Otelde</span>
                ) : (
                  <span className={`etiket etiket-${r.durum}`}>{durumYazisi[r.durum]}</span>
                )}
              </div>
              <div>
                {iptalEdilebilir(r) && (
                  <button
                    type="button"
                    className="btn-tehlike"
                    onClick={() => iptalEt(r)}
                    disabled={iptalEdilen !== null}
                  >
                    {iptalEdilen === r.id ? 'İptal ediliyor...' : 'İptal et'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <h2 className="bolum-baslik">Geçmiş konaklamalar</h2>

      {konaklamalar.length === 0 ? (
        <p className="soluk">Henüz tamamlanmış konaklamanız yok.</p>
      ) : (
        <div className="tablo-kutu">
          <table className="tablo">
            <thead>
              <tr>
                <th>Oda</th>
                <th>Giriş</th>
                <th>Çıkış</th>
                <th>Ek hizmetler</th>
                <th>Ödenen</th>
              </tr>
            </thead>
            <tbody>
              {konaklamalar.map((k) => (
                <tr key={k.id}>
                  <td>
                    {k.rezervasyon.oda.oda_numarasi} · {k.rezervasyon.oda.oda_tipi.ad}
                  </td>
                  <td>{anYaz(k.gerceklesen_giris)}</td>
                  <td>{anYaz(k.gerceklesen_cikis)}</td>
                  <td>
                    {k.konaklama_hizmeti.length === 0
                      ? '-'
                      : k.konaklama_hizmeti.map((h) => `${h.ek_hizmet.ad} ×${h.adet}`).join(', ')}
                  </td>
                  <td>{paraYaz(k.odemeler.reduce((toplam, o) => toplam + Number(o.tutar), 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default RezervasyonlarimSayfasi

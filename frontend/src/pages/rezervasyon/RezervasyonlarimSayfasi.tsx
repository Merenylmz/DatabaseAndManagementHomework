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

const paraYaz = (tutar: number) => `${tutar.toLocaleString('tr-TR')} ₺`

const iptalEdilebilir = (r: Rezervasyon) =>
  (r.durum === 'beklemede' || r.durum === 'onayli') && r.giris_tarihi.slice(0, 10) >= bugun()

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
        <div className="tablo-kutu">
          <table className="tablo">
            <thead>
              <tr>
                <th>Oda no</th>
                <th>Oda tipi</th>
                <th>Giriş</th>
                <th>Çıkış</th>
                <th>Kişi</th>
                <th>Durum</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rezervasyonlar.map((r) => (
                <tr key={r.id}>
                  <td>{r.oda.oda_numarasi}</td>
                  <td>{r.oda.oda_tipi.ad}</td>
                  <td>{gunYaz(r.giris_tarihi)}</td>
                  <td>{gunYaz(r.cikis_tarihi)}</td>
                  <td>{r.kisi_sayisi}</td>
                  <td>
                    <span className={`etiket etiket-${r.durum}`}>{durumYazisi[r.durum]}</span>
                  </td>
                  <td>
                    {iptalEdilebilir(r) && (
                      <button type="button" onClick={() => iptalEt(r)} disabled={iptalEdilen !== null}>
                        {iptalEdilen === r.id ? 'İptal ediliyor...' : 'İptal et'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

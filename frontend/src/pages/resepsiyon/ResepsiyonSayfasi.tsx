import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api, { hataMesaji } from '../../api/istemci'
import './ResepsiyonSayfasi.css'

type HareketSatir = Record<string, unknown>

type EkHizmet = {
  id: number
  ad: string
  fiyat: number | string
}

type CheckOutSonuc = {
  message?: string
  hesaplanan_tutar: number
  odeme?: {
    tutar: number | string
    odeme_turu: string
  }
  oda?: {
    oda_numarasi?: string
    durum?: string
  }
}

type OdemeTuru = 'nakit' | 'kredi_karti' | 'havale'

const metinAl = (satir: HareketSatir, anahtarlar: string[], varsayilan = '-'): string => {
  for (const k of anahtarlar) {
    const deger = satir[k]
    if (deger !== undefined && deger !== null && String(deger).trim() !== '') {
      return String(deger)
    }
  }
  return varsayilan
}

const sayiAl = (satir: HareketSatir, anahtarlar: string[]): number | null => {
  for (const k of anahtarlar) {
    const deger = satir[k]
    if (deger !== undefined && deger !== null && !Number.isNaN(Number(deger))) {
      return Number(deger)
    }
  }
  return null
}

const odemeAdi: Record<string, string> = {
  nakit: 'Nakit',
  kredi_karti: 'Kredi kartı',
  havale: 'Havale / EFT',
}

const bugunYazi = () => new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

const tarihBicimle = (deger: string): string => {
  if (deger === '-') return '-'
  const t = new Date(deger)
  return Number.isNaN(t.getTime()) ? deger : t.toLocaleDateString('tr-TR')
}

function ResepsiyonSayfasi() {
  const [hareketler, setHareketler] = useState<HareketSatir[]>([])
  const [ekHizmetler, setEkHizmetler] = useState<EkHizmet[]>([])
  const [listeYukleniyor, setListeYukleniyor] = useState(true)
  const [listeHata, setListeHata] = useState<string | null>(null)
  const [seciliIndex, setSeciliIndex] = useState<number | null>(null)

  const [checkInRezId, setCheckInRezId] = useState('')
  const [checkInYukleniyor, setCheckInYukleniyor] = useState(false)
  const [checkInMesaj, setCheckInMesaj] = useState<string | null>(null)
  const [checkInHata, setCheckInHata] = useState<string | null>(null)
  const [hizmetKonaklamaId, setHizmetKonaklamaId] = useState('')
  const [seciliHizmetId, setSeciliHizmetId] = useState('')
  const [hizmetAdet, setHizmetAdet] = useState('1')
  const [hizmetYukleniyor, setHizmetYukleniyor] = useState(false)
  const [hizmetMesaj, setHizmetMesaj] = useState<string | null>(null)
  const [hizmetHata, setHizmetHata] = useState<string | null>(null)

  const [checkOutKonaklamaId, setCheckOutKonaklamaId] = useState('')
  const [odemeTuru, setOdemeTuru] = useState<OdemeTuru>('kredi_karti')
  const [checkOutYukleniyor, setCheckOutYukleniyor] = useState(false)
  const [checkOutSonuc, setCheckOutSonuc] = useState<CheckOutSonuc | null>(null)
  const [checkOutHata, setCheckOutHata] = useState<string | null>(null)

  const [odalar, setOdalar] = useState<{ id: number; oda_numarasi: string; durum: string }[]>([])
  const [temizlikOdaId, setTemizlikOdaId] = useState('')
  const [temizlikDurum, setTemizlikDurum] = useState('Temizlendi')
  const [temizlikYukleniyor, setTemizlikYukleniyor] = useState(false)
  const [temizlikMesaj, setTemizlikMesaj] = useState<string | null>(null)
  const [temizlikHata, setTemizlikHata] = useState<string | null>(null)

  const odalariYukle = useCallback(async () => {
    try {
      const cevap = await api.get<{ data?: { id: number; oda_numarasi: string; durum: string }[] }>(
        '/oda',
      )
      const liste = cevap.data.data ?? []
      setOdalar(liste)
      if (liste.length > 0) {
        setTemizlikOdaId((onceki) => onceki || String(liste[0].id))
      }
    } catch {
    }
  }, [])

  const temizlikGonder = async (e: FormEvent) => {
    e.preventDefault()
    setTemizlikMesaj(null)
    setTemizlikHata(null)
    setTemizlikYukleniyor(true)

    try {
      const cevap = await api.post<{ message?: string }>('/resepsiyon/temizlik', {
        oda_id: Number(temizlikOdaId),
        durum: temizlikDurum,
      })
      setTemizlikMesaj(cevap.data.message || 'Temizlik kaydı oluşturuldu.')
      await odalariYukle()
    } catch (err) {
      setTemizlikHata(hataMesaji(err))
    } finally {
      setTemizlikYukleniyor(false)
    }
  }

  const hareketleriYukle = useCallback(async () => {
    setListeYukleniyor(true)
    setListeHata(null)
    try {
      const cevap = await api.get<{ list?: HareketSatir[]; data?: HareketSatir[] }>(
        '/resepsiyon/bugunku-hareketler',
      )
      const satirlar = cevap.data.list ?? cevap.data.data ?? (Array.isArray(cevap.data) ? cevap.data : [])
      setHareketler(satirlar)
    } catch (err) {
      setListeHata(hataMesaji(err))
    } finally {
      setListeYukleniyor(false)
    }
  }, [])

  const ekHizmetleriYukle = useCallback(async () => {
    try {
      const cevap = await api.get<{ data?: EkHizmet[]; list?: EkHizmet[] } | EkHizmet[]>('/ekhizmet')
      const veri = Array.isArray(cevap.data)
        ? cevap.data
        : cevap.data.data ?? cevap.data.list ?? []
      setEkHizmetler(veri)
      if (veri.length > 0) {
        setSeciliHizmetId((onceki) => onceki || String(veri[0].id))
      }
    } catch {
    }
  }, [])

  useEffect(() => {
    void hareketleriYukle()
    void ekHizmetleriYukle()
    void odalariYukle()
  }, [hareketleriYukle, ekHizmetleriYukle, odalariYukle])

  const satirdanSec = (satir: HareketSatir, index: number) => {
    setSeciliIndex(index)
    const rezId = sayiAl(satir, ['rezervasyon_id', 'id'])
    const konaklamaId = sayiAl(satir, ['konaklama_id'])

    if (rezId !== null) setCheckInRezId(String(rezId))
    if (konaklamaId !== null) {
      setHizmetKonaklamaId(String(konaklamaId))
      setCheckOutKonaklamaId(String(konaklamaId))
    }
    document.getElementById('islemler')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // vw_bugunku_hareketler her satır için islem_turu verir: 'Giriş Yapacak' ya da 'Çıkış Yapacak'.
  // Check-in ya da check-out yapılan satır view'dan düşer.
  const hareketTuru = (satir: HareketSatir) => metinAl(satir, ['islem_turu', 'hareket_tipi', 'hareket', 'tip'])
  const satirlar = hareketler.map((satir, i) => ({ satir, i }))
  const gelecekler = satirlar.filter(({ satir }) => hareketTuru(satir).startsWith('Giriş'))
  const ayrilacaklar = satirlar.filter(({ satir }) => hareketTuru(satir).startsWith('Çıkış'))

  const hareketListesi = (liste: typeof satirlar, bosYazi: string) =>
    liste.length === 0 ? (
      <p className="soluk">{bosYazi}</p>
    ) : (
      <ul className="liste">
        {liste.map(({ satir, i }) => {
          const rezId = metinAl(satir, ['rezervasyon_id', 'id'])
          const konaklamaId = metinAl(satir, ['konaklama_id'])
          const misafir = metinAl(satir, ['misafir_ad_soyad', 'misafir_adi', 'ad_soyad'])
          const oda = metinAl(satir, ['oda_numarasi', 'oda_no', 'oda'])
          const giris = tarihBicimle(metinAl(satir, ['giris_tarihi']))
          const cikis = tarihBicimle(metinAl(satir, ['cikis_tarihi']))
          return (
            <li key={`${rezId}-${i}`} className={seciliIndex === i ? 'secili-satir' : undefined}>
              <div>
                <span className="oda-no">{oda}</span> {misafir}
                <div className="soluk kucuk">
                  Rezervasyon #{rezId}
                  {konaklamaId !== '-' && `, konaklama #${konaklamaId}`}, {giris} – {cikis}
                </div>
              </div>
              <button type="button" className="kucuk-dugme" onClick={() => satirdanSec(satir, i)}>
                Seç
              </button>
            </li>
          )
        })}
      </ul>
    )

  const checkInGonder = async (e: FormEvent) => {
    e.preventDefault()
    setCheckInMesaj(null)
    setCheckInHata(null)
    setCheckInYukleniyor(true)

    try {
      const cevap = await api.post<{ message?: string; konaklama?: { id: number } }>(
        '/resepsiyon/check-in',
        { rezervasyon_id: Number(checkInRezId) },
      )
      const yeniKonaklamaId = cevap.data.konaklama?.id
      setCheckInMesaj(
        yeniKonaklamaId
          ? `Check-in tamamlandı. Oluşan Konaklama ID: #${yeniKonaklamaId}`
          : cevap.data.message || 'Check-in başarıyla tamamlandı.',
      )
      if (yeniKonaklamaId) {
        setHizmetKonaklamaId(String(yeniKonaklamaId))
        setCheckOutKonaklamaId(String(yeniKonaklamaId))
      }
      setCheckInRezId('')
      await hareketleriYukle()
    } catch (err) {
      setCheckInHata(hataMesaji(err))
    } finally {
      setCheckInYukleniyor(false)
    }
  }

  const ekHizmetGonder = async (e: FormEvent) => {
    e.preventDefault()
    setHizmetMesaj(null)
    setHizmetHata(null)
    setHizmetYukleniyor(true)

    try {
      const cevap = await api.post<{ message?: string }>('/resepsiyon/ek-hizmet', {
        konaklama_id: Number(hizmetKonaklamaId),
        ek_hizmet_id: Number(seciliHizmetId),
        adet: Number(hizmetAdet),
      })
      setHizmetMesaj(cevap.data.message || 'Ek hizmet konaklamaya eklendi.')
      setHizmetAdet('1')
    } catch (err) {
      setHizmetHata(hataMesaji(err))
    } finally {
      setHizmetYukleniyor(false)
    }
  }

  const checkOutGonder = async (e: FormEvent) => {
    e.preventDefault()
    setCheckOutSonuc(null)
    setCheckOutHata(null)
    setCheckOutYukleniyor(true)

    try {
      const cevap = await api.post<CheckOutSonuc>('/resepsiyon/check-out', {
        konaklama_id: Number(checkOutKonaklamaId),
        odeme_turu: odemeTuru,
      })
      setCheckOutSonuc(cevap.data)
      setCheckOutKonaklamaId('')
      await hareketleriYukle()
    } catch (err) {
      setCheckOutHata(hataMesaji(err))
    } finally {
      setCheckOutYukleniyor(false)
    }
  }

  return (
    <main className="sayfa">
      <div className="resepsiyon-baslik">
        <div>
          <h1>{bugunYazi()}</h1>
          {!listeYukleniyor && !listeHata && (
            <p className="ozet-cumle">
              Bugün <b>{gelecekler.length}</b> misafir gelecek, <b>{ayrilacaklar.length}</b> misafir ayrılacak.
            </p>
          )}
        </div>
        <button type="button" onClick={() => void hareketleriYukle()} disabled={listeYukleniyor}>
          {listeYukleniyor ? 'Yenileniyor...' : 'Listeyi yenile'}
        </button>
      </div>

      {listeHata && <p className="hata">{listeHata}</p>}

      {/* Listedeki "Seç" düğmesi rezervasyon numarasını aşağıdaki formlara yazar */}
      <div className="iki-sutun">
        <section className="resepsiyon-kart">
          <div className="kart-baslik">
            <h2>Bugün gelecekler</h2>
            <span className="soluk">{gelecekler.length}</span>
          </div>
          {listeYukleniyor ? <p className="soluk">Yükleniyor...</p> : hareketListesi(gelecekler, 'Bugün gelen misafir yok.')}
        </section>
        <section className="resepsiyon-kart">
          <div className="kart-baslik">
            <h2>Bugün ayrılacaklar</h2>
            <span className="soluk">{ayrilacaklar.length}</span>
          </div>
          {listeYukleniyor ? <p className="soluk">Yükleniyor...</p> : hareketListesi(ayrilacaklar, 'Bugün ayrılan misafir yok.')}
        </section>
      </div>

      <section className="islem-grid" id="islemler">
        <div className="resepsiyon-kart">
          <h2>Check-in</h2>
          <form className="islem-form" onSubmit={checkInGonder}>
            <div className="form-alan">
              <label htmlFor="checkInRezId">Rezervasyon ID</label>
              <input
                id="checkInRezId"
                type="number"
                min={1}
                value={checkInRezId}
                onChange={(e) => setCheckInRezId(e.target.value)}
                placeholder="Örn. 12"
                required
              />
            </div>

            <button type="submit" className="btn-vurgu" disabled={checkInYukleniyor}>
              {checkInYukleniyor ? 'İşleniyor...' : 'Check-in yap'}
            </button>
          </form>

          {checkInMesaj && <p className="basarili">{checkInMesaj}</p>}
          {checkInHata && <p className="hata">{checkInHata}</p>}
        </div>

        <div className="resepsiyon-kart">
          <h2>Ek hizmet ekle</h2>
          <form className="islem-form" onSubmit={ekHizmetGonder}>
            <div className="form-alan">
              <label htmlFor="hizmetKonaklamaId">Konaklama ID</label>
              <input
                id="hizmetKonaklamaId"
                type="number"
                min={1}
                value={hizmetKonaklamaId}
                onChange={(e) => setHizmetKonaklamaId(e.target.value)}
                placeholder="Örn. 5"
                required
              />
            </div>

            <div className="form-alan">
              <label htmlFor="seciliHizmetId">Ek Hizmet</label>
              {ekHizmetler.length > 0 ? (
                <select
                  id="seciliHizmetId"
                  value={seciliHizmetId}
                  onChange={(e) => setSeciliHizmetId(e.target.value)}
                  required
                >
                  {ekHizmetler.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.ad} ({Number(h.fiyat).toLocaleString('tr-TR')} ₺)
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="seciliHizmetId"
                  type="number"
                  min={1}
                  value={seciliHizmetId}
                  onChange={(e) => setSeciliHizmetId(e.target.value)}
                  placeholder="Ek Hizmet ID"
                  required
                />
              )}
            </div>

            <div className="form-alan">
              <label htmlFor="hizmetAdet">Adet</label>
              <input
                id="hizmetAdet"
                type="number"
                min={1}
                value={hizmetAdet}
                onChange={(e) => setHizmetAdet(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn-vurgu" disabled={hizmetYukleniyor}>
              {hizmetYukleniyor ? 'Ekleniyor...' : 'Hizmeti ekle'}
            </button>
          </form>

          {hizmetMesaj && <p className="basarili">{hizmetMesaj}</p>}
          {hizmetHata && <p className="hata">{hizmetHata}</p>}
        </div>

        <div className="resepsiyon-kart">
          <h2>Check-out ve ödeme</h2>
          <form className="islem-form" onSubmit={checkOutGonder}>
            <div className="form-alan">
              <label htmlFor="checkOutKonaklamaId">Konaklama ID</label>
              <input
                id="checkOutKonaklamaId"
                type="number"
                min={1}
                value={checkOutKonaklamaId}
                onChange={(e) => setCheckOutKonaklamaId(e.target.value)}
                placeholder="Örn. 5"
                required
              />
            </div>

            <div className="form-alan">
              <label htmlFor="odemeTuru">Ödeme Türü</label>
              <select
                id="odemeTuru"
                value={odemeTuru}
                onChange={(e) => setOdemeTuru(e.target.value as OdemeTuru)}
              >
                <option value="kredi_karti">Kredi Kartı</option>
                <option value="nakit">Nakit</option>
                <option value="havale">Havale / EFT</option>
              </select>
            </div>

            <button type="submit" className="btn-vurgu" disabled={checkOutYukleniyor}>
              {checkOutYukleniyor ? 'Hesaplanıyor...' : 'Ödemeyi al, check-out yap'}
            </button>
          </form>

          {checkOutHata && <p className="hata">{checkOutHata}</p>}

          {checkOutSonuc && (
            <div className="makbuz-kutu">
              <div className="satirlar">
                <div className="satir">
                  <span>Ödeme türü</span>
                  <span className="dolgu" />
                  <span className="tutar">{odemeAdi[checkOutSonuc.odeme?.odeme_turu ?? odemeTuru] ?? odemeTuru}</span>
                </div>
                {checkOutSonuc.oda?.durum && (
                  <div className="satir">
                    <span>Oda {checkOutSonuc.oda.oda_numarasi} durumu</span>
                    <span className="dolgu" />
                    <span className="tutar">{checkOutSonuc.oda.durum}</span>
                  </div>
                )}
                <div className="satir toplam">
                  <span>Toplam tahsilat</span>
                  <span className="dolgu" />
                  <span className="tutar makbuz-tutar">
                    {Number(checkOutSonuc.hesaplanan_tutar).toLocaleString('tr-TR')} ₺
                  </span>
                </div>
              </div>
              <span className="damga">Hesap kapandı</span>
            </div>
          )}
        </div>
      </section>
      <section className="resepsiyon-kart">
        <h2>Temizlik kaydı</h2>
        <form className="islem-form" onSubmit={temizlikGonder} style={{ maxWidth: '28rem' }}>
          <div className="form-alan">
            <label htmlFor="temizlikOdaId">Oda</label>
            {odalar.length > 0 ? (
              <select
                id="temizlikOdaId"
                value={temizlikOdaId}
                onChange={(e) => setTemizlikOdaId(e.target.value)}
                required
              >
                {odalar.map((o) => (
                  <option key={o.id} value={o.id}>
                    Oda {o.oda_numarasi} ({o.durum})
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="temizlikOdaId"
                type="number"
                min={1}
                value={temizlikOdaId}
                onChange={(e) => setTemizlikOdaId(e.target.value)}
                placeholder="Oda ID"
                required
              />
            )}
          </div>

          <div className="form-alan">
            <label htmlFor="temizlikDurum">Temizlik Durumu</label>
            <select
              id="temizlikDurum"
              value={temizlikDurum}
              onChange={(e) => setTemizlikDurum(e.target.value)}
            >
              <option value="Temizlendi">Temizlendi (Odayı Boşa Alır)</option>
              <option value="Kısmi Temizlik">Kısmi Temizlik</option>
              <option value="Bakım Gerekli">Bakım Gerekli</option>
            </select>
          </div>

          <button type="submit" className="btn-vurgu" disabled={temizlikYukleniyor}>
            {temizlikYukleniyor ? 'Kaydediliyor...' : 'Temizlik kaydı oluştur'}
          </button>
        </form>

        {temizlikMesaj && <p className="basarili">{temizlikMesaj}</p>}
        {temizlikHata && <p className="hata">{temizlikHata}</p>}
      </section>
    </main>
  )
}

export default ResepsiyonSayfasi
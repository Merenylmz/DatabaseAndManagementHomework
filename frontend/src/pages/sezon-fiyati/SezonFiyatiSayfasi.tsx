import { useEffect, useState, type FormEvent } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'

type OdaTipi = { id: number; ad: string; temel_fiyat: string }

// Tarihler "2026-12-01T00:00:00.000Z" biçiminde, fiyat yazı olarak gelir
type SezonFiyati = {
  id: number
  oda_tipi_id: number
  baslangic_tarihi: string
  bitis_tarihi: string
  gecelik_fiyat: string
  oda_tipi: { ad: string }
}

const bosForm = { oda_tipi_id: '', baslangic_tarihi: '', bitis_tarihi: '', gecelik_fiyat: '' }

// Tarih sütunu sadece gün tutar, saat farkı günü kaydırmasın diye ilk 10 karakteri alıyoruz
const gunAl = (tarih: string) => tarih.slice(0, 10)
const gunYaz = (tarih: string) => new Date(`${gunAl(tarih)}T00:00`).toLocaleDateString('tr-TR')
const paraYaz = (tutar: string) => `${Number(tutar).toLocaleString('tr-TR')} ₺`

function SezonFiyatiSayfasi() {
  const [odaTipleri, setOdaTipleri] = useState<OdaTipi[]>([])
  const [fiyatlar, setFiyatlar] = useState<SezonFiyati[]>([])
  // Tablonun üstündeki seçim: boşsa bütün oda tipleri listelenir
  const [filtre, setFiltre] = useState('')
  const [form, setForm] = useState(bosForm)
  const [duzenlenenId, setDuzenlenenId] = useState<number | null>(null)
  const [hata, setHata] = useState<string | null>(null)
  const [bilgi, setBilgi] = useState<string | null>(null)
  const [gonderiliyor, setGonderiliyor] = useState(false)
  // Liste en az bir kez başarıyla geldi mi? Gelmeden "Tanımlı sezon fiyatı yok" yazmamak için.
  const [yuklendi, setYuklendi] = useState(false)

  useEffect(() => {
    api
      .get<ApiCevap<OdaTipi[]>>('/oda-tipi')
      .then((cevap) => setOdaTipleri(cevap.data.data ?? []))
      .catch((err) => setHata(hataMesaji(err)))
  }, [])

  const fiyatlariGetir = async (odaTipiId: string) => {
    try {
      const cevap = await api.get<ApiCevap<SezonFiyati[]>>('/sezon-fiyati', {
        params: { oda_tipi_id: odaTipiId || undefined },
      })
      setFiyatlar(cevap.data.data ?? [])
      setYuklendi(true)
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }

  // Filtre değişince liste backend'den yeniden istenir
  useEffect(() => {
    fiyatlariGetir(filtre)
  }, [filtre])

  const formuTemizle = () => {
    setForm(bosForm)
    setDuzenlenenId(null)
  }

  const duzenle = (f: SezonFiyati) => {
    setHata(null)
    setBilgi(null)
    setDuzenlenenId(f.id)
    setForm({
      oda_tipi_id: String(f.oda_tipi_id),
      baslangic_tarihi: gunAl(f.baslangic_tarihi),
      bitis_tarihi: gunAl(f.bitis_tarihi),
      gecelik_fiyat: String(Number(f.gecelik_fiyat)),
    })
  }

  const kaydet = async (e: FormEvent) => {
    e.preventDefault()
    setHata(null)
    setBilgi(null)

    // Backend de kontrol ediyor, burada boşuna istek atmamak için önceden bakıyoruz
    if (form.bitis_tarihi < form.baslangic_tarihi) {
      setHata('Bitiş tarihi başlangıç tarihinden önce olamaz')
      return
    }

    const veri = {
      oda_tipi_id: Number(form.oda_tipi_id),
      baslangic_tarihi: form.baslangic_tarihi,
      bitis_tarihi: form.bitis_tarihi,
      gecelik_fiyat: Number(form.gecelik_fiyat),
    }

    setGonderiliyor(true)
    try {
      if (duzenlenenId === null) {
        await api.post('/sezon-fiyati', veri)
        setBilgi('Sezon fiyatı eklendi.')
      } else {
        await api.put(`/sezon-fiyati/${duzenlenenId}`, veri)
        setBilgi('Sezon fiyatı güncellendi.')
      }
      formuTemizle()
      await fiyatlariGetir(filtre)
    } catch (err) {
      // Tarihler aynı oda tipindeki başka bir sezonla kesişirse backend 409 ve açıklayıcı mesaj döner
      setHata(hataMesaji(err))
    } finally {
      setGonderiliyor(false)
    }
  }

  const sil = async (f: SezonFiyati) => {
    const soru = `${f.oda_tipi.ad} için ${gunYaz(f.baslangic_tarihi)} – ${gunYaz(f.bitis_tarihi)} sezonu silinsin mi?`
    if (!window.confirm(soru)) return

    setHata(null)
    setBilgi(null)
    try {
      await api.delete(`/sezon-fiyati/${f.id}`)
      setBilgi('Sezon fiyatı silindi.')
      if (duzenlenenId === f.id) formuTemizle()
      await fiyatlariGetir(filtre)
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }

  return (
    <main className="sayfa">
      <h1>Sezon fiyatları</h1>
      <p className="soluk">
        Çıkışta konaklama tutarı, kalınan her gecenin sezon fiyatıyla hesaplanır. Sezonu tanımlı olmayan geceler
        tutara eklenmez, bu yüzden tarihler arasında boşluk bırakmayın.
      </p>

      <form className="arama-form" onSubmit={kaydet}>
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
          Başlangıç
          <input
            type="date"
            value={form.baslangic_tarihi}
            onChange={(e) => setForm({ ...form, baslangic_tarihi: e.target.value })}
            required
          />
        </label>
        <label>
          Bitiş
          <input
            type="date"
            value={form.bitis_tarihi}
            min={form.baslangic_tarihi || undefined}
            onChange={(e) => setForm({ ...form, bitis_tarihi: e.target.value })}
            required
          />
        </label>
        <label>
          Gecelik fiyat (₺)
          <input
            type="number"
            min={0.01}
            max={99999999.99}
            step={0.01}
            value={form.gecelik_fiyat}
            onChange={(e) => setForm({ ...form, gecelik_fiyat: e.target.value })}
            required
          />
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

      <div className="arama-form">
        <label>
          Listede göster
          <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
            <option value="">Tüm oda tipleri</option>
            {odaTipleri.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ad}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!yuklendi ? null : fiyatlar.length === 0 ? (
        <p className="soluk">Tanımlı sezon fiyatı yok.</p>
      ) : (
        <div className="tablo-kutu">
          <table className="tablo">
            <thead>
              <tr>
                <th>Oda tipi</th>
                <th>Başlangıç</th>
                <th>Bitiş</th>
                <th>Gecelik fiyat</th>
                <th>Temel fiyat</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {fiyatlar.map((f) => {
                const temel = odaTipleri.find((t) => t.id === f.oda_tipi_id)?.temel_fiyat
                return (
                  <tr key={f.id}>
                    <td>{f.oda_tipi.ad}</td>
                    <td>{gunYaz(f.baslangic_tarihi)}</td>
                    <td>{gunYaz(f.bitis_tarihi)}</td>
                    <td>{paraYaz(f.gecelik_fiyat)}</td>
                    <td className="soluk">{temel ? paraYaz(temel) : '-'}</td>
                    <td>
                      <div className="dugmeler">
                        <button type="button" onClick={() => duzenle(f)}>
                          Düzenle
                        </button>
                        <button type="button" className="btn-tehlike" onClick={() => sil(f)}>
                          Sil
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}

export default SezonFiyatiSayfasi

import { useEffect, useState } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import CubukGrafik from './CubukGrafik'

// aylik_rapor prosedürünün (Prosedür 3) bir ay için döndürdüğü değerler
type AylikRapor = {
  yil: number
  ay: number
  toplam_oda: number
  gun_sayisi: number
  dolu_gece: number
  doluluk_orani: number
  gelir: number
}

const AY_ADLARI = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara']

const paraYaz = (tutar: number) => `${tutar.toLocaleString('tr-TR')} ₺`
const yuzdeYaz = (oran: number) => `%${oran.toLocaleString('tr-TR')}`

const buYil = new Date().getFullYear()
const buAy = new Date().getMonth()
// Seçilebilen yıllar: geçen yıl, bu yıl, gelecek yıl
const yillar = [buYil - 1, buYil, buYil + 1]

// Backend bir istekte tek ayın raporunu verir. 12 ayı aynı anda isteyip sırayla bir listeye koyuyoruz.
const yiliGetir = async (yil: number) => {
  const cevaplar = await Promise.all(
    AY_ADLARI.map((_, i) => api.get<ApiCevap<AylikRapor>>('/rapor/aylik', { params: { yil, ay: i + 1 } })),
  )
  return cevaplar.map((c) => c.data.data as AylikRapor)
}

function AylikRaporSayfasi() {
  const [yil, setYil] = useState(buYil)
  const [aylar, setAylar] = useState<AylikRapor[]>([])
  const [yukleniyor, setYukleniyor] = useState(true)
  const [hata, setHata] = useState<string | null>(null)

  useEffect(() => {
    setYukleniyor(true)
    setHata(null)
    yiliGetir(yil)
      .then(setAylar)
      .catch((err) => {
        setAylar([])
        setHata(hataMesaji(err))
      })
      .finally(() => setYukleniyor(false))
  }, [yil])

  // Yıl özeti: doluluk, gecelerin toplamından hesaplanır (ayların ortalaması değil, çünkü aylar farklı uzunlukta)
  const toplamGelir = aylar.reduce((t, a) => t + a.gelir, 0)
  const toplamDoluGece = aylar.reduce((t, a) => t + a.dolu_gece, 0)
  const toplamOdaGece = aylar.reduce((t, a) => t + a.toplam_oda * a.gun_sayisi, 0)
  // Bu yılın raporunda içinde bulunulan ay grafikte pirinç renkle işaretlenir
  const vurguAy = yil === buYil ? buAy : undefined
  const yillikDoluluk = toplamOdaGece ? Math.round((10000 * toplamDoluGece) / toplamOdaGece) / 100 : 0

  return (
    <main className="sayfa">
      <div className="rapor-baslik">
        <div>
          <h1>{yil} raporu</h1>
          <p className="soluk">Seçilen yılın her ayı için doluluk oranı ve gelir.</p>
        </div>
        <label className="alan">
          <span>Yıl</span>
          <select value={yil} onChange={(e) => setYil(Number(e.target.value))}>
            {yillar.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>

      {hata && <p className="hata">{hata}</p>}
      {yukleniyor && <p className="soluk">Yükleniyor...</p>}

      {!yukleniyor && aylar.length > 0 && (
        <>
          <dl className="rapor-ozet">
            <div>
              <dt>Yıllık gelir</dt>
              <dd>{paraYaz(toplamGelir)}</dd>
            </div>
            <div>
              <dt>Yıllık doluluk</dt>
              <dd>{yuzdeYaz(yillikDoluluk)}</dd>
            </div>
            <div>
              <dt>Satılan gece</dt>
              <dd>{toplamDoluGece.toLocaleString('tr-TR')}</dd>
              <small>{toplamOdaGece.toLocaleString('tr-TR')} oda-gece içinden</small>
            </div>
          </dl>

          <div className="grafikler">
            <CubukGrafik
              baslik="Doluluk oranı"
              degerler={aylar.map((a, i) => ({ etiket: AY_ADLARI[i], deger: a.doluluk_orani }))}
              enBuyuk={100}
              vurgu={vurguAy}
              yaz={yuzdeYaz}
            />
            <CubukGrafik
              baslik="Gelir"
              degerler={aylar.map((a, i) => ({ etiket: AY_ADLARI[i], deger: a.gelir }))}
              vurgu={vurguAy}
              yaz={paraYaz}
            />
          </div>

          <h2 className="bolum-baslik">Aylara göre</h2>
          <div className="tablo-kutu">
            <table className="tablo">
              <thead>
                <tr>
                  <th>Ay</th>
                  <th>Satılan gece</th>
                  <th>Toplam oda-gece</th>
                  <th>Doluluk</th>
                  <th>Gelir</th>
                </tr>
              </thead>
              <tbody>
                {aylar.map((a, i) => (
                  <tr key={a.ay}>
                    <td>{AY_ADLARI[i]}</td>
                    <td>{a.dolu_gece}</td>
                    <td className="soluk">{a.toplam_oda * a.gun_sayisi}</td>
                    <td>{yuzdeYaz(a.doluluk_orani)}</td>
                    <td>{paraYaz(a.gelir)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  )
}

export default AylikRaporSayfasi

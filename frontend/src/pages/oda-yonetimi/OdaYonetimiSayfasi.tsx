import { useCallback, useEffect, useState } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import OdaTipiBolumu, { type OdaTipi } from './OdaTipiBolumu'
import OdaBolumu from './OdaBolumu'

// Oda tipleri iki bölümde de lazım: oda eklerken tip seçmek için de kullanılıyor.
// Bu yüzden listeyi bu sayfa tutar, iki bölüme de verir.
function OdaYonetimiSayfasi() {
  const [odaTipleri, setOdaTipleri] = useState<OdaTipi[]>([])
  const [hata, setHata] = useState<string | null>(null)
  // Liste en az bir kez başarıyla geldi mi? Gelmeden "Henüz oda tipi yok" yazmamak için.
  const [yuklendi, setYuklendi] = useState(false)

  const odaTipleriniGetir = useCallback(async () => {
    try {
      const cevap = await api.get<ApiCevap<OdaTipi[]>>('/oda-tipi')
      setOdaTipleri(cevap.data.data ?? [])
      setYuklendi(true)
      setHata(null)
    } catch (err) {
      setHata(hataMesaji(err))
    }
  }, [])

  useEffect(() => {
    odaTipleriniGetir()
  }, [odaTipleriniGetir])

  return (
    <main className="sayfa">
      <h1>Oda yönetimi</h1>
      {hata && <p className="hata">{hata}</p>}

      <OdaTipiBolumu odaTipleri={odaTipleri} yuklendi={yuklendi} yenile={odaTipleriniGetir} />
      <OdaBolumu odaTipleri={odaTipleri} />
    </main>
  )
}

export default OdaYonetimiSayfasi

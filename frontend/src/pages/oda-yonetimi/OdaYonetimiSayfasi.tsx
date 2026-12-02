import { useCallback, useEffect, useState } from 'react'
import api, { hataMesaji, type ApiCevap } from '../../api/istemci'
import OdaTipiBolumu, { type OdaTipi } from './OdaTipiBolumu'
import OdaBolumu from './OdaBolumu'

// Oda tipleri iki bölümde de lazım: oda eklerken tip seçmek için de kullanılıyor.
// Bu yüzden listeyi bu sayfa tutar, iki bölüme de verir.
function OdaYonetimiSayfasi() {
  const [odaTipleri, setOdaTipleri] = useState<OdaTipi[]>([])
  const [hata, setHata] = useState<string | null>(null)

  const odaTipleriniGetir = useCallback(async () => {
    try {
      const cevap = await api.get<ApiCevap<OdaTipi[]>>('/oda-tipi')
      setOdaTipleri(cevap.data.data ?? [])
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

      <OdaTipiBolumu odaTipleri={odaTipleri} yenile={odaTipleriniGetir} />
      <OdaBolumu odaTipleri={odaTipleri} />
    </main>
  )
}

export default OdaYonetimiSayfasi

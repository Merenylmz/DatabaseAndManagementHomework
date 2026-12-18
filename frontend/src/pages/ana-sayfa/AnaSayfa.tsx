import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api, { hataMesaji } from '../../api/istemci'
import { rolAnaSayfasi } from '../../oturum/oturum'
import { useOturum } from '../../oturum/useOturum'

// Giriş yapmış kullanıcı kendi rolünün sayfasına gider, yapmamışsa karşılama ve bağlantı durumu görünür
function AnaSayfa() {
  const { kullanici } = useOturum()
  const [durum, setDurum] = useState('Backend kontrol ediliyor...')
  const [bagli, setBagli] = useState<boolean | null>(null)

  useEffect(() => {
    if (kullanici) return
    api
      .get('/health')
      .then(() => {
        setDurum('Backend ve veritabanı bağlantısı çalışıyor')
        setBagli(true)
      })
      .catch((hata) => {
        setDurum(hataMesaji(hata))
        setBagli(false)
      })
  }, [kullanici])

  if (kullanici) return <Navigate to={rolAnaSayfasi(kullanici.rol)} replace />

  return (
    <main className="sayfa">
      <div className="karsilama">
        <section>
          <h1 className="karsilama-baslik">Bordo Mavi Otel</h1>
          <p className="karsilama-yazi">
            Tarihleri seçin, panoda asılı duran anahtarlardan birini alın. Boş odaları görmek ve rezervasyon yapmak için
            giriş yapın ya da yeni hesap açın.
          </p>
          <div className="dugmeler">
            <Link to="/giris" className="dugme-bag ana">
              Giriş yap
            </Link>
            <Link to="/kayit" className="dugme-bag">
              Kayıt ol
            </Link>
          </div>
          <p className={bagli === null ? 'soluk kucuk' : bagli ? 'basarili kucuk' : 'hata kucuk'}>{durum}</p>
        </section>

        {/* Süs amaçlı küçük pano, gerçek oda verisi değil */}
        <div className="pano karsilama-pano" aria-hidden="true">
          {[3, 2, 1].map((kat) => (
            <div className="kat" key={kat}>
              <div className="kat-adi">{kat}. kat</div>
              <div className="civiler">
                {[1, 2, 3, 4].map((n) => (
                  <div className="yuva" key={n}>
                    <span className="civi" />
                    {(kat + n) % 3 === 0 ? (
                      <span className="bos-iz">
                        <span className="no">{kat * 100 + n}</span>
                      </span>
                    ) : (
                      <span className="anahtarlik">
                        <span className="no">{kat * 100 + n}</span>
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

export default AnaSayfa

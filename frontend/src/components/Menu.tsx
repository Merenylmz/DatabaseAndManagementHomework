import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import type { Rol } from '../oturum/oturum'
import { useOturum } from '../oturum/useOturum'
import Logo from './Logo'

type Baglanti = { adres: string; yazi: string }

// Her rol menüde sadece kendi sayfalarını görür. Adresler App.tsx'teki Route'larla aynı olmalı.
const rolMenusu: Record<Rol, Baglanti[]> = {
  misafir: [
    { adres: '/arama', yazi: 'Oda ara' },
    { adres: '/rezervasyonlarim', yazi: 'Rezervasyonlarım' },
  ],
  resepsiyon: [
    { adres: '/resepsiyon', yazi: 'Giriş/çıkış' },
    { adres: '/oda-durumu', yazi: 'Oda durumu' },
  ],
  yonetici: [
    // Odalar, sezon fiyatları, ek hizmetler, personel, misafirler: YonetimSekmeleri.tsx
    { adres: '/yonetim/odalar', yazi: 'Yönetim' },
    { adres: '/resepsiyon', yazi: 'Resepsiyon' },
    { adres: '/oda-durumu', yazi: 'Oda durumu' },
    { adres: '/rapor', yazi: 'Aylık rapor' },
    { adres: '/islem-gecmisi', yazi: 'İşlem geçmişi' },
  ],
}

const rolAdi: Record<Rol, string> = {
  misafir: 'Misafir',
  resepsiyon: 'Resepsiyon',
  yonetici: 'Yönetici',
}

const misafirMenusu: Baglanti[] = [
  { adres: '/giris', yazi: 'Giriş yap' },
  { adres: '/kayit', yazi: 'Kayıt ol' },
]

function Menu() {
  const { kullanici, cikisYap } = useOturum()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const baglantilar = kullanici ? rolMenusu[kullanici.rol] : misafirMenusu

  const cikis = () => {
    cikisYap()
    navigate('/giris')
  }

  return (
    <header className="menu">
      <Link to="/" className="menu-logo">
        <Logo />
        Bordo Mavi Otel
      </Link>
      <nav className="menu-baglantilar">
        {baglantilar.map((b) => (
          <NavLink
            key={b.adres}
            to={b.adres}
            // Yönetim bağlantısı bütün /yonetim sayfalarında seçili görünür
            className={({ isActive }) =>
              isActive || (b.yazi === 'Yönetim' && pathname.startsWith('/yonetim/')) ? 'active' : undefined
            }
          >
            {b.yazi}
          </NavLink>
        ))}
      </nav>
      {kullanici && (
        <div className="menu-kullanici">
          <span>
            {kullanici.email}
            {kullanici.rol !== 'misafir' && ` (${rolAdi[kullanici.rol]})`}
          </span>
          <button type="button" className="kucuk-dugme" onClick={cikis}>
            Çıkış yap
          </button>
        </div>
      )}
    </header>
  )
}

export default Menu

import { NavLink } from 'react-router-dom'

// Yönetim sayfalarının alt menüsü. Üst menüde bunların hepsi tek "Yönetim" bağlantısıdır.
export const yonetimSekmeleri = [
  { adres: '/yonetim/odalar', yazi: 'Odalar' },
  { adres: '/yonetim/sezon-fiyatlari', yazi: 'Sezon fiyatları' },
  { adres: '/yonetim/ek-hizmetler', yazi: 'Ek hizmetler' },
  { adres: '/yonetim/personel', yazi: 'Personel' },
  { adres: '/yonetim/misafirler', yazi: 'Misafirler' },
]

function YonetimSekmeleri() {
  return (
    <nav className="sekmeler" aria-label="Yönetim">
      {yonetimSekmeleri.map((s) => (
        <NavLink key={s.adres} to={s.adres}>
          {s.yazi}
        </NavLink>
      ))}
    </nav>
  )
}

export default YonetimSekmeleri

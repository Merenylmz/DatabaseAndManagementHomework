import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Duzen from './components/Duzen'
import KorumaliSayfa from './components/KorumaliSayfa'
import OturumSaglayici from './oturum/OturumSaglayici'
import AnaSayfa from './pages/ana-sayfa/AnaSayfa'
import BulunamadiSayfasi from './pages/BulunamadiSayfasi'
//import YakindaSayfasi from './pages/YakindaSayfasi'
import GirisSayfasi from './pages/giris/GirisSayfasi'
import KayitSayfasi from './pages/kayit/KayitSayfasi'
import ResepsiyonSayfasi from './pages/resepsiyon/ResepsiyonSayfasi'
import AramaSayfasi from './pages/arama/AramaSayfasi'
import RezervasyonlarimSayfasi from './pages/rezervasyon/RezervasyonlarimSayfasi'
import OdaYonetimiSayfasi from './pages/oda-yonetimi/OdaYonetimiSayfasi'
import SezonFiyatiSayfasi from './pages/sezon-fiyati/SezonFiyatiSayfasi'
import OdaDurumuSayfasi from './pages/oda-durumu/OdaDurumuSayfasi'
import AylikRaporSayfasi from './pages/rapor/AylikRaporSayfasi'
import IslemGecmisiSayfasi from './pages/yonetim/IslemGecmisiSayfasi'
import EkHizmetYonetimiSayfasi from './pages/yonetim/EkHizmetYonetimiSayfasi'
import PersonelYonetimiSayfasi from './pages/yonetim/PersonelYonetimiSayfasi'
import MisafirListesiSayfasi from './pages/yonetim/MisafirListesiSayfasi'

function App() {
  return (
    <OturumSaglayici>
      <BrowserRouter>
        <Routes>
          <Route element={<Duzen />}>
            <Route path="/" element={<AnaSayfa />} />
            <Route path="/giris" element={<GirisSayfasi/>} />
            <Route path="/kayit" element={<KayitSayfasi/>} />

            <Route element={<KorumaliSayfa roller={['misafir']} />}>
              <Route path="/arama" element={<AramaSayfasi />} />
              <Route path="/rezervasyonlarim" element={<RezervasyonlarimSayfasi />} />
            </Route>

            <Route element={<KorumaliSayfa roller={['resepsiyon', 'yonetici']} />}>
              <Route path="/resepsiyon" element={<ResepsiyonSayfasi />} />
              <Route path="/oda-durumu" element={<OdaDurumuSayfasi />} />
            </Route>

            <Route element={<KorumaliSayfa roller={['yonetici']} />}>
              <Route path="/yonetim/odalar" element={<OdaYonetimiSayfasi />} />
              <Route path="/yonetim/sezon-fiyatlari" element={<SezonFiyatiSayfasi />} />
              <Route path="/yonetim/ek-hizmetler" element={<EkHizmetYonetimiSayfasi/>} />
              <Route path="/yonetim/personel" element={<PersonelYonetimiSayfasi/>} />
              <Route path="/yonetim/misafirler" element={<MisafirListesiSayfasi/>} />
              <Route path="/rapor" element={<AylikRaporSayfasi />} />
              <Route path="/islem-gecmisi" element={<IslemGecmisiSayfasi />} />
            </Route>

            <Route path="*" element={<BulunamadiSayfasi />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </OturumSaglayici>
  )
}

export default App

import { Outlet, useLocation } from 'react-router-dom'
import HataSiniri from './HataSiniri'
import Menu from './Menu'
import YonetimSekmeleri from './YonetimSekmeleri'

// Her sayfanın ortak iskeleti: üstte menü, altta o anki sayfa (Outlet)
function Duzen() {
  const { pathname } = useLocation()

  return (
    <>
      <Menu />
      {pathname.startsWith('/yonetim/') && <YonetimSekmeleri />}
      {/* Bir sayfa çökse de menü çalışmaya devam eder. key sayesinde başka sayfaya geçince hata ekranı kalkar. */}
      <HataSiniri key={pathname}>
        <Outlet />
      </HataSiniri>
    </>
  )
}

export default Duzen

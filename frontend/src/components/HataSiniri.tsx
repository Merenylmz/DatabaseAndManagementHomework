import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hataVar: boolean }

// Bir sayfa çizilirken hata çıkarsa React bütün ekranı boşaltır.
// Bu bileşen hatayı yakalar ve boş ekran yerine bir mesaj gösterir.
// React bunu sadece class bileşenle yapmaya izin veriyor, bu yüzden diğerlerinden farklı yazıldı.
class HataSiniri extends Component<Props, State> {
  state: State = { hataVar: false }

  static getDerivedStateFromError(): State {
    return { hataVar: true }
  }

  componentDidCatch(hata: unknown) {
    console.error('Sayfa çizilirken hata:', hata)
  }

  render() {
    if (this.state.hataVar) {
      return (
        <main className="sayfa">
          <h1>Bir şeyler ters gitti</h1>
          <p className="hata">Bu sayfa gösterilirken beklenmeyen bir hata oluştu.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Sayfayı yenile
          </button>
        </main>
      )
    }
    return this.props.children
  }
}

export default HataSiniri

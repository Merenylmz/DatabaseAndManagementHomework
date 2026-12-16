type Deger = { etiket: string; deger: number }

type Props = {
  baslik: string
  degerler: Deger[]
  // Çubuğun tam dolu olduğu değer. Verilmezse en büyük değer kullanılır.
  enBuyuk?: number
  // Farklı renkte gösterilecek çubuğun sırası (ör. bu ay)
  vurgu?: number
  yaz: (deger: number) => string
}

// Kütüphanesiz basit çubuk grafik: her çubuğun yüksekliği, değerin en büyük değere oranı kadar
function CubukGrafik({ baslik, degerler, enBuyuk, vurgu, yaz }: Props) {
  const ust = enBuyuk ?? Math.max(...degerler.map((d) => d.deger))

  return (
    <figure className="grafik">
      <figcaption>{baslik}</figcaption>
      <div className="grafik-alan">
        {degerler.map((d, i) => {
          const yuzde = ust > 0 ? (d.deger / ust) * 100 : 0
          return (
            // title: fare çubuğun üstüne gelince tam değer görünür
            <div key={d.etiket} className="grafik-sutun" title={`${d.etiket}: ${yaz(d.deger)}`}>
              <div className={`grafik-cubuk${i === vurgu ? ' vurgulu' : ''}`} style={{ height: `${yuzde}%` }} />
              <span className="grafik-etiket">{d.etiket}</span>
            </div>
          )
        })}
      </div>
    </figure>
  )
}

export default CubukGrafik

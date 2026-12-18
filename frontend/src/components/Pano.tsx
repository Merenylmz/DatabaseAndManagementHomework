import type { CSSProperties, ReactNode } from 'react'

// Panoda gösterilecek her odanın en az bu alanları olmalı
export type PanoOda = {
  oda_id: number
  oda_numarasi: string
  kat: number
  oda_tipi: string
}

// asili: true ise pirinç anahtarlık (oda boş ya da temizlikte/bakımda), false ise boş çivi (oda dolu)
export type Gorunum = {
  asili: boolean
  sinif?: string
  alt?: string
  kurdele?: string
  etiket?: string
}

export type LejantTuru = 'bos' | 'dolu' | 'temizlik' | 'bakim'

type Props<T extends PanoOda> = {
  odalar: T[]
  goster: (oda: T) => Gorunum
  seciliId?: number | null
  onSec?: (oda: T) => void
  baslik?: string
  aciklama?: string
  lejant?: LejantTuru[]
  children?: ReactNode
}

const lejantYazisi: Record<LejantTuru, string> = {
  bos: 'Anahtar asılı: boş',
  dolu: 'Çivi boş: dolu',
  temizlik: 'Temizlikte',
  bakim: 'Bakımda',
}

// Anahtar panosu: odalar katlara göre çivi sıraları hâlinde dizilir, en üst kat en üstte.
// Bileşen API çağırmaz, odaları ve her odanın nasıl görüneceğini sayfa verir.
function Pano<T extends PanoOda>({ odalar, goster, seciliId, onSec, baslik, aciklama, lejant = [], children }: Props<T>) {
  const katlar = new Map<number, T[]>()
  for (const oda of odalar) {
    katlar.set(oda.kat, [...(katlar.get(oda.kat) ?? []), oda])
  }
  const sirali = [...katlar.entries()].sort((a, b) => b[0] - a[0])

  // Sallanma animasyonunda anahtarlar sırayla hareket etsin diye her asılı anahtara sıra numarası
  const sira = new Map<number, number>()
  for (const [, katOdalari] of sirali) {
    for (const oda of katOdalari) {
      if (goster(oda).asili) sira.set(oda.oda_id, sira.size)
    }
  }

  return (
    <section className="pano" aria-label={baslik}>
      {(baslik || aciklama) && (
        <div className="pano-ust">
          {baslik && <h2>{baslik}</h2>}
          {aciklama && <p>{aciklama}</p>}
        </div>
      )}

      {sirali.map(([kat, katOdalari]) => (
        <div className="kat" key={kat}>
          <div className="kat-adi">{kat}. kat</div>
          <div className="civiler">
            {katOdalari.map((oda) => {
              const g = goster(oda)
              const secili = seciliId === oda.oda_id
              const etiket = g.etiket ?? `Oda ${oda.oda_numarasi}`
              return (
                <div className="yuva" key={oda.oda_id}>
                  <span className="civi" aria-hidden="true" />
                  {g.asili ? (
                    <button
                      type="button"
                      className={`anahtarlik ${g.sinif ?? ''}`}
                      style={{ '--i': sira.get(oda.oda_id) } as CSSProperties}
                      aria-pressed={secili}
                      aria-label={etiket}
                      onClick={() => onSec?.(oda)}
                      disabled={!onSec}
                    >
                      <span className="no">{oda.oda_numarasi}</span>
                      <span className="tip">{oda.oda_tipi}</span>
                      {g.alt && <span className="fiyat">{g.alt}</span>}
                      {g.kurdele && (
                        <span className="kurdele" aria-hidden="true">
                          {g.kurdele}
                        </span>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="bos-iz"
                      aria-pressed={secili}
                      aria-label={etiket}
                      onClick={() => onSec?.(oda)}
                      disabled={!onSec}
                    >
                      <span className="no">{oda.oda_numarasi}</span>
                      <span>{g.alt}</span>
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {lejant.length > 0 && (
        <div className="lejant">
          {lejant.map((l) => (
            <span key={l}>
              <i className={`l-${l}`} />
              {lejantYazisi[l]}
            </span>
          ))}
        </div>
      )}
      {children}
    </section>
  )
}

export default Pano

# Test senaryoları: oda ve rezervasyon

Tarih: 8 Aralık 2026 (denendiği gün: 7 Aralık 2026).
Her senaryo "şunu yap, şu sonucu bekle" biçimindedir. Senaryolar API üzerinden, `testler/oda_rezervasyon.test.ts` betiğiyle tek tek denendi.

## Nasıl çalıştırılır

1. Backend'i başlat: `npm run dev`
2. Başka bir terminalde: `npx ts-node testler/oda_rezervasyon.test.ts`

Betik her çalıştırmada yeni test kayıtları (oda tipi, oda, misafir, rezervasyon) eklediği için asıl veritabanı yerine bir deneme veritabanında çalıştırılması önerilir. Bu sonuçlar için boş bir `otel_test` veritabanı kuruldu (migration + `npm run db:sql` + `npm run db:seed`) ve backend bu veritabanına bağlandı.

Testte kullanılan hesaplar: yönetici `admin1@otel.com`, resepsiyon `personel1@otel.com` (şifre `personel123`). İki misafir hesabı (A ve B) betik tarafından kayıt sayfasıyla oluşturuldu. Tarihler geçmişte kalmasın diye 2030 yılı seçildi.

## 1. Oda tipi

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| OT1 | Giriş yapmadan oda tipleri listelenir | `GET /api/oda-tipi` (token yok) | 200, liste döner | Geçti |
| OT2 | Yönetici oda tipi ekler | `POST /api/oda-tipi` kapasite 2, fiyat 1500 | 201 | Geçti |
| OT3 | Temel fiyatı 0 olan oda tipi reddedilir | `POST /api/oda-tipi` fiyat 0 | 400, "Temel fiyat 0'dan büyük olmalı" | Geçti |
| OT4 | Misafir oda tipi ekleyemez | `POST /api/oda-tipi` misafir token'ıyla | 403 | Geçti |
| OT5 | Giriş yapmadan oda tipi eklenemez | `POST /api/oda-tipi` token yok | 401 | Geçti |

## 2. Oda

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| O1 | Yönetici oda ekler | `POST /api/oda` | 201, durumu "bos" | Geçti |
| O2 | Aynı oda numarası ikinci kez eklenemez | Aynı numarayla tekrar `POST /api/oda` | 409, "Bu oda numarası zaten kullanılıyor" | Geçti |
| O3 | Olmayan oda tipine oda eklenemez | `oda_tipi_id: 999999` | 400, "Seçilen oda tipi bulunamadı" | Geçti |
| O4 | Resepsiyon odaları listeler | `GET /api/oda` resepsiyon token'ıyla | 200 | Geçti |
| O5 | Misafir oda listesini göremez | `GET /api/oda` misafir token'ıyla | 403 | Geçti |
| O6 | Yönetici odanın katını günceller | `PUT /api/oda/:id` `{ kat: 10 }` | 200, kat 10 olur | Geçti |
| O7 | Rezervasyonu olmayan oda silinir | Yeni oda ekle, `DELETE /api/oda/:id` | 200 | Geçti |

## 3. Sezon fiyatı

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| S1 | Yönetici yaz sezonu fiyatı ekler | 01.07.2030 – 31.08.2030, 2500 ₺ | 201 | Geçti |
| S2 | Tarihleri çakışan ikinci sezon reddedilir | 15.08.2030 – 15.09.2030 | 409, "Bu tarihler başka bir sezonla çakışıyor" | Geçti |
| S3 | Bitişi başlangıçtan önce olan sezon reddedilir | Başlangıç 10.10.2030, bitiş 01.10.2030 | 400 | Geçti |

## 4. Boş oda arama (Prosedür 1)

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| B1 | Yeni oda boş oda aramasında çıkar | `GET /api/oda/bos?giris=2030-07-10&cikis=2030-07-13&odaTipiId=..` | 200, yeni oda listede | Geçti |
| B2 | Çıkışı girişten önce olan arama reddedilir | `giris=2030-07-13&cikis=2030-07-10` | 400 | Geçti |

## 5. Rezervasyon (Trigger 1)

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| R1 | Misafir boş odaya rezervasyon yapar | Misafir A, 10–13 Temmuz 2030, 2 kişi | 201, durumu "onayli" | Geçti |
| R2 | Rezerve edilen oda artık boş oda aramasında çıkmaz | B1'deki aramayı tekrarla | 200, oda listede yok | Geçti |
| R3 | Aynı odaya çakışan tarihte rezervasyon reddedilir | Misafir B, 12–15 Temmuz | 409, "Oda bu tarihlerde dolu" | Geçti |
| R4 | Önceki misafirin çıkış günü giriş yapılabilir | Misafir B, 13–15 Temmuz | 201 | Geçti |
| R5 | Geçmiş tarihe rezervasyon yapılamaz | 01–03 Ocak 2020 | 400, "Geçmiş bir tarihe rezervasyon yapılamaz" | Geçti |
| R6 | Oda kapasitesinden fazla kişi reddedilir | 2 kişilik odaya 5 kişi | 400, "Bu oda en fazla 2 kişiliktir" | Geçti |
| R7 | Giriş ve çıkışı aynı gün olan rezervasyon reddedilir | Giriş = çıkış = 05.09.2030 | 400 | Geçti |
| R8 | Olmayan odaya rezervasyon yapılamaz | `oda_id: 999999` | 404, "Oda bulunamadı" | Geçti |
| R9 | Resepsiyon misafir seçmeden rezervasyon yapamaz | Resepsiyon, `misafir_id` yok | 400, "misafir_id gönderilmeli" | Geçti |
| R10 | Resepsiyon misafir adına rezervasyon yapar | Resepsiyon, `misafir_id` = Misafir B | 201, kayıt Misafir B'ye ait | Geçti |
| R11 | Misafir sadece kendi rezervasyonlarını görür | `GET /api/rezervasyon/benim` Misafir A | 200, sadece R1'deki kayıt | Geçti |

## 6. İptal (Trigger 3)

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| I1 | Misafir başkasının rezervasyonunu iptal edemez | Misafir B, R1'deki kaydı iptal | 403, "Bu rezervasyon size ait değil" | Geçti |
| I2 | Misafir kendi rezervasyonunu iptal eder | Misafir A, `PATCH /api/rezervasyon/:id/iptal` | 200, durumu "iptal" | Geçti |
| I3 | İptal edilmiş rezervasyon tekrar iptal edilemez | Aynı isteği tekrarla | 409, "Rezervasyon zaten iptal edilmiş" | Geçti |
| I4 | İptal edilen tarihlere yeniden rezervasyon yapılabilir | Misafir B, 10–13 Temmuz | 201 (Trigger 1 iptalleri saymaz) | Geçti |
| I5 | Rezervasyonu olan oda silinemez | `DELETE /api/oda/:id` | 409 | Geçti |
| I6 | İptal işlemi işlem geçmişine yazılır | `GET /api/rapor/islem-gecmisi?tablo=rezervasyon&islem=UPDATE` | 200, kayıtta yeni durum "iptal" | Geçti |

## Sonuç

34 senaryonun 34'ü geçti. Çakışan rezervasyon hem trigger seviyesinde (R3) reddedildi hem de bitişik tarihler (R4) ve iptal edilen tarihler (I4) doğru şekilde kabul edildi. Veritabanı seviyesindeki ayrıntılı trigger testi için ayrıca `sql/test_cakisma.sql` dosyası vardır.

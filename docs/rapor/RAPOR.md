# Otel Rezervasyon ve Yönetim Sistemi: Proje Raporu

| | |
|---|---|
| **Ders** | Veritabanı Yönetim Sistemleri (2026–2027 Güz) |
| **Proje** | Bordo Mavi Otel: otel rezervasyon ve yönetim sistemi |
| **Ekip** | Yasin Uzun (455102) · Muhammet Eren Yılmaz (455138) |
| **Teknolojiler** | PostgreSQL, Node.js, Express, TypeScript, Prisma, React |
| **Kaynak kod** | https://github.com/Merenylmz/DatabaseAndManagementHomework |
| **Tanıtım videosu** | (video linki buraya eklenecek) |
| **Tarih** | Aralık 2026 |

Raporun her bölümünde o bölümü kimin hazırladığı yazılıdır. Bölümlerin ilk hâlleri `docs/rapor/` klasöründeki ayrı dosyalardadır, bu dosya hepsini tek raporda toplar.

## İçindekiler

1. Giriş
2. Teknoloji seçimi
3. Veritabanı tasarımı
4. CHECK kuralları
5. Trigger'lar
6. Prosedürler
7. View'lar
8. Transaction ve ROLLBACK
9. İndeks karşılaştırması
10. Test senaryoları
11. Arayüz ekranları
12. Kurulum ve çalıştırma
13. İş bölümü
14. Sonuç

## 1. Giriş

*Hazırlayan: Yasin Uzun*

Bu proje bir otelin rezervasyon ve günlük işlerini yöneten bir web uygulamasıdır. Sistemde üç rol vardır:

- **Misafir:** Kayıt olur, tarih ve oda tipine göre boş oda arar, rezervasyon yapar, rezervasyonlarını görür ve iptal eder.
- **Resepsiyon:** Bugün gelecek ve gidecek misafirleri görür, check-in ve check-out yapar, konaklamaya ek hizmet ekler, ödeme alır, temizlik kaydı girer.
- **Yönetici:** Oda tiplerini, odaları, sezon fiyatlarını, ek hizmetleri, personeli ve misafirleri yönetir. Aylık doluluk ve gelir raporunu grafikle görür, işlem geçmişini (log) inceler.

Projenin ağırlık noktası veritabanıdır. İş kurallarının önemli bir kısmı uygulamada değil, doğrudan PostgreSQL içinde tutulur:

| Nesne | Adet | Ne yapar |
|---|---|---|
| Tablo | 13 | Oda, misafir, rezervasyon, konaklama, ödeme vb. (3NF) |
| CHECK kuralı | 3 | Tarih ve fiyat gibi alanlarda yanlış veriyi reddeder |
| Trigger | 3 | Çakışan rezervasyonu engeller, oda durumunu günceller, değişiklikleri loglar |
| Prosedür (FUNCTION) | 3 | Boş odalar, konaklama tutarı, aylık rapor |
| View | 2 | Bugünkü giriş/çıkışlar, oda durumu |
| İndeks | 7 | Sık yapılan aramaları hızlandırır |

Tüm veritabanı tek dosyadan kurulabilir: `sql/otel_tam.sql` (tablolar, kurallar, trigger'lar, prosedürler, view'lar, indeksler ve örnek veri tek transaction içinde).

## 2. Teknoloji seçimi

*Hazırlayan: Yasin Uzun*

- **Veritabanı: PostgreSQL.** Trigger, PL/pgSQL fonksiyonları, view, CHECK kısıtları ve `EXPLAIN ANALYZE` ile sorgu ölçümü ödevde istenen her şeyi karşılıyor.
- **Backend: Node.js, Express ve TypeScript.** Node.js'i seçtik, çünkü ikimiz de JavaScript biliyorduk ve backend ile frontend'i aynı dille (TypeScript) yazabildik; Express ile REST API'yi az kodla kurduk, PostgreSQL'e de Prisma üzerinden güvenli şekilde bağlandık.
- **Katmanlı mimari.** İstek sırayla Route, Controller, Service ve Repository katmanlarından geçer. Controller isteği karşılar, Service iş kurallarını uygular, veritabanına sadece Repository (`src/repositories/`) erişir. Entity'ler `prisma/schema.prisma` içindeki modellerdir.
- **Prisma.** Tablolar Prisma şemasında tanımlandı ve migration'larla oluşturuldu. Trigger, prosedür ve view'lar Prisma'nın desteklemediği nesneler olduğu için `sql/` klasöründe düz SQL olarak yazıldı; backend bunları `src/utils/sqlCagir.ts` içindeki yardımcılarla (`$queryRaw`) çağırır.
- **Frontend: React ve Vite.** Aylık rapor grafiği ek kütüphane kullanmadan, CSS ile çizen kendi bileşenimizle (`CubukGrafik.tsx`) yapıldı.
- **Diğer:** JWT ile giriş ve rol kontrolü, bcrypt ile şifre saklama, Zod ile istek doğrulama, Nodemailer ile rezervasyon onay e-postası.

## 3. Veritabanı tasarımı

### 3.1 ER diyagramı

*Hazırlayan: Yasin Uzun*

![ER diyagramı](../../dbDiagram.svg)

### 3.2 Tablolar

*Hazırlayan: Yasin Uzun*

Sistem 13 tablodan oluşur. Alanların tam listesi `Tables.md` dosyasındadır.

| Grup | Tablo | Ne tutar |
|---|---|---|
| Oda | `oda_tipi` | Oda tipleri: ad, kapasite, temel fiyat |
| | `oda` | Odalar: numara, kat, durum (boş, dolu, temizlikte, bakımda) |
| | `sezon_fiyati` | Oda tipine ve tarih aralığına göre gecelik fiyat |
| Kişi | `misafir` | Misafir kimlik ve iletişim bilgileri |
| | `personel` | Otel çalışanları |
| | `kullanici` | Giriş hesapları: e-posta, şifre özeti, rol; misafire veya personele bağlı |
| Rezervasyon | `rezervasyon` | Hangi misafir, hangi oda, hangi tarihler, durum |
| | `konaklama` | Check-in ile başlayan gerçek kalış; giriş ve çıkış zamanı |
| | `ek_hizmet` | Satılan hizmetler (kahvaltı, oda servisi vb.) |
| | `konaklama_hizmeti` | Konaklamada alınan hizmetler ve adetleri (N:M ara tablo) |
| | `odeme` | Check-out'ta alınan ödemeler |
| Diğer | `temizlik_kaydi` | Hangi oda, ne zaman, kim tarafından temizlendi |
| | `islem_log` | Rezervasyon ve ödeme tablolarındaki her değişiklik (Trigger 3) |

Enum'lar: `oda_durumu` (bos, dolu, temizlikte, bakimda), `kullanici_rol` (misafir, resepsiyon, yonetici), `rezervasyon_durumu` (beklemede, onayli, iptal, tamamlandi), `odeme_turu` (nakit, kredi_karti, havale).

### 3.3 Normalizasyon (3NF)

*Hazırlayan: Muhammet Eren Yılmaz*

Bu bölümde, Otel Rezervasyon ve Yönetim Sistemi veritabanı şemasının neden **3. Normal Form (3NF)** kurallarına uygun olarak tasarlandığı, veri tekrarının (redundancy) nasıl önlendiği ve güncelleme/silme/ekleme anomalilerinin nasıl engellendiği proje tabloları üzerinden örneklerle açıklanmaktadır.


#### 1. Birinci Normal Form (1NF) Uygunluğu
Bir tablonun 1NF olması için her sütunun yalnızca **atomik (bölünemez)** tek bir değer tutması, tekrarlayan sütun gruplarının bulunmaması ve her satırın benzersiz bir birincil anahtara (Primary Key) sahip olması gerekir.

* **Projedeki Uygulama:**
  * Tüm tablolarımızda benzersiz `id` birincil anahtarı bulunmaktadır.
  * Bir konaklama sırasında misafirin aldığı birden fazla ek hizmet (`Kahvaltı`, `SPA`, `Oda Servisi` vb.), `konaklama` tablosunda tek bir sütuna virgülle yazılarak (`"Kahvaltı, SPA"`) veya `hizmet1`, `hizmet2` şeklinde tekrarlayan sütunlar açılarak tutulmamıştır. Bunun yerine **`konaklama_hizmeti`** ara tablosu oluşturularak her hizmet satır bazında atomik olarak kaydedilmiştir.
  * Benzer şekilde `misafir` ve `personel` tablolarında `ad` ve `soyad` alanları ayrı sütunlarda atomik olarak tutulmaktadır.


#### 2. İkinci Normal Form (2NF) Uygunluğu
Bir tablonun 2NF olması için 1NF kurallarını sağlaması ve anahtar olmayan tüm sütunların birincil anahtarın **tamamına** bağımlı olması (kısmi bağımlılık olmaması) gerekir.

* **Projedeki Uygulama:**
  * Tablolarımızda tek sütunlu yapay birincil anahtar (`id`) kullanıldığı için kısmi bağımlılık oluşmamaktadır.
  * Çoktan-çoğa (N:M) ilişkiyi çözen **`konaklama_hizmeti`** tablosunda yalnızca o eşleşmeye özgü veriler (`konaklama_id`, `ek_hizmet_id`, `adet`, `zaman`) yer alır. Hizmetin adı veya birim fiyatı (`ad`, `fiyat`) bu tabloda tekrarlanmaz; yalnızca `ek_hizmet` tablosunda tutulur.


#### 3. Üçüncü Normal Form (3NF) Uygunluğu
Bir tablonun 3NF olması için 2NF'yi sağlaması ve anahtar olmayan hiçbir sütunun, anahtar olmayan başka bir sütuna bağımlı olmaması (**geçişli bağımlılık / transitive dependency** bulunmaması) gerekir. Kısacası her bilgi veritabanında **yalnızca tek bir yerde** tutulur.

Projemizdeki temel 3NF ayrıştırmaları ve örnekleri şunlardır:

##### Örnek 1: `oda` ve `oda_tipi` Ayrımı
* **Normalleştirilmemiş Hali (Hatalı):** Eğer `oda` tablosunda `oda_numarasi`, `kat`, `durum` alanlarının yanında `oda_tipi_adi`, `kapasite`, `aciklama` ve `temel_fiyat` bilgileri de tutulsaydı; oteldeki 30 adet "Standart Oda" için aynı kapasite, açıklama ve temel fiyat 30 kez tekrar edecekti. Fiyat değiştiğinde 30 satırın birden güncellenmesi gerekecekti (**güncelleme anomalisi**).
* **3NF Çözümümüz:** Oda tipine ait özellikler (`ad`, `kapasite`, `aciklama`, `temel_fiyat`) ayrı bir **`oda_tipi`** tablosuna taşınmıştır. **`oda`** tablosu yalnızca `oda_tipi_id` yabancı anahtarını (Foreign Key) tutar. Fiyat veya açıklama değiştiğinde tek bir satırın güncellenmesi yeterlidir.

##### Örnek 2: `rezervasyon` ve `misafir` Ayrımı
* **Normalleştirilmemiş Hali (Hatalı):** Misafirin `ad`, `soyad`, `kimlik_no`, `telefon` ve `e_posta` bilgileri doğrudan `rezervasyon` tablosunda tutulsaydı, otele 5 kez gelen bir misafirin tüm kimlik ve iletişim bilgileri 5 kez tekrar edecekti.
* **3NF Çözümümüz:** Kişisel bilgiler yalnızca **`misafir`** tablosunda tek bir kayıt olarak tutulur. **`rezervasyon`** tablosu sadece `misafir_id` referansını barındırır.

##### Örnek 3: `sezon_fiyati` Tablosunun Ayrılması
* **Normalleştirilmemiş Hali (Hatalı):** Tarihe göre değişen gecelik fiyatlar `oda` veya `oda_tipi` tablosuna eklenmeye çalışılsaydı veri tekrarı ve çoklu değer sorunu doğacaktı.
* **3NF Çözümümüz:** Dönemsel fiyatlar **`sezon_fiyati`** tablosunda `oda_tipi_id`, `baslangic_tarihi`, `bitis_tarihi` ve `gecelik_fiyat` şeklinde ayrıştırılmıştır.

##### Örnek 4: `kullanici` Tablosunun `misafir` ve `personel` ile Ayrıştırılması
* **Normalleştirilmemiş Hali (Hatalı):** Kimlik doğrulama bilgileri (`kullanici_adi`, `sifre_hash`, `rol`) hem `misafir` hem `personel` tablolarına ayrı ayrı eklenseydi giriş (login) ve yetkilendirme süreçleri bölünecek, rol bağımlı boş (NULL) sütunlar oluşacaktı.
* **3NF Çözümümüz:** Sisteme giriş yetkisi olan tüm hesaplar merkezi **`kullanici`** tablosunda toplanmış; ilgili kişi bilgilerine `misafir_id` veya `personel_id` ile bire-bir (1:1) ilişki üzerinden bağlanmıştır.

##### Örnek 5: Hesaplanan Verinin Saklanmaması (`toplam_tutar`)
* `konaklama` tablosunda toplam borç (`toplam_tutar`) alanı fiziksel sütun olarak tutulmamıştır. Çünkü bu değer, `sezon_fiyati` (veya `temel_fiyat`) ile `konaklama_hizmeti` üzerinden alınan ek hizmetlerin toplamından türetilebilen (hesaplanabilir) bir veridir. Bunun yerine veritabanı düzeyinde **`fn_konaklama_toplam_tutar` (Prosedür 2)** ile dinamik olarak hesaplanıp yalnızca kesinleşmiş tahsilat anında **`odeme`** tablosuna kaydedilir.


#### Özet

## 4. CHECK kuralları

*Hazırlayan: Muhammet Eren Yılmaz (kurallar), Yasin Uzun (rapor metni)*

**Dosya:** `sql/check_kurallari.sql`

CHECK kısıtı, bir sütuna girilen değerin bir koşulu sağlamasını veritabanının kendisine kontrol ettirir. Koşulu sağlamayan satır hiç kaydedilmez. Bu kontroller backend'de de (Zod) yapılıyor, ama veritabanındaki kural, veri hangi yoldan gelirse gelsin geçerlidir.

```sql
ALTER TABLE "rezervasyon" ADD CONSTRAINT check_tarih CHECK (cikis_tarihi > giris_tarihi);
ALTER TABLE "ek_hizmet"   ADD CONSTRAINT check_ek_hizmet_fiyat CHECK (fiyat > 0);
ALTER TABLE "oda_tipi"    ADD CONSTRAINT check_oda_fiyat CHECK (temel_fiyat > 0);
```

| Kural | Tablo | Engellediği hata |
|---|---|---|
| `check_tarih` | rezervasyon | Çıkış tarihi giriş tarihinden önce veya aynı gün olan rezervasyon |
| `check_ek_hizmet_fiyat` | ek_hizmet | Fiyatı 0 veya negatif olan hizmet |
| `check_oda_fiyat` | oda_tipi | Temel fiyatı 0 veya negatif olan oda tipi |

**Örnek** (18 Aralık 2026, örnek veriyle kurulmuş deneme veritabanı):
```
INSERT INTO rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi)
VALUES (1, 9, '2031-05-10', '2031-05-08', 1);
HATA:  "rezervasyon" tablosuna girilen yeni satır "check_tarih" check kısıtlamasını ihlal ediyor

INSERT INTO oda_tipi (ad, kapasite, temel_fiyat) VALUES ('Deneme', 2, 0);
HATA:  "oda_tipi" tablosuna girilen yeni satır "check_oda_fiyat" check kısıtlamasını ihlal ediyor

INSERT INTO ek_hizmet (ad, fiyat) VALUES ('Deneme', -50);
HATA:  "ek_hizmet" tablosuna girilen yeni satır "check_ek_hizmet_fiyat" check kısıtlamasını ihlal ediyor
```

## 5. Trigger'lar

Trigger, bir tabloya kayıt eklenirken, güncellenirken veya silinirken otomatik çalışan SQL kodudur. PostgreSQL'de önce trigger fonksiyonu (`RETURNS TRIGGER`) yazılır, sonra `CREATE TRIGGER` ile tabloya bağlanır.

| Trigger | Tablo | Ne zaman | Ne yapar |
|---|---|---|---|
| Trigger 1 `trg_rezervasyon_cakisma` | rezervasyon | BEFORE INSERT / UPDATE | Çakışan rezervasyonu reddeder |
| Trigger 2 `trg_konaklama_oda_durumu` | konaklama | AFTER INSERT / UPDATE | Check-in'de odayı "dolu", check-out'ta "temizlikte" yapar |
| Trigger 3 `trg_rezervasyon_log`, `trg_odeme_log` | rezervasyon, odeme | AFTER INSERT / UPDATE / DELETE | Değişikliği `islem_log` tablosuna yazar |

### 5.1 Trigger 1: çakışan rezervasyonu engelleme

*Hazırlayan: Yasin Uzun*

**Dosya:** `sql/trigger_cakisma.sql`

**Ne işe yarar?** Aynı oda için tarihleri çakışan iki rezervasyon olmasını engeller. Rezervasyon tablosuna bir kayıt eklenmeden veya güncellenmeden hemen önce (`BEFORE INSERT OR UPDATE`) çalışır. Çakışma varsa hata verir ve kayıt hiç yazılmaz.

**Neden veritabanında?** Bu kontrol sadece backend'de olsaydı, doğrudan SQL ile ya da başka bir programla eklenen bir kayıt kontrolü atlayabilirdi. Trigger, kayıt nereden gelirse gelsin çalışır.

**Aynı anda gelen rezervasyonlar:** İki işlem birbirinin henüz kaydedilmemiş satırını göremez. Bu yüzden trigger önce oda satırını `FOR UPDATE` ile kilitler: aynı odaya gelen ikinci rezervasyon ilkinin bitmesini bekler, sonra kontrol onun kaydını görür ve reddeder. Farklı odalar birbirini beklemez.

```sql
CREATE OR REPLACE FUNCTION rezervasyon_cakisma_kontrol() RETURNS trigger AS $$
BEGIN
    PERFORM 1 FROM oda WHERE id = NEW.oda_id FOR UPDATE;

    IF NEW.durum <> 'iptal' AND EXISTS (
        SELECT 1 FROM rezervasyon r
        WHERE r.oda_id = NEW.oda_id
        AND r.id <> NEW.id
        AND r.durum <> 'iptal'
        AND NEW.giris_tarihi < r.cikis_tarihi
        AND NEW.cikis_tarihi > r.giris_tarihi
    ) THEN
        RAISE EXCEPTION 'Oda bu tarihlerde dolu';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_rezervasyon_cakisma
BEFORE INSERT OR UPDATE ON rezervasyon
FOR EACH ROW EXECUTE FUNCTION rezervasyon_cakisma_kontrol();
```

**Önemli ayrıntılar:**
- **Çakışma koşulu:** `yeni giriş < eski çıkış` ve `yeni çıkış > eski giriş`. İki tarih aralığı ancak bu iki şart birlikte doğruysa kesişir.
- **Çıkış günü boş sayılır:** Karşılaştırmalar `<` ve `>` ile yapıldığı için (`<=` değil), bir misafirin çıktığı gün başka misafir aynı odaya girebilir.
- **İptaller sayılmaz:** `r.durum <> 'iptal'` sayesinde iptal edilmiş rezervasyonlar odayı tutmaz. Yeni kayıt iptal durumundaysa da kontrol yapılmaz.
- **Kayıt kendisiyle karşılaştırılmaz:** `r.id <> NEW.id` olmasaydı, bir rezervasyonu güncellemek (ör. iptal etmek) kendi tarihleriyle çakıştığı için hep reddedilirdi.
- **Backend'de kullanımı:** `src/services/rezervasyon.service.ts` bu hatayı yakalar ve kullanıcıya 409 koduyla "Oda bu tarihlerde dolu" mesajı döner.
- **Hız:** `idx_rezervasyon_oda_tarih` indeksi (oda_id, giris_tarihi, cikis_tarihi) bu sorguyu hızlandırır.

**Örnek:** 104 numaralı odada 7–14 Aralık arası bir rezervasyon var.

Çakışan kayıt (10–12 Aralık) reddedilir:
```
INSERT INTO rezervasyon (misafir_id, oda_id, giris_tarihi, cikis_tarihi, kisi_sayisi)
VALUES (5, 4, '2026-12-10', '2026-12-12', 1);

HATA:  Oda bu tarihlerde dolu
BAĞLAM:  rezervasyon_cakisma_kontrol() PL/pgSQL fonksiyonu, 11. satır, RAISE içinde
```

Önceki misafirin çıkış günü başlayan kayıt (14–16 Aralık) kabul edilir:
```
 id  | oda_id | giris_tarihi | cikis_tarihi |   durum
-----+--------+--------------+--------------+-----------
 202 |      4 | 2026-12-14   | 2026-12-16   | beklemede
```

Ayrıntılı veritabanı testi `sql/test_cakisma.sql` dosyasındadır, API üzerinden yapılan testler Bölüm 10.1’dedir (R3, R4, I4).

### 5.2 Trigger 2: oda durumunu otomatik güncelleme

*Hazırlayan: Muhammet Eren Yılmaz*

**Dosya:** `sql/trigger2_oda_durumu.sql`

**Ne işe yarar?** `konaklama` tablosuna yeni bir check-in kaydı eklendiğinde (`INSERT`) ilgili odanın durumunu otomatik olarak `dolu` yapar. Konaklama kaydı güncellenip `gerceklesen_cikis` alanı ilk kez doldurulduğunda (`UPDATE`) ise odanın durumunu `temizlikte` yapar. Böylece oda durumu uygulama katmanından bağımsız olarak veritabanı düzeyinde tutarlı kalır.

```sql
CREATE OR REPLACE FUNCTION fn_oda_durumu_guncelle()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.gerceklesen_cikis IS NULL THEN
        UPDATE oda
        SET durum = 'dolu'
        WHERE id = (SELECT oda_id FROM rezervasyon WHERE id = NEW.rezervasyon_id);
    ELSIF TG_OP = 'UPDATE' AND NEW.gerceklesen_cikis IS NOT NULL AND OLD.gerceklesen_cikis IS NULL THEN
        UPDATE oda
        SET durum = 'temizlikte'
        WHERE id = (SELECT oda_id FROM rezervasyon WHERE id = NEW.rezervasyon_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_konaklama_oda_durumu
AFTER INSERT OR UPDATE ON konaklama
FOR EACH ROW
EXECUTE FUNCTION fn_oda_durumu_guncelle();
```

**Önemli ayrıntılar:**
- **Konaklamada oda numarası yok:** Konaklama sadece `rezervasyon_id` tutar (3NF). Bu yüzden oda, rezervasyon üzerinden alt sorguyla bulunur.
- **Sadece ilk çıkışta:** `OLD.gerceklesen_cikis IS NULL` şartı sayesinde, çıkışı yapılmış bir konaklamanın başka bir alanı güncellenirse oda tekrar "temizlikte" yapılmaz.
- **AFTER trigger:** Konaklama kaydı başarıyla yazıldıktan sonra çalışır; kayıt reddedilirse oda durumu da değişmez.

**Örnek** (18 Aralık 2026, deneme veritabanı). 102 numaralı odaya check-in yapılır, sonra çıkış verilir:
```
INSERT INTO konaklama (rezervasyon_id, personel_id, gerceklesen_giris)
VALUES (202, 1, '2026-12-17 14:00');

SELECT id, oda_numarasi, durum FROM oda WHERE id = 2;
 id | oda_numarasi | durum
----+--------------+-------
  2 | 102          | dolu

UPDATE konaklama SET gerceklesen_cikis = NOW() WHERE rezervasyon_id = 202;

SELECT id, oda_numarasi, durum FROM oda WHERE id = 2;
 id | oda_numarasi |   durum
----+--------------+------------
  2 | 102          | temizlikte
```

![Trigger 2 ekran görüntüsü](../ScreenShots/tg2.png)

### 5.3 Trigger 3: işlem geçmişi (log)

*Hazırlayan: Muhammet Eren Yılmaz*

**Dosya:** `sql/trigger3_islem_log.sql`

**Ne işe yarar?** Kritik tablolar olan `rezervasyon` ve `odeme` üzerindeki tüm `INSERT`, `UPDATE` ve `DELETE` işlemlerini yakalar. Tablonun adını, işlem türünü, satırın önceki hâlini (`eski_veri`) ve yeni hâlini (`yeni_veri`) JSON olarak `islem_log` tablosuna yazar. Yöneticinin "İşlem geçmişi" sayfası bu tabloyu okur.

```sql
CREATE OR REPLACE FUNCTION fn_islem_logla()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO islem_log (tablo_adi, islem_turu, eski_veri, yeni_veri)
        VALUES (TG_TABLE_NAME, 'INSERT', NULL, row_to_json(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO islem_log (tablo_adi, islem_turu, eski_veri, yeni_veri)
        VALUES (TG_TABLE_NAME, 'UPDATE', row_to_json(OLD), row_to_json(NEW));
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO islem_log (tablo_adi, islem_turu, eski_veri, yeni_veri)
        VALUES (TG_TABLE_NAME, 'DELETE', row_to_json(OLD), NULL);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_rezervasyon_log
AFTER INSERT OR UPDATE OR DELETE ON rezervasyon
FOR EACH ROW EXECUTE FUNCTION fn_islem_logla();

CREATE TRIGGER trg_odeme_log
AFTER INSERT OR UPDATE OR DELETE ON odeme
FOR EACH ROW EXECUTE FUNCTION fn_islem_logla();
```

**Önemli ayrıntılar:**
- **Tek fonksiyon, iki tablo:** `TG_TABLE_NAME` trigger'ın hangi tabloda çalıştığını verir, bu yüzden aynı fonksiyon iki tabloya da bağlanabildi.
- **`TG_OP`:** Hangi işlemin yapıldığını (INSERT, UPDATE, DELETE) söyler. Eklemede eski veri, silmede yeni veri yoktur; o alanlar `NULL` kalır.
- **Bütün satır saklanır:** `row_to_json` satırın tüm sütunlarını JSON'a çevirir. Böylece tabloya sütun eklense bile trigger değiştirilmeden çalışır.

**Örnek** (18 Aralık 2026, deneme veritabanı). İki rezervasyon eklendi, sonra 202 numaralı konaklamanın check-out'u yapılıp ödeme alındı:
```
SELECT id, tablo_adi, islem_turu, eski_veri->>'durum' AS eski_durum,
       yeni_veri->>'durum' AS yeni_durum, yeni_veri->>'tutar' AS tutar
FROM islem_log ORDER BY id DESC LIMIT 4;

 id  |  tablo_adi  | islem_turu | eski_durum | yeni_durum |  tutar
-----+-------------+------------+------------+------------+---------
 254 | rezervasyon | UPDATE     | onayli     | tamamlandi |
 253 | odeme       | INSERT     |            |            | 2700.00
 252 | rezervasyon | INSERT     |            | onayli     |
 251 | rezervasyon | INSERT     |            | onayli     |
```

## 6. Prosedürler

PostgreSQL'de `CREATE PROCEDURE` ile yazılan bir prosedür `SELECT` içinde çağrılamaz ve geriye satır listesi döndüremez. Boş odalar ve aylık rapor tablo gibi sonuç, toplam tutar da tek bir değer döndürmesi gerektiği için üç prosedür de `CREATE FUNCTION` ile yazıldı. Böylece `SELECT * FROM bos_odalar(...)` ya da `SELECT fn_konaklama_toplam_tutar(5)` şeklinde çağrılabiliyorlar.

| Prosedür | Adı | Döndürdüğü |
|---|---|---|
| Prosedür 1 | `bos_odalar(giris, cikis, oda_tipi_id)` | Boş odaların listesi (tablo) |
| Prosedür 2 | `fn_konaklama_toplam_tutar(konaklama_id)` | Konaklamanın toplam tutarı (tek sayı) |
| Prosedür 3 | `aylik_rapor(yil, ay)` | Doluluk oranı ve gelir (tek satır) |

### 6.1 Prosedür 1: boş odaları bulma

*Hazırlayan: Yasin Uzun*

**Dosya:** `sql/prosedur_bos_oda.sql`

**Ne işe yarar?** Giriş ve çıkış tarihi verilince o tarihlerde boş olan odaları listeler. Oda tipi de verilirse sadece o tipteki odaları getirir. Misafirin "Boş oda ara" sayfası bu fonksiyonu kullanır.

```sql
CREATE FUNCTION bos_odalar(p_giris DATE, p_cikis DATE, p_oda_tipi_id INT DEFAULT NULL)
RETURNS TABLE (oda_id INT, oda_numarasi VARCHAR, kat INT, oda_tipi VARCHAR, kapasite INT, temel_fiyat NUMERIC)
AS $$
    SELECT o.id, o.oda_numarasi, o.kat, t.ad, t.kapasite, t.temel_fiyat
    FROM oda o
    JOIN oda_tipi t ON t.id = o.oda_tipi_id
    WHERE (p_oda_tipi_id IS NULL OR o.oda_tipi_id = p_oda_tipi_id)
    AND o.durum IS DISTINCT FROM 'bakimda'
    AND NOT EXISTS (
        SELECT 1 FROM rezervasyon r
        WHERE r.oda_id = o.id
        AND r.durum <> 'iptal'
        AND p_giris < r.cikis_tarihi
        AND p_cikis > r.giris_tarihi
    )
    ORDER BY o.oda_numarasi;
$$ LANGUAGE sql;
```

**Önemli ayrıntılar:**
- **Trigger 1 ile aynı mantık:** `NOT EXISTS` içindeki çakışma koşulu Trigger 1'deki koşulun aynısıdır. Bu yüzden listede çıkan bir oda için rezervasyon yapılırsa trigger onu reddetmez.
- **Oda tipi isteğe bağlı:** `p_oda_tipi_id` varsayılan olarak `NULL`'dır. `NULL` gelirse `p_oda_tipi_id IS NULL` doğru olur ve tip filtresi uygulanmaz.
- **Bakımdaki odalar çıkmaz.** Odanın bugünkü "dolu" veya "temizlikte" durumuna ise bakılmaz, çünkü arama ileri bir tarih için yapılır. Bugün dolu olan oda haftaya boş olabilir; bunu rezervasyon tarihleri belirler.
- **Backend'de kullanımı:** `GET /api/oda/bos?giris=...&cikis=...&odaTipiId=...` ucu, `src/utils/sqlCagir.ts` içindeki `fonksiyonCagir` yardımcısıyla bu fonksiyonu çağırır.

**Örnek:** `SELECT * FROM bos_odalar('2026-12-08', '2026-12-10');`

20 odadan 17'si listelendi. 104, 201 ve 502 numaralı odalarda bu tarihlerle çakışan rezervasyon olduğu için listede yok.
```
 oda_id | oda_numarasi | kat |   oda_tipi   | kapasite | temel_fiyat
--------+--------------+-----+--------------+----------+-------------
      1 | 101          |   1 | Tek Kişilik  |        1 |     1500.00
      2 | 102          |   1 | Çift Kişilik |        2 |     2200.00
      3 | 103          |   1 | Aile         |        4 |     3200.00
      6 | 202          |   2 | Çift Kişilik |        2 |     2200.00
    ...
     20 | 504          |   5 | Suit         |        2 |     5000.00
(17 satır)
```

Sadece Suit odalar: `SELECT * FROM bos_odalar('2026-12-08', '2026-12-10', 4);`
```
 oda_id | oda_numarasi | kat | oda_tipi | kapasite | temel_fiyat
--------+--------------+-----+----------+----------+-------------
      8 | 204          |   2 | Suit     |        2 |     5000.00
     12 | 304          |   3 | Suit     |        2 |     5000.00
     16 | 404          |   4 | Suit     |        2 |     5000.00
     20 | 504          |   5 | Suit     |        2 |     5000.00
(4 satır)
```

### 6.2 Prosedür 2: konaklama toplam tutarı

*Hazırlayan: Muhammet Eren Yılmaz*

**Dosya:** `sql/prosedur2_toplam_tutar.sql`

**Ne işe yarar?** Verilen konaklamanın giriş tarihinden çıkış tarihine kadar olan her geceyi `generate_series` ile tek tek üretir. Her gece için `sezon_fiyati` tablosundan o tarihin fiyatını arar; o tarih için sezon tanımlı değilse oda tipinin temel fiyatını kullanır. Ardından konaklamada alınan ek hizmetlerin tutarını (`fiyat × adet`) ekleyerek toplamı döndürür. Check-out işlemi ödeme tutarını bu fonksiyonla hesaplar.

```sql
CREATE OR REPLACE FUNCTION fn_konaklama_toplam_tutar(p_konaklama_id INT)
RETURNS DECIMAL AS $$
DECLARE
    v_oda_tutari DECIMAL(10,2) := 0;
    v_ek_hizmet_tutari DECIMAL(10,2) := 0;
    v_toplam DECIMAL(10,2) := 0;
BEGIN
    SELECT COALESCE(SUM(COALESCE(sf.gecelik_fiyat, ot.temel_fiyat)), 0)
    INTO v_oda_tutari
    FROM konaklama k
    JOIN rezervasyon r ON k.rezervasyon_id = r.id
    JOIN oda o ON r.oda_id = o.id
    JOIN oda_tipi ot ON o.oda_tipi_id = ot.id
    -- Aynı gün giriş-çıkış yapan misafir de en az 1 gece öder
    CROSS JOIN generate_series(
        k.gerceklesen_giris::DATE,
        GREATEST(COALESCE(k.gerceklesen_cikis::DATE, CURRENT_DATE), k.gerceklesen_giris::DATE + 1) - INTERVAL '1 day',
        '1 day'::interval
    ) AS stay_date
    LEFT JOIN sezon_fiyati sf ON sf.oda_tipi_id = o.oda_tipi_id
                              AND stay_date >= sf.baslangic_tarihi
                              AND stay_date <= sf.bitis_tarihi
    WHERE k.id = p_konaklama_id;

    SELECT COALESCE(SUM(kh.birim_fiyat * kh.adet), 0)
    INTO v_ek_hizmet_tutari
    FROM konaklama_hizmeti kh
    WHERE kh.konaklama_id = p_konaklama_id;

    v_toplam := v_oda_tutari + v_ek_hizmet_tutari;
    RETURN v_toplam;
END;
$$ LANGUAGE plpgsql;
```

**Önemli ayrıntılar:**
- **Gece gece hesap:** Bir konaklama iki sezonun sınırına denk gelirse her gece kendi sezonunun fiyatıyla hesaplanır.
- **Sezon yoksa temel fiyat:** `LEFT JOIN` sayesinde sezonu olmayan gece listeden düşmez; `COALESCE(sf.gecelik_fiyat, ot.temel_fiyat)` o gecenin fiyatı olarak oda tipinin temel fiyatını alır.
- **Henüz çıkış yapılmadıysa:** `gerceklesen_cikis` boşsa bugüne kadar olan geceler hesaplanır (`CURRENT_DATE`).
- **En az 1 gece (16 Aralık düzeltmesi):** İlk sürümde aynı gün giriş ve çıkış yapan bir misafir için gece listesi boş kalıyor, tutar 0 çıkıyordu. `GREATEST(..., giris + 1)` ile bitiş en az giriş gününün ertesi yapıldı; böylece en az 1 gece ücreti alınır.

**Örnek** (18 Aralık 2026, deneme veritabanı). 102 numaralı odada (Çift Kişilik) 17 Aralık'ta giriş, 18 Aralık'ta çıkış; Aralık için sezon fiyatı 2.200 ₺. Konaklamaya 2 adet kahvaltı (250 ₺) eklendi:
```
SELECT fn_konaklama_toplam_tutar(51) AS toplam_tutar;
 toplam_tutar
--------------
      2700.00          -- 1 gece × 2200 + 2 × 250
```

Aynı gün girip hemen çıkış hesaplanan konaklama (en az 1 gece kuralı):
```
SELECT fn_konaklama_toplam_tutar(52) AS toplam_tutar;
 toplam_tutar
--------------
      2200.00          -- ilk sürümde 0.00 çıkıyordu
```

![Prosedür 2 ekran görüntüsü](../ScreenShots/pcd2.png)

### 6.3 Prosedür 3: aylık doluluk ve gelir raporu

*Hazırlayan: Yasin Uzun*

**Dosya:** `sql/prosedur_aylik_rapor.sql`

**Ne işe yarar?** Yıl ve ay verilince o ay için toplam oda sayısını, aydaki gün sayısını, dolu geçen gece sayısını, doluluk oranını (%) ve geliri tek satır olarak döndürür. Yöneticinin "Aylık rapor" sayfası ve grafiği bu fonksiyonu kullanır.

```sql
CREATE FUNCTION aylik_rapor(p_yil INT, p_ay INT)
RETURNS TABLE (toplam_oda INT, gun_sayisi INT, dolu_gece INT, doluluk_orani NUMERIC, gelir NUMERIC)
AS $$
DECLARE
    v_ay_basi DATE := make_date(p_yil, p_ay, 1);
    v_ay_sonu DATE := (make_date(p_yil, p_ay, 1) + INTERVAL '1 month')::DATE;
    v_toplam_oda INT;
    v_gun_sayisi INT;
    v_dolu_gece INT;
    v_gelir NUMERIC;
BEGIN
    SELECT COUNT(*) INTO v_toplam_oda FROM oda;

    v_gun_sayisi := v_ay_sonu - v_ay_basi;

    -- Ay sınırını aşan rezervasyonların sadece bu aya düşen geceleri sayılır
    SELECT COALESCE(SUM(LEAST(r.cikis_tarihi, v_ay_sonu) - GREATEST(r.giris_tarihi, v_ay_basi)), 0)
    INTO v_dolu_gece
    FROM rezervasyon r
    WHERE r.durum <> 'iptal'
    AND r.giris_tarihi < v_ay_sonu
    AND r.cikis_tarihi > v_ay_basi;

    SELECT COALESCE(SUM(od.tutar), 0)
    INTO v_gelir
    FROM odeme od
    WHERE od.tarih >= v_ay_basi
    AND od.tarih < v_ay_sonu;

    RETURN QUERY SELECT
        v_toplam_oda,
        v_gun_sayisi,
        v_dolu_gece,
        ROUND(100.0 * v_dolu_gece / NULLIF(v_toplam_oda * v_gun_sayisi, 0), 2),
        v_gelir;
END;
$$ LANGUAGE plpgsql;
```

**Önemli ayrıntılar:**
- **Formül:** Doluluk oranı = dolu gece / (oda sayısı × aydaki gün sayısı) × 100. Örneğin 20 oda ve 30 günlük bir ayda en fazla 600 gece satılabilir.
- **Ay sınırı:** Ayın sonu, bir sonraki ayın 1'i olarak hesaplanır. Böylece Şubat'ın 28 veya 29 gün çekmesi, ayların 30 veya 31 gün olması kendiliğinden doğru çıkar.
- **Ayı aşan rezervasyonlar:** 28 Eylül – 3 Ekim arası bir rezervasyon için `LEAST` ve `GREATEST` tarihleri ayın içine kırpar. Bu kayıttan Eylül'e 3 gece, Ekim'e 2 gece yazılır; aynı gece iki kez sayılmaz.
- **Sıfıra bölme:** Hiç oda yoksa `NULLIF` paydayı `NULL` yapar ve fonksiyon hata vermek yerine boş oran döndürür. `COALESCE` de hiç kayıt olmayan ayda toplamların `NULL` yerine 0 çıkmasını sağlar.
- **Gelir:** Gelir, ödeme tablosundaki tutarların ödeme tarihine göre toplamıdır, yani o ay gerçekten tahsil edilen paradır.
- **Neden plpgsql?** Ara sonuçları (`v_dolu_gece`, `v_gelir`) değişkenlerde tutup son satırda birleştirmek için `LANGUAGE plpgsql` kullanıldı. Prosedür 1 tek bir sorgu olduğu için orada düz `LANGUAGE sql` yeterliydi.
- **Bilinen sınırlar:** Toplam oda sayısı bugünkü oda sayısıdır; geçmişte eklenen veya bakımda olan odalar ayrıca hesaba katılmaz. Doluluk, iptal edilmemiş rezervasyonlara göre hesaplanır, yani "satılan gece" sayısıdır.
- **Backend'de kullanımı:** `GET /api/rapor/aylik?yil=2026&ay=9` (sadece yönetici).

**Örnek:**
```
SELECT * FROM aylik_rapor(2026, 9);   -- Eylül 2026
 toplam_oda | gun_sayisi | dolu_gece | doluluk_orani |   gelir
------------+------------+-----------+---------------+-----------
         20 |         30 |       198 |         33.00 | 122732.00

SELECT * FROM aylik_rapor(2026, 10);  -- Ekim 2026
 toplam_oda | gun_sayisi | dolu_gece | doluluk_orani |  gelir
------------+------------+-----------+---------------+----------
         20 |         31 |       214 |         34.52 | 92601.00

SELECT * FROM aylik_rapor(2027, 1);   -- Hiç kaydı olmayan ay
 toplam_oda | gun_sayisi | dolu_gece | doluluk_orani | gelir
------------+------------+-----------+---------------+-------
         20 |         31 |         0 |          0.00 |     0
```

Kontrol: Eylül'de 20 × 30 = 600 gece satılabilir, 198 / 600 = %33,00. Ekim'de 20 × 31 = 620 gece, 214 / 620 = %34,52.

## 7. View'lar

View, kaydedilmiş bir `SELECT` sorgusudur. Veri kopyalanmaz; view her okunduğunda sorgu yeniden çalışır, bu yüzden sonuç her zaman günceldir.

### 7.1 View 1: bugünkü giriş ve çıkış hareketleri

*Hazırlayan: Muhammet Eren Yılmaz*

**Dosya:** `sql/view1_bugunku_hareketler.sql`

**Ne işe yarar?** Resepsiyon ekranı için bugün (`CURRENT_DATE`) yapılacak işleri listeler: check-in bekleyen gelişler ("Giriş Yapacak") ve check-out bekleyen ayrılışlar ("Çıkış Yapacak"). İşlemi yapılan satır listeden kendiliğinden düşer.

```sql
CREATE VIEW vw_bugunku_hareketler AS
SELECT
    r.id AS rezervasyon_id,
    k.id AS konaklama_id,
    m.ad || ' ' || m.soyad AS misafir_ad_soyad,
    o.oda_numarasi,
    r.giris_tarihi,
    r.cikis_tarihi,
    CASE
        WHEN k.id IS NULL THEN 'Giriş Yapacak'
        ELSE 'Çıkış Yapacak'
    END AS islem_turu
FROM rezervasyon r
JOIN misafir m ON r.misafir_id = m.id
JOIN oda o ON r.oda_id = o.id
LEFT JOIN konaklama k ON k.rezervasyon_id = r.id
WHERE r.durum = 'onayli'
  AND (
        (r.giris_tarihi <= CURRENT_DATE AND r.cikis_tarihi > CURRENT_DATE AND k.id IS NULL)
     OR (r.cikis_tarihi <= CURRENT_DATE AND k.id IS NOT NULL AND k.gerceklesen_cikis IS NULL)
  );
```

**Önemli ayrıntılar:**
- **LEFT JOIN konaklama:** Henüz check-in yapılmamış rezervasyonun konaklaması yoktur. Normal `JOIN` bu satırları düşürürdü; `LEFT JOIN` ile kalırlar ve `k.id` boş gelir.
- **Yapılmış işler görünmez (16 Aralık düzeltmesi):** İlk sürüm bugün giriş veya çıkış tarihi olan her rezervasyonu gösteriyordu; check-in'i yapılmış misafir de listede kalıyordu. Yeni sürümde giriş satırı sadece konaklama yoksa, çıkış satırı sadece konaklama var ve çıkış yapılmamışsa görünür. Check-out sonrası rezervasyon `tamamlandi` olduğu için `durum = 'onayli'` şartıyla da elenir.
- **Gecikenler (28 Aralık düzeltmesi):** Geç gelen misafir ve çıkış günü geçtiği hâlde odada kalan misafir de listede kalır.
- **konaklama_id:** Resepsiyon ekranı check-out formunu bu alanla doldurur.

**Örnek** (18 Aralık 2026, deneme veritabanı). 202 numaralı rezervasyon dün check-in yaptı ve bugün çıkacak, 203 numaralı rezervasyon bugün gelecek:
```
SELECT * FROM vw_bugunku_hareketler;
 rezervasyon_id | konaklama_id | misafir_ad_soyad | oda_numarasi | giris_tarihi | cikis_tarihi |  islem_turu
----------------+--------------+------------------+--------------+--------------+--------------+---------------
            202 |           51 | Ece Kurt         | 102          | 2026-12-17   | 2026-12-18   | Çıkış Yapacak
            203 |              | Deniz Aslan      | 102          | 2026-12-18   | 2026-12-20   | Giriş Yapacak
```

202'nin check-out'u yapıldıktan sonra aynı sorgu:
```
 rezervasyon_id | konaklama_id | misafir_ad_soyad | oda_numarasi | giris_tarihi | cikis_tarihi |  islem_turu
----------------+--------------+------------------+--------------+--------------+--------------+---------------
            203 |              | Deniz Aslan      | 102          | 2026-12-18   | 2026-12-20   | Giriş Yapacak
```

![View 1 ekran görüntüsü (ilk sürüm)](../ScreenShots/vw1.png)

### 7.2 View 2: oda durumu ve son temizlik

*Hazırlayan: Yasin Uzun*

**Dosya:** `sql/view_oda_durumu.sql`

**Ne işe yarar?** Her odanın numarasını, katını, tipini, şu anki durumunu (boş, dolu, temizlikte, bakımda) ve en son ne zaman temizlendiğini tek listede gösterir. Resepsiyon ve yöneticinin "Oda durumu" sayfası bu view'ı okur.

```sql
CREATE VIEW vw_oda_durumu AS
SELECT
    o.id AS oda_id,
    o.oda_numarasi,
    o.kat,
    ot.ad AS oda_tipi,
    o.durum,
    t.son_temizlik
FROM oda o
JOIN oda_tipi ot ON o.oda_tipi_id = ot.id
LEFT JOIN (
    SELECT oda_id, MAX(temizlik_tarihi) AS son_temizlik
    FROM temizlik_kaydi
    GROUP BY oda_id
) t ON t.oda_id = o.id;
```

**Önemli ayrıntılar:**
- **View nedir?** Kaydedilmiş bir `SELECT` sorgusudur. Veri kopyalanmaz; view her okunduğunda sorgu yeniden çalışır, bu yüzden sonuç her zaman günceldir.
- **Son temizlik:** Alt sorgu, temizlik kayıtlarını odaya göre gruplayıp her odanın en büyük (en yeni) temizlik tarihini alır. Böylece her oda listede bir kez görünür.
- **LEFT JOIN:** Hiç temizlenmemiş odalar da listede kalsın diye kullanıldı. Bu odalarda `son_temizlik` boş (`NULL`) görünür. Normal `JOIN` kullanılsaydı bu odalar listeden düşerdi.
- **Durum bilgisi nereden gelir?** `oda.durum` sütununu arkadaşın yazdığı Trigger 2 günceller: check-in'de "dolu", check-out'ta "temizlikte". View bu güncel değeri gösterir.
- **Backend'de kullanımı:** `GET /api/rapor/oda-durumu` ucu, `src/utils/sqlCagir.ts` içindeki `viewOku` yardımcısıyla view'ı okur.

**Örnek:** `SELECT * FROM vw_oda_durumu ORDER BY oda_numarasi LIMIT 8;`
```
 oda_id | oda_numarasi | kat |   oda_tipi   | durum |    son_temizlik
--------+--------------+-----+--------------+-------+---------------------
      1 | 101          |   1 | Tek Kişilik  | dolu  | 2026-10-08 00:00:00
      2 | 102          |   1 | Çift Kişilik | dolu  | 2026-10-19 00:00:00
      3 | 103          |   1 | Aile         | dolu  | 2026-11-14 00:00:00
      4 | 104          |   1 | Suit         | dolu  | 2026-11-21 00:00:00
      5 | 201          |   2 | Tek Kişilik  | dolu  | 2026-11-27 00:00:00
      6 | 202          |   2 | Çift Kişilik | dolu  | 2026-10-11 00:00:00
      7 | 203          |   2 | Aile         | bos   |
      8 | 204          |   2 | Suit         | bos   |
```

203 ve 204 numaralı odaların hiç temizlik kaydı yok. LEFT JOIN sayesinde listede kaldılar, son temizlik alanları boş.

## 8. Transaction ve ROLLBACK

*Hazırlayan: Muhammet Eren Yılmaz*

Birden fazla adımdan oluşan işlemlerde bir adım hata verirse önceki adımların kaydedilmiş kalması veriyi bozar. Örneğin check-out'ta çıkış zamanı yazılıp ödeme kaydedilemezse, oda boşalmış ama para alınmamış görünür. Transaction bu adımları tek bir bütün yapar: `BEGIN` ile başlar, hepsi başarılı olursa `COMMIT` ile kaydedilir, biri bile hata verirse `ROLLBACK` ile hepsi geri alınır.

### 8.1 Check-out transaction'ı

**Dosya:** `src/services/resepsiyon.service.ts` (`checkOutService`), sorgular `src/repositories/` içinde

Check-out şu adımları tek transaction içinde yapar:

1. Konaklama satırı `FOR UPDATE` ile kilitlenir (çift ödeme olmasın diye); konaklama var mı, daha önce çıkış yapılmış mı kontrol edilir.
2. Toplam tutar Prosedür 2 ile hesaplanır.
3. Konaklamanın `gerceklesen_cikis` alanı doldurulur (Trigger 2 odayı "temizlikte" yapar).
4. Ödeme kaydı eklenir (Trigger 3 log'a yazar).
5. Rezervasyonun durumu `tamamlandi` yapılır; erken çıkışta çıkış tarihi öne alınır ve kalan geceler boşalır.
6. Odanın durumu `temizlikte` yapılır.

```ts
return await transactionIcinde(async (tx) => {
    await konaklamaRepository.kilitle(konaklamaId, tx);
    const accomodation = await konaklamaRepository.rezervasyonuylaBul(konaklamaId, tx);
    if (!accomodation) throw new Error('Konaklama kaydı bulunamadı.');
    if (accomodation.gerceklesen_cikis !== null) throw new Error('Bu konaklama için zaten check-out yapılmış.');

    const totalAmount = await konaklamaRepository.toplamTutar(konaklamaId, tx);   // Prosedür 2

    await konaklamaRepository.cikisYap(konaklamaId, tx);
    await odemeRepository.ekle({ konaklama_id: konaklamaId, tutar: totalAmount, odeme_turu: odemeTuru }, tx);
    await rezervasyonRepository.tamamla(accomodation.rezervasyon_id, gercekCikis, tx);
    await odaRepository.durumGuncelle(accomodation.rezervasyon.oda_id, 'temizlikte', tx);
});
```

`transactionIcinde`, `prisma.$transaction`'ı çağırır. Her adıma aynı `tx` verildiği için hepsi tek transaction'dadır. İçindeki fonksiyon hata fırlatırsa Prisma veritabanına `ROLLBACK` gönderir; hata yoksa sonunda `COMMIT` yapar. (Kod okunabilirlik için kısaltıldı.)

### 8.2 ROLLBACK testi 1: SQL ile

Önce transaction'ın davranışı doğrudan SQL ile gösterildi:

1. `konaklama` tablosunda `id = 1` olan kaydın `gerceklesen_cikis` değeri sorgulanır (ekran görüntüsü 1).
2. `BEGIN;` ile transaction açılır ve `UPDATE` ile `gerceklesen_cikis` alanı `NOW()` yapılır.
3. Ödeme sırasında hata çıktığı varsayılarak `ROLLBACK;` çalıştırılır.
4. Aynı sorgu tekrar çalıştırılır; alanın işlem öncesiyle birebir aynı kaldığı görülür (ekran görüntüsü 2).

```sql
SELECT id, gerceklesen_cikis FROM konaklama WHERE id = 1;   -- işlem öncesi
BEGIN;
UPDATE konaklama SET gerceklesen_cikis = NOW() WHERE id = 1;
ROLLBACK;                                                   -- hata: geri al
SELECT id, gerceklesen_cikis FROM konaklama WHERE id = 1;   -- değişmemiş
```

**İlk durum**

![ROLLBACK öncesi](../ScreenShots/RB1.png)

**ROLLBACK sonrası**

![ROLLBACK sonrası](../ScreenShots/RB2.png)

### 8.3 ROLLBACK testi 2: gerçek check-out adımlarıyla

**Dosya:** `src/scripts/testRollback.ts` (çalıştırma: `npx ts-node src/scripts/testRollback.ts`)

Bu betik check-out'un adımlarını aynı `prisma.$transaction` yapısıyla çalıştırır, ama ödeme adımında bilerek hata fırlatır ("POS yanıt vermedi"). Sonra veritabanını tekrar okuyup hiçbir yarım kayıt kalmadığını kontrol eder. 18 Aralık 2026'da deneme veritabanında alınan çıktı:

```
--- [1] İŞLEM ÖNCESİ DURUM ---
Konaklama ID        : 52
gerceklesen_cikis   : null
Ödeme Kaydı Sayısı  : 0
Rezervasyon Durumu  : onayli
Oda Durumu          : dolu

--- [2] TRANSACTION BAŞLATILIYOR ---
-> Adım 1 (Prosedür 2) başarılı. Hesaplanan tutar: 2200 TL
-> Adım 2 (gerceklesen_cikis güncelleme) transaction içinde yapıldı.
-> Adım 3 (Ödeme kaydı) sırasında BİLEREK HATA çıkarılıyor...

[YAKALANAN HATA]: SİMÜLASYON HATASI: Ödeme sağlayıcısı (POS) yanıt vermedi!
[POSTGRESQL]: Transaction iptal edildi, ROLLBACK uygulandı.

--- [3] ROLLBACK SONRASI DURUM ---
gerceklesen_cikis   : null
Ödeme Kaydı Sayısı  : 0
Rezervasyon Durumu  : onayli
Oda Durumu          : dolu

✅ SONUÇ: ROLLBACK BAŞARILI! Adım 2 yapılmış olmasına rağmen veritabanında hiçbir yarım kayıt kalmadı.
```

Adım 2'de çıkış zamanı yazılmış ve Trigger 2 odayı "temizlikte" yapmıştı. Hata sonrası ROLLBACK, hem bu güncellemeyi hem de trigger'ın yaptığı değişikliği geri aldı: çıkış alanı yine boş, oda yine "dolu", ödeme tablosunda yeni kayıt yok. Trigger'ların yaptığı işler de aynı transaction'ın parçasıdır.

## 9. İndeks karşılaştırması

*Hazırlayan: Yasin Uzun*

### İndeks nedir, neden eklendi?

İndeks, kitabın sonundaki dizin gibidir. Dizin yoksa bir kelimeyi bulmak için kitabın her sayfasına bakmak gerekir (PostgreSQL'de buna **Seq Scan**, yani tam tarama denir). Dizin varsa doğrudan ilgili sayfaya gidilir (**Index Scan** veya **Bitmap Index Scan**).

Projede sık aranan sütunlara 7 indeks eklendi (`sql/indeksler.sql`):

| İndeks | Sütunlar | Kullanan sorgu |
|---|---|---|
| `idx_rezervasyon_oda_tarih` | rezervasyon (oda_id, giris_tarihi, cikis_tarihi) | Trigger 1 çakışma kontrolü, Prosedür 1 boş oda arama |
| `idx_rezervasyon_giris` | rezervasyon (giris_tarihi) | View 1 bugün giriş yapacaklar, tarih aralığı aramaları |
| `idx_rezervasyon_cikis` | rezervasyon (cikis_tarihi) | View 1 bugün çıkış yapacaklar |
| `idx_rezervasyon_misafir` | rezervasyon (misafir_id) | Misafirin "Rezervasyonlarım" sayfası |
| `idx_temizlik_oda_tarih` | temizlik_kaydi (oda_id, temizlik_tarihi) | View 2 her odanın son temizliği |
| `idx_odeme_tarih` | odeme (tarih) | Prosedür 3 aylık gelir |
| `idx_misafir_e_posta` | misafir (e_posta) | Misafiri e-postasıyla bulma |

Oda numarası (`oda.oda_numarasi`) ve giriş e-postası (`kullanici.kullanici_adi`) için ayrıca indeks yazılmadı, çünkü bu sütunlar `UNIQUE` ve PostgreSQL `UNIQUE` sütunlara kendiliğinden indeks oluşturur.

Ölçümler en çok büyüyen ve en sık aranan tablo olan `rezervasyon` üzerinde yapıldı. Temizlik ve ödeme tabloları örnek veride 50 satır civarında olduğu için ölçülmedi; bu büyüklükte PostgreSQL zaten tam taramayı seçer.

### Nasıl ölçüldü?

- **Araç:** `EXPLAIN ANALYZE`. Sorguyu gerçekten çalıştırır; PostgreSQL'in hangi yolu seçtiğini (plan) ve sorgunun kaç milisaniye sürdüğünü gösterir.
- **Ölçülen üç sorgu** (`sql/test_indeks_olcum.sql`):
  1. **Çakışma kontrolü:** Trigger 1 ve Prosedür 1'deki sorgu. 5 numaralı oda belirli tarihlerde dolu mu?
  2. **Bugün giriş/çıkış:** View 1'deki sorgu. Belirli bir günde giren veya çıkan rezervasyonlar.
  3. **Misafirin rezervasyonları:** 10 numaralı misafirin tüm rezervasyonları.
- **İndeksli ve indekssiz karşılaştırma:** Betik sorguları önce indekslerle çalıştırır. Sonra bir transaction içinde dört rezervasyon indeksini siler, aynı sorguları tekrar çalıştırır ve `ROLLBACK` yapar. PostgreSQL'de `DROP INDEX` de geri alınabildiği için indeksler ölçümden sonra kendiliğinden geri gelir.
- **Tekrar:** Her ölçüm 5 kez yapıldı. Tablolarda 5 ölçümün ortanca değeri var.
- **Veri miktarı:** Ölçümler üç farklı veri miktarında yapıldı: 200, 10.200 ve 100.200 rezervasyon. Ek veri `sql/test_buyuk_veri.sql` (10.000 satır) ve `sql/test_buyuk_veri_100k.sql` (90.000 satır daha) ile üretildi. Bu kayıtlar her odaya 2028'den başlayarak arka arkaya 3 gecelik, çakışmayan rezervasyonlardır; %10'u iptal durumundadır.

### 1. Ölçüm: 200 rezervasyon (örnek veri)

Tarih: 23 Kasım 2026. Veri: 200 rezervasyon, 50 misafir, 20 oda.
O gün indeksler silinmeden, `SET enable_seqscan = off` ile tam tarama kapatılarak denendi.

| Sorgu | Normal plan | Süre | Tam tarama kapalı | Süre |
|---|---|---|---|---|
| Çakışma kontrolü | Seq Scan | 0.040 ms | Bitmap Index Scan (idx_rezervasyon_cikis) | 0.033 ms |
| Bugün giriş/çıkış | Seq Scan | 0.019 ms | Bitmap Index Scan (idx_rezervasyon_giris + idx_rezervasyon_cikis) | 0.020 ms |
| Misafirin rezervasyonları | Seq Scan | 0.017 ms | Bitmap Index Scan (idx_rezervasyon_misafir) | 0.015 ms |

- 200 satırlık tablo diskte sadece 2 sayfa tutuyor. PostgreSQL tabloyu baştan sona okumayı indeksten daha ucuz buldu ve indeksi kendiliğinden kullanmadı.
- Tam tarama kapatılınca üç sorgu da indeks kullandı, yani indeksler doğru kurulmuş.
- Süreler çok küçük olduğu için fark anlamlı değil.

### 2. Ölçüm: 10.200 rezervasyon

Tarih: 27 Kasım 2026, 7 Aralık 2026'da tekrarlandı (sonuçlar aynı çıktı). Tablo diskte 86 sayfa.

| Sorgu | Dönen satır | İndeksli plan | İndeksli süre | İndekssiz plan | İndekssiz süre | Hızlanma |
|---|---|---|---|---|---|---|
| Çakışma kontrolü | 2 | Bitmap Index Scan (idx_rezervasyon_oda_tarih) | 0.091 ms | Seq Scan | 0.373 ms | ~4 kat |
| Bugün giriş/çıkış | 20 | Bitmap Index Scan (idx_rezervasyon_giris + idx_rezervasyon_cikis) | 0.028 ms | Seq Scan | 0.341 ms | ~12 kat |
| Misafirin rezervasyonları | 204 | Bitmap Index Scan (idx_rezervasyon_misafir) | 0.165 ms | Seq Scan | 0.253 ms | ~1.5 kat |

### 3. Ölçüm: 100.200 rezervasyon

Tarih: 7 Aralık 2026. Tablo diskte 835 sayfa (6.7 MB).

| Sorgu | Dönen satır | İndeksli plan | İndeksli süre | İndekssiz plan | İndekssiz süre | Hızlanma |
|---|---|---|---|---|---|---|
| Çakışma kontrolü (2030 tarihi) | 2 | Index Scan (idx_rezervasyon_giris) | 0.391 ms | Seq Scan | 4.210 ms | ~11 kat |
| Çakışma kontrolü (2060 tarihi) | 1 | Bitmap Index Scan (idx_rezervasyon_oda_tarih) | 0.189 ms | Seq Scan | 4.938 ms | ~26 kat |
| Bugün giriş/çıkış | 20 | Bitmap Index Scan (idx_rezervasyon_giris + idx_rezervasyon_cikis) | 0.020 ms | Seq Scan | 3.904 ms | ~195 kat |
| Misafirin rezervasyonları | 2.004 | Bitmap Index Scan (idx_rezervasyon_misafir) | 1.504 ms | Seq Scan | 3.179 ms | ~2 kat |

Örnek plan (bugün giriş/çıkış sorgusu, indeksli):
```
Bitmap Heap Scan on rezervasyon
  ->  BitmapOr
        ->  Bitmap Index Scan on idx_rezervasyon_giris   (rows=20)
        ->  Bitmap Index Scan on idx_rezervasyon_cikis   (rows=0)
Execution Time: 0.020 ms
```

### 4. Ölçüm: Trigger 1 ile rezervasyon ekleme

Tarih: 7 Aralık 2026. 100.200 satırlık tabloya 2.000 yeni rezervasyon tek komutla eklendi (`sql/test_indeks_ekleme.sql`). Trigger 1 her kayıt için çakışma sorgusunu çalıştırır. Ölçüm 3 kez yapıldı, iki ekleme de `ROLLBACK` ile geri alındı.

| Durum | Süre (3 ölçümün ortancası) |
|---|---|
| İndeksli | 63 ms |
| İndekssiz | 8.664 ms (yaklaşık 8.7 saniye) |

İndeks olmadan ekleme yaklaşık **137 kat** yavaşladı. İndekssiz durumda trigger her kayıt için 100.000 satırın hepsini okuyor, yani 2.000 kayıt için 200 milyon satır okunuyor. İndeksle her kontrol sadece o odanın ilgili tarihlerine bakıyor.

### 5. Ölçüm: misafiri e-postasıyla bulma

Tarih: 23 Aralık 2026. `misafir` tablosuna 100.000 geçici kayıt eklendi ve tek bir e-posta arandı (`sql/test_indeks_eposta.sql`). Ölçüm 5 kez yapıldı, her seferinde kayıtlar `ROLLBACK` ile geri alındı ve tablo `VACUUM FULL` ile temizlendi.

| Durum | Plan | Süre (5 ölçümün ortancası) |
|---|---|---|
| İndeksli | Index Scan (idx_misafir_e_posta) | 0.030 ms |
| İndekssiz | Seq Scan | 5.809 ms |

İndeks bu aramayı yaklaşık **190 kat** hızlandırdı. Aranan e-posta tek bir satırda olduğu için indeks doğrudan o satıra gidiyor, indekssiz durumda ise 100.000 satırın hepsi okunuyor.

### 6. İndekslerin maliyeti

İndeks bedava değildir: diskte yer kaplar ve her ekleme veya güncellemede indeksin de güncellenmesi gerekir. 100.200 satırda rezervasyon indekslerinin boyutları:

| İndeks | Boyut |
|---|---|
| `idx_rezervasyon_oda_tarih` | 3.2 MB |
| `idx_rezervasyon_giris` | 792 kB |
| `idx_rezervasyon_cikis` | 792 kB |
| `idx_rezervasyon_misafir` | 816 kB |
| Toplam | ~5.5 MB (tablonun kendisi 6.7 MB) |

Otel sisteminde rezervasyonlar eklendiğinden çok daha sık okunur (arama, listeleme, rapor) ve her eklemede zaten bir çakışma sorgusu çalışır. Bu yüzden ek disk alanı ödenmeye değer bir maliyettir. Bölüm 4'te görüldüğü gibi, indeksler eklemeyi yavaşlatmak bir yana Trigger 1 sayesinde hızlandırıyor.

### Yorum

- **Az veride indeks kullanılmıyor.** 200 satırda PostgreSQL tam taramayı seçti, çünkü 2 sayfalık bir tabloyu baştan sona okumak indekse bakmaktan ucuz. Bu bir hata değil, PostgreSQL'in maliyet hesabıdır.
- **Veri büyüdükçe fark büyüyor.** İndekssiz süreler satır sayısıyla birlikte arttı: 10.200 satırda yaklaşık 0.35 ms, 100.200 satırda yaklaşık 4 ms, yani 10 kat veri yaklaşık 10 kat süre. İndeksli süreler ise neredeyse aynı kaldı. Bugün giriş/çıkış sorgusu 10.200 satırda ~12 kat, 100.200 satırda ~195 kat hızlandı.
- **PostgreSQL en ucuz indeksi kendisi seçiyor.** Çakışma sorgusu 2030 tarihi için `idx_rezervasyon_giris` indeksini seçti, çünkü o tarihten önce başlayan az sayıda kayıt vardı. 2060 tarihi için ise oda ve tarihleri birlikte tutan `idx_rezervasyon_oda_tarih` indeksini seçti. İki durumda da tam taramadan 11–26 kat hızlı.
- **Çok satır dönen sorguda fark az.** Misafir sorgusu tablonun yaklaşık %2'sini döndürüyor ve bu satırlar tabloda dağınık duruyor. Dönen satır sayısı arttıkça indeksin faydası azalıyor (~1.5–2 kat).
- **En büyük kazanç eklemede.** Trigger 1 her eklemede çalıştığı için çakışma indeksi olmadan 2.000 rezervasyon eklemek 63 ms yerine 8.7 saniye sürdü. Gerçek bir otelde her rezervasyon bu kontrolden geçtiği için bu indeks sistemin en önemli indeksidir.

## 10. Test senaryoları

Her senaryo "şunu yap, şu sonucu bekle" biçimindedir.

### 10.1 Oda ve rezervasyon

*Hazırlayan: Yasin Uzun*

Tarih: 7 Aralık 2026.
Her senaryo "şunu yap, şu sonucu bekle" biçimindedir. Senaryolar API üzerinden, `testler/oda_rezervasyon.test.ts` betiğiyle tek tek denendi.

#### Nasıl çalıştırılır

1. Backend'i başlat: `npm run dev`
2. Başka bir terminalde: `npx ts-node testler/oda_rezervasyon.test.ts`

Betik her çalıştırmada yeni test kayıtları (oda tipi, oda, misafir, rezervasyon) eklediği için asıl veritabanı yerine bir deneme veritabanında çalıştırılması önerilir. Bu sonuçlar için boş bir `otel_test` veritabanı kuruldu (migration + `npm run db:sql` + `npm run db:seed`) ve backend bu veritabanına bağlandı.

Testte kullanılan hesaplar: yönetici `admin1@otel.com`, resepsiyon `personel1@otel.com` (şifre `personel123`). İki misafir hesabı (A ve B) betik tarafından kayıt sayfasıyla oluşturuldu. Tarihler geçmişte kalmasın diye 2030 yılı seçildi.

#### 1. Oda tipi

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| OT1 | Giriş yapmadan oda tipleri listelenir | `GET /api/oda-tipi` (token yok) | 200, liste döner | Geçti |
| OT2 | Yönetici oda tipi ekler | `POST /api/oda-tipi` kapasite 2, fiyat 1500 | 201 | Geçti |
| OT3 | Temel fiyatı 0 olan oda tipi reddedilir | `POST /api/oda-tipi` fiyat 0 | 400, "Temel fiyat 0'dan büyük olmalı" | Geçti |
| OT4 | Misafir oda tipi ekleyemez | `POST /api/oda-tipi` misafir token'ıyla | 403 | Geçti |
| OT5 | Giriş yapmadan oda tipi eklenemez | `POST /api/oda-tipi` token yok | 401 | Geçti |

#### 2. Oda

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| O1 | Yönetici oda ekler | `POST /api/oda` | 201, durumu "bos" | Geçti |
| O2 | Aynı oda numarası ikinci kez eklenemez | Aynı numarayla tekrar `POST /api/oda` | 409, "Bu oda numarası zaten kullanılıyor" | Geçti |
| O3 | Olmayan oda tipine oda eklenemez | `oda_tipi_id: 999999` | 400, "Seçilen oda tipi bulunamadı" | Geçti |
| O4 | Resepsiyon odaları listeler | `GET /api/oda` resepsiyon token'ıyla | 200 | Geçti |
| O5 | Misafir oda listesini göremez | `GET /api/oda` misafir token'ıyla | 403 | Geçti |
| O6 | Yönetici odanın katını günceller | `PUT /api/oda/:id` `{ kat: 10 }` | 200, kat 10 olur | Geçti |
| O7 | Rezervasyonu olmayan oda silinir | Yeni oda ekle, `DELETE /api/oda/:id` | 200 | Geçti |

#### 3. Sezon fiyatı

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| S1 | Yönetici yaz sezonu fiyatı ekler | 01.07.2030 – 31.08.2030, 2500 ₺ | 201 | Geçti |
| S2 | Tarihleri çakışan ikinci sezon reddedilir | 15.08.2030 – 15.09.2030 | 409, "Bu tarihler başka bir sezonla çakışıyor" | Geçti |
| S3 | Bitişi başlangıçtan önce olan sezon reddedilir | Başlangıç 10.10.2030, bitiş 01.10.2030 | 400 | Geçti |

#### 4. Boş oda arama (Prosedür 1)

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| B1 | Yeni oda boş oda aramasında çıkar | `GET /api/oda/bos?giris=2030-07-10&cikis=2030-07-13&odaTipiId=..` | 200, yeni oda listede | Geçti |
| B2 | Çıkışı girişten önce olan arama reddedilir | `giris=2030-07-13&cikis=2030-07-10` | 400 | Geçti |

#### 5. Rezervasyon (Trigger 1)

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

#### 6. İptal (Trigger 3)

| No | Senaryo | İstek | Beklenen | Sonuç |
|---|---|---|---|---|
| I1 | Misafir başkasının rezervasyonunu iptal edemez | Misafir B, R1'deki kaydı iptal | 403, "Bu rezervasyon size ait değil" | Geçti |
| I2 | Misafir kendi rezervasyonunu iptal eder | Misafir A, `PATCH /api/rezervasyon/:id/iptal` | 200, durumu "iptal" | Geçti |
| I3 | İptal edilmiş rezervasyon tekrar iptal edilemez | Aynı isteği tekrarla | 409, "Rezervasyon zaten iptal edilmiş" | Geçti |
| I4 | İptal edilen tarihlere yeniden rezervasyon yapılabilir | Misafir B, 10–13 Temmuz | 201 (Trigger 1 iptalleri saymaz) | Geçti |
| I5 | Rezervasyonu olan oda silinemez | `DELETE /api/oda/:id` | 409 | Geçti |
| I6 | İptal işlemi işlem geçmişine yazılır | `GET /api/rapor/islem-gecmisi?tablo=rezervasyon&islem=UPDATE` | 200, kayıtta yeni durum "iptal" | Geçti |

#### Sonuç

34 senaryonun 34'ü geçti. Çakışan rezervasyon hem trigger seviyesinde (R3) reddedildi hem de bitişik tarihler (R4) ve iptal edilen tarihler (I4) doğru şekilde kabul edildi. Veritabanı seviyesindeki ayrıntılı trigger testi için ayrıca `sql/test_cakisma.sql` dosyası vardır.

### 10.2 Giriş, konaklama, ödeme ve temizlik

*Hazırlayan: Muhammet Eren Yılmaz*

Senaryolar Postman ile API üzerinden denendi (`PostmanAPI_JSONs/` klasörü). `[x]` işareti senaryonun geçtiğini gösterir.

#### Giriş ve yetki (auth)
- **G-01 Yeni misafir kaydı** `POST /api/auth/register` (veya `POST /api/auth/kayit`) ucuna geçerli `ad`, `soyad`, `kimlik_no`, `dogum_tarihi`, `e_posta`, `telefon` ve `sifre` (opsiyonel `kullanici_adi`) bilgileri gönderilir. `201 Created` (`ApiResponse`) döner, şifre veritabanına bcrypt ile hashli kaydedilir ve `misafir` + `kullanici` kaydı oluşur. `[x]`
- **G-02 Aynı e-posta ile tekrar kayıt** `POST /api/auth/register` (veya `POST /api/auth/kayit`) ucuna sistemde kayıtlı bir `e_posta` adresiyle tekrar istek atılır. `400` veya `409` hatası (`{ success: false, message: ... }`) ve anlaşılır uyarı mesajı döner, ikinci kayıt oluşmaz. `[x]`
- **G-03 Başarılı giriş** `POST /api/auth/login` (veya `POST /api/auth/giris`) ucuna kayıtlı `email` (veya `kullanici_adi`) ve doğru `sifre` gönderilir. `200 OK` ile JWT token ve kullanıcı bilgisi döner; kullanıcı rolüne (`misafir`, `resepsiyon`, `yonetici`) göre ilgili panele yönlendirilir. `[x]`
- **G-04 Hatalı şifre ile giriş** `POST /api/auth/login` (veya `POST /api/auth/giris`) ucuna kayıtlı `email` / `kullanici_adi` ve yanlış `sifre` ile istek atılır. `401 Unauthorized` ve anlaşılır hata mesajı (`"E-posta veya şifre hatalı"`) döner. `[x]`
- **G-05 Yetkisiz erişim (Rol kontrolü)** `misafir` rolündeki JWT token ile yalnızca `yonetici` yetkisi gerektiren `GET /api/resepsiyon/islem-gecmisi`, `GET /api/rapor/islem-gecmisi`, `GET /api/personel` veya `POST /api/oda` uçlarına istek atılır. `roleControl` middleware'i `403 Forbidden` (`Forbidden Transaction!`) döner, veriye erişilemez. `[x]`
- **G-06 Token olmadan erişim** `Authorization: Bearer <token>` başlığı olmadan korumalı bir uca (ör. `POST /api/rezervasyon` veya `GET /api/misafir/profil`) istek atılır. `tokenControl` middleware'i `401 Unauthorized` döner. `[x]`
- **G-07 Eksik veya geçersiz kayıt verisi (Zod doğrulaması)** `POST /api/auth/register` ucuna `kayitOlSchema` kurallarına uymayan (ör. 6 karakterden kısa `sifre` veya geçersiz `e_posta`) veri gönderilir. `validate` middleware'i `400 Bad Request` ve `Validation error` detaylarını döner, kayıt oluşmaz. `[x]`

#### Konaklama
- **K-01 Onaylı rezervasyona check-in** `resepsiyon` veya `yonetici` rolüyle `POST /api/resepsiyon/check-in` ucuna `onayli` durumdaki bir `rezervasyon_id` (ve opsiyonel `personel_id`) gönderilir. `201 Created` döner, konaklama kaydı oluşur ve odanın durumu `dolu` olarak güncellenir. `[x]`
- **K-02 İptal edilmiş rezervasyona check-in** `PATCH /api/rezervasyon/:id/iptal` ile `iptal` durumuna alınmış bir `rezervasyon_id` için `POST /api/resepsiyon/check-in` isteği gönderilir. `400` veya `409` hatası döner, check-in engellenir. `[x]`
- **K-03 Aynı rezervasyona ikinci check-in** Zaten check-in yapılmış bir `rezervasyon_id` ile tekrar `POST /api/resepsiyon/check-in` isteği gönderilir. `409 Conflict` hatası döner, mükerrer konaklama kaydı oluşmaz. `[x]`
- **K-04 Konaklamaya ek hizmet ekleme** Aktif bir konaklama için `POST /api/resepsiyon/ek-hizmet` ucuna geçerli `konaklama_id`, `ek_hizmet_id` (`GET /api/ekhizmet` listesinden) ve `adet` (`>= 1`, ör. 2 adet kahvaltı) gönderilir. `201 Created` döner, `konaklama_hizmeti` tablosuna işlenir ve toplam tutara yansır. `[x]`
- **K-05 Başarılı check-out** Aktif konaklama için `POST /api/resepsiyon/check-out` ucuna `konaklama_id` ve geçerli `odeme_turu` (`"nakit"`, `"havale"` veya `"kredi_karti"`) gönderilir. Transaction tek seferde tamamlanır: `gerceklesen_cikis` dolar, `odeme` kaydı oluşur, rezervasyon `tamamlandi` olur ve oda durumu `temizlikte` / `bos` olarak güncellenir. `[x]`
- **K-06 Çıkışı yapılmış konaklamaya tekrar check-out** Daha önce check-out yapılmış `konaklama_id` ile tekrar `POST /api/resepsiyon/check-out` isteği gönderilir. `400` veya `409` hatası döner, ikinci ödeme kaydı oluşmaz. `[x]`
- **K-07 Bugünkü resepsiyon hareketlerini listeleme** `resepsiyon` veya `yonetici` rolüyle `GET /api/resepsiyon/bugunku-hareketler` ucuna istek atılır. `200 OK` döner; günün check-in ve check-out hareketleri doğru listelenir. `[x]`

#### Ödeme ve temizlik
- **Ö-01 Sezon fiyatı olan gecelerde tutar hesabı** `POST /api/sezon-fiyati` ile sezon fiyatı (`gecelik_fiyat`) tanımlanmış tarih aralığındaki bir konaklama için `POST /api/resepsiyon/check-out` isteği gönderilir. `fn_konaklama_toplam_tutar` fonksiyonu sezon fiyatlarını ve `POST /api/resepsiyon/ek-hizmet` ile eklenen hizmetleri doğru toplayıp `odeme.tutar` alanına yazar. `[x]`
- **Ö-02 Sezon fiyatı olmayan gecelerde temel fiyat** Sezon fiyatı tanımlı olmayan bir tarihteki konaklama için `POST /api/resepsiyon/check-out` ile tutar hesaplanır. `COALESCE(sf.gecelik_fiyat, ot.temel_fiyat)` devreye girer; gece `0 ₺` çıkmaz, `oda_tipi.temel_fiyat` değeri toplam tutara eklenir. `[x]`
- **Ö-03 Geçersiz ödeme türü** `POST /api/resepsiyon/check-out` isteğinde izin verilmeyen bir `odeme_turu` (izin verilenler: `"nakit"`, `"havale"`, `"kredi_karti"`; ör. `"kripto"`) gönderilir. `checkOutSchema` (Zod) doğrulaması `400 Bad Request` (`Validation error`) döner, ödeme kaydı oluşmaz. `[x]`
- **Ö-04 İşlem geçmişi (Trigger) kontrolü** Check-out ve ödeme sonrası `yonetici` rolüyle `GET /api/resepsiyon/islem-gecmisi` veya filtreli `GET /api/rapor/islem-gecmisi?tablo=odeme&islem=INSERT` ucuna istek atılır. `rezervasyon` ve `odeme` tablolarına ait `INSERT` / `UPDATE` logları doğru `islem_turu`, `kayıt_id` ve detaylarla listelenir. `[x]`
- **Ö-05 Oda temizlik kaydı ekleme** `resepsiyon` veya `yonetici` rolüyle `POST /api/resepsiyon/temizlik` ucuna geçerli `oda_id` (ve opsiyonel `personel_id`, `durum`) gönderilir. `temizlik_kaydi` tablosuna doğru `personel_id` ile kayıt eklenir; ardından `GET /api/oda` veya `GET /api/rapor/oda-durumu` üzerinden oda durumunun güncellendiği doğrulanır. `[x]`

## 11. Arayüz ekranları

*Hazırlayan: Yasin Uzun, Muhammet Eren Yılmaz*

Arayüz React ile yazıldı. Tasarımda kum ve krem renkleri, otel resepsiyonlarındaki anahtar panosunu andıran bir oda panosu ve kâğıt form görünümü kullanıldı.

| Ekran | Rol | Görüntü |
|---|---|---|
| Giriş | Herkes | ![Giriş](../ekran/01_giris.png) |
| Boş oda arama ve rezervasyon | Misafir | ![Oda arama](../ekran/02_oda_arama.png) |
| Rezervasyonlarım | Misafir | ![Rezervasyonlarım](../ekran/03_rezervasyonlarim.png) |
| Çakışan rezervasyon uyarısı | Misafir | ![Oda dolu uyarısı](../ekran/04_oda_dolu.png) |
| Resepsiyon: bugünkü hareketler, check-in / check-out | Resepsiyon | ![Resepsiyon](../ekran/05_resepsiyon.png) |
| Oda durumu (anahtar panosu, View 2) | Resepsiyon, yönetici | ![Oda durumu](../ekran/06_oda_durumu.png) |
| Oda ve oda tipi yönetimi | Yönetici | ![Oda yönetimi](../ekran/07_oda_yonetimi.png) |
| Sezon fiyatları | Yönetici | ![Sezon fiyatları](../ekran/08_sezon_fiyatlari.png) |
| Aylık rapor ve grafik (Prosedür 3) | Yönetici | ![Aylık rapor](../ekran/09_aylik_rapor.png) |
| İşlem geçmişi (Trigger 3) | Yönetici | ![İşlem geçmişi](../ekran/10_islem_gecmisi.png) |

## 12. Kurulum ve çalıştırma

*Hazırlayan: Muhammet Eren Yılmaz (README), Yasin Uzun*

Ayrıntılı adımlar `README.md` dosyasındadır. Kısaca:

```bash
npm install
cp .example.env .env           # DATABASE_URL ve JWT_SECRET düzenlenir
npx prisma generate
npx prisma db push
npm run db:sql                 # trigger, prosedür, view, CHECK ve indeksler
npm run db:seed                # örnek veri
npm run dev                    # backend: http://localhost:3002

cd frontend && npm install && npm run dev   # arayüz: http://localhost:5173
```

Veritabanını örnek verisiyle birlikte tek dosyayla kurmak için (boş bir veritabanında, `db:seed` gerekmez): `psql -d otel_db -f sql/otel_tam.sql`

Örnek hesaplar: yönetici `admin1@otel.com`, resepsiyon `personel1@otel.com` (şifre `personel123`).

## 13. İş bölümü

İş konuya göre bölündü: her kişi kendi konusunun veritabanı nesnelerini, backend uçlarını ve ekranlarını yazdı.

| Katman | Yasin Uzun | Muhammet Eren Yılmaz |
|---|---|---|
| Veritabanı | Oda, misafir, personel, kullanıcı, rezervasyon tabloları; migration'lar; Trigger 1; Prosedür 1 ve 3; View 2; indeksler ve ölçüm; `sql/otel_tam.sql` | Konaklama, ek hizmet, ödeme, temizlik, log tabloları; CHECK kuralları; Trigger 2 ve 3; Prosedür 2; View 1 |
| Backend | Oda tipi, oda, sezon fiyatı CRUD; boş oda arama; rezervasyon; oda durumu, aylık rapor ve işlem log uçları | Proje iskeleti, hata yakalama, Zod; kayıt, giriş, JWT, rol kontrolü; ek hizmet, personel, misafir CRUD; check-in, check-out transaction'ı, ek hizmet, temizlik; e-posta |
| Frontend | Kurulum, menü, oda arama, rezervasyon, rezervasyonlarım, oda/oda tipi/sezon fiyatı yönetimi, oda durumu, aylık rapor ve grafik; yeni tasarım | Giriş ve kayıt, resepsiyon ekranları, ek hizmet/personel/misafir yönetimi, temizlik ve işlem geçmişi |
| Rapor ve test | Bölüm 1–3.2, 5.1, 6.1, 6.3, 7.2, 9, 10.1; test betiği `testler/oda_rezervasyon.test.ts` | Bölüm 3.3, 4 (kurallar), 5.2, 5.3, 6.2, 7.1, 8, 10.2; Postman koleksiyonları; README |

## 14. Sonuç

Projede istenen veritabanı nesnelerinin hepsi yazıldı ve uygulamada kullanıldı: 3 trigger, 3 prosedür, 2 view, CHECK kuralları ve indeksler. Rezervasyon çakışması, oda durumu ve işlem geçmişi gibi kurallar veritabanında tutulduğu için veri hangi yoldan gelirse gelsin tutarlı kalıyor. Check-out transaction'ı ve ROLLBACK testi, çok adımlı bir işlemde hata çıktığında yarım kayıt kalmadığını gösterdi. İndeks ölçümünde 100.200 rezervasyonda bugünkü giriş/çıkış sorgusu yaklaşık 195 kat, Trigger 1 ile toplu rezervasyon ekleme yaklaşık 137 kat hızlandı.

Bilinen sınırlar: aylık rapor toplam oda sayısını bugünkü oda sayısından alır (Bölüm 6.3).

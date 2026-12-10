# Auth Test Senaryoları
G-01	Yeni misafir kaydı	/kayit ekranından veya POST /api/auth/register ile geçerli ad, soyad, e-posta, şifre ve telefon gönder.	201 Created döner, şifre veritabanına bcrypt ile hashli kaydedilir ve misafir + kullanici kaydı oluşur.	[x]
G-02	Aynı e-posta ile tekrar kayıt	Sistemde kayıtlı bir e-posta adresiyle tekrar kayıt olmayı dene.	400 veya 409 hatası ve anlaşılır uyarı mesajı döner, ikinci kayıt oluşmaz.	[x]
G-03	Başarılı giriş	Kayıtlı e-posta ve doğru şifre ile /giris ekranından giriş yap.	200 OK ve JWT token döner; rolüne göre ilgili panele (misafir, resepsiyon, yonetici) yönlendirilir.	[x]
G-04	Hatalı şifre ile giriş	Kayıtlı e-posta ve yanlış şifre ile giriş yapmayı dene.	401 Unauthorized ve anlaşılır hata mesajı ("E-posta veya şifre hatalı") görünür.	[x]
G-05	Yetkisiz erişim (Rol kontrolü)	misafir rolündeki token ile /api/resepsiyon/islem-gecmisi veya yönetici uçlarına istek at.	403 Forbidden döner, veriye erişilemez.	[x]
G-06	Token olmadan erişim	Authorization başlığı olmadan korumalı bir uca (ör. POST /api/rezervasyon) istek at.	401 Unauthorized döner.     [x]

# Konaklama Test Senaryoları

K-01	Onaylı rezervasyona check-in	Resepsiyon panelinden onayli durumdaki bir rezervasyon için check-in yap.	201 Created döner, konaklama kaydı oluşur ve odanın durumu dolu olarak güncellenir.	[x]
K-02	İptal edilmiş rezervasyona check-in	Durumu iptal olan bir rezervasyon ID'si ile check-in yapmayı dene.	400 / 409 hatası döner, check-in engellenir.	[x]
K-03	Aynı rezervasyona ikinci check-in	Zaten check-in yapılmış bir rezervasyona tekrar check-in dene.	409 Conflict hatası döner, mükerrer konaklama kaydı oluşmaz.	[x]
K-04	Konaklamaya ek hizmet ekleme	Aktif bir konaklamaya ek hizmet (ör. 2 adet kahvaltı) ekle.	201 Created döner, konaklama_hizmeti tablosuna işlenir ve toplam tutara yansır.	[x]
K-05	Başarılı check-out	Aktif konaklamada ödeme türü seçerek check-out işlemini başlat.	Transaction tek seferde tamamlanır: gerceklesen_cikis dolar, odeme kaydı oluşur, rezervasyon tamamlandi olur, oda durumu temizlikte / bos olarak güncellenir.	[x]
K-06	Çıkışı yapılmış konaklamaya tekrar check-out	Daha önce check-out yapılmış konaklama ID'si ile tekrar check-out dene.	400 / 409 hatası döner, ikinci ödeme kaydı oluşmaz.	[x]

# Ödeme ve Temizlik Test Senaryoları 

Ö-01 Sezon fiyatı olan gecelerde tutar hesabıSezon fiyatı tanımlı tarihlerdeki bir konaklama için check-out yap.fn_konaklama_toplam_tutar sezon fiyatlarını + ek hizmetleri doğru toplayıp odeme.tutar alanına yazar.[x]
Ö-02 Sezon fiyatı olmayan gecelerde temel fiyatSezon tanımlı olmayan bir tarihteki konaklamada tutar hesapla.COALESCE(sf.gecelik_fiyat, ot.temel_fiyat) devreye girer; gece 0 ₺ çıkmaz, oda tipinin temel fiyatı eklenir.[x]
Ö-03 Geçersiz ödeme türüCheck-out veya ödeme isteğinde izin verilmeyen bir odeme_turu (ör. "kripto") gönder.Zod doğrulaması 400 Bad Request döner, kayıt oluşmaz.[x]
Ö-04 İşlem geçmişi (Trigger) kontrolüCheck-out ve ödeme sonrası /islem-gecmisi sayfasını yenile.rezervasyon ve odeme tablolarına ait INSERT / UPDATE logları doğru islem_turu, kayit_id ve detaylarla listelenir.[x]
Ö-05 Oda temizlik kaydı eklemeResepsiyon panelinden bir oda için temizlik kaydı gir.temizlik_kaydi tablosuna doğru personel_id ile kayıt eklenir ve oda durumu güncellenir.[x]



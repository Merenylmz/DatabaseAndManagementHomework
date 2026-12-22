# Sunucu Kurulumu (Azure)

Proje, Azure üzerindeki bir Ubuntu sanal makinesinde Docker ile çalışıyor.

Canlı adres: http://9.205.253.148

Bu belge sunucunun nasıl kurulduğunu adım adım anlatır. Şifreler belgede yazmaz, sadece nasıl üretildikleri anlatılır.

## 1. Sunucu

| Ayar | Değer |
|---|---|
| Hesap | Azure for Students (kredi kartı istemez, 100 dolar kredi, 12 ay) |
| Bölge | Denmark East |
| Boyut | Standard_B2ls_v2 (2 CPU, 4 GB RAM, ayda yaklaşık 35 dolar, krediden düşer) |
| İşletim sistemi | Ubuntu Server 24.04 LTS, x64 |
| Disk | Standard SSD |
| Giriş | SSH anahtarı, kullanıcı `azureuser` |
| Açık portlar | 22 (SSH) ve 80 (HTTP) |
| Auto-shutdown | Kapalı |

Kurulum sırasında karşılaşılan sorunlar:

- Okul hesabıyla (`@ogr.ktu.edu.tr`) Azure'a giriş yapılamıyor, okul bunu kapatmış. Kişisel bir Microsoft hesabıyla girilip okul e-postası sadece öğrenci doğrulaması için kullanılıyor.
- Eski B serisi boyutlar (B1s, B2s) emekliye ayrıldığı için seçilemiyor. Yerine v2 serisinden 4 GB RAM'li bir boyut seçildi. 1 GB'lık boyutlarda Docker derlemesi bellek yetmediği için yarıda kalabilir.
- West Europe bölgesi öğrenci aboneliğine kapalı (`RequestDisallowedByAzure`). İzin verilen bölgeler Azure Portal'da Policy > Assignments altındaki bölge politikasında yazıyor. Denmark East kabul edildi.

## 2. Bağlanma

Kendi bilgisayarında bir kere SSH anahtarı oluşturulur:

```bash
ssh-keygen -t ed25519 -C "otel-sunucu"
cat ~/.ssh/id_ed25519.pub
```

`ssh-ed25519 ...` ile başlayan satır, sanal makine oluşturulurken "SSH public key" kutusuna yapıştırılır. `.pub` olmayan dosya gizli anahtardır ve kimseyle paylaşılmaz.

Bağlanmak için:

```bash
ssh azureuser@9.205.253.148
```

## 3. Docker kurulumu

Sunucuda:

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker azureuser
newgrp docker
docker compose version
```

## 4. Projeyi indirme

```bash
git clone https://github.com/Merenylmz/DatabaseAndManagementHomework.git
cd DatabaseAndManagementHomework
```

## 5. Güvenlik ayarları

Depodaki `docker-compose.yml` kendi bilgisayarımızda denemek için yazıldı. Sunucuda olduğu gibi kullanılırsa veritabanı (5433) ve backend (3002) portları internete açılır, veritabanı şifresi ve `JWT_SECRET` da README'de açıkça yazdığı için herkes tarafından bilinir. Bu yüzden sunucuda iki dosya daha oluşturulur. İkisi de GitHub'a gönderilmez.

Önce rastgele şifreler `.env` dosyasına yazılır:

```bash
echo "DB_SIFRE=$(openssl rand -hex 24)" > .env
echo "JWT_SIFRE=$(openssl rand -hex 32)" >> .env
```

`.env` dosyası `.gitignore` ve `.dockerignore` içinde olduğu için ne depoya ne de Docker imajına girer. Şifreler hex (sadece rakam ve a-f harfleri) olduğu için veritabanı adresinde özel karakter sorunu çıkmaz.

Sonra sunucuya özel ayar dosyası yazılır. Docker Compose, `docker-compose.override.yml` adlı dosyayı asıl dosyanın üzerine kendiliğinden uygular:

```bash
cat > docker-compose.override.yml << 'EOF'
services:
  db:
    ports: !reset []
    environment:
      POSTGRES_PASSWORD: ${DB_SIFRE}
  backend:
    ports: !reset []
    environment:
      DATABASE_URL: "postgresql://otel_user:${DB_SIFRE}@db:5432/otel_db?schema=public"
      JWT_SECRET: ${JWT_SIFRE}
  frontend:
    ports: !override
      - "80:80"
EOF
```

Bu dosya:

- Veritabanı ve backend portlarını dışarıya hiç açmaz. Bu servisler sadece Docker'ın iç ağında birbirine ulaşır.
- Arayüzü 80 portuna alır, böylece adres sonuna port yazmadan açılır.
- Veritabanı şifresini ve `JWT_SECRET`'i `.env` dosyasındaki rastgele değerlerle değiştirir.

Portları güvenlik duvarıyla (ufw) kapatmak yerine bu yol seçildi, çünkü Docker açtığı portlar için ufw kurallarını atlar. Azure'daki ağ güvenlik grubu da sadece 22 ve 80'e izin verdiği için dışarıdan erişime karşı iki katman koruma olur.

Frontend backend'e tam adresle değil, kendi nginx'i üzerinden `/api` yoluyla bağlandığı için kodda bir değişiklik gerekmez.

Ayarın uygulandığını görmek için:

```bash
docker compose config
```

Çıktıda sadece frontend için `80` portu görünmeli.

Önemli: Veritabanı şifresi PostgreSQL'e sadece ilk açılışta kaydedilir. Bu yüzden bu adım ilk `docker compose up` komutundan önce yapılmalıdır. Sonradan şifre değiştirilirse `docker compose down -v` ile veritabanı silinip baştan kurulmalıdır.

## 6. Başlatma

```bash
docker compose up --build -d
docker compose ps
docker compose exec backend npx prisma db seed
```

`docker compose ps` çıktısında PORTS sütununda sadece `otel_frontend` için `0.0.0.0:80->80/tcp` görünmeli. Hata olursa `docker compose logs backend` ile bakılır.

## 7. Test

- Tarayıcıda (tercihen telefondan, mobil veriyle) `http://9.205.253.148` açılır ve `admin1@otel.com` / `personel123` ile giriş yapılır.
- `http://9.205.253.148/api/health` adresi `Database Connected` cevabını vermeli.
- Kendi bilgisayarından veritabanı portunun kapalı olduğu denenir:

```bash
nc -zv -w 5 9.205.253.148 5433
```

Bu komutun `timed out` ya da `refused` demesi gerekir.

## 8. Bakım ve maliyet

- Kod güncellenince sunucuda:

```bash
cd DatabaseAndManagementHomework
git pull
docker compose up --build -d
```

- Sunucu açık kaldıkça krediden saatte yaklaşık 0,05 dolar düşer. Uzun ara verilecekse Azure Portal'dan Stop ile durdurulur (durum "Stopped (deallocated)" olmalı). Tekrar açmak için Start.
- Seed'deki bütün kullanıcıların şifresi `personel123`. Site herkese açık olduğu için sunumdan sonra yönetici şifresinin değiştirilmesi önerilir.
- Proje notlandırıldıktan sonra Azure Portal'da `HotelProject_group` kaynak grubu silinir. Sanal makine, disk, IP ve ağ birlikte silinir ve harcama durur.

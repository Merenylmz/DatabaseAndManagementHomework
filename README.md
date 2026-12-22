# Otel Rezervasyon Projesi

🌐 **Dil / Language:** [Türkçe](#-proje-amacı) | [English](#-project-purpose)

🌍 **Canlı sürüm / Live demo:** http://9.205.253.148 (sunucu kurulumu / server setup: [docs/SUNUCU_KURULUM.md](docs/SUNUCU_KURULUM.md))

---

## 🎯 Proje Amacı

Bu proje, Veritabanı ve Yönetimi dersi kapsamında geliştirilmiş tam kapsamlı bir otel rezervasyon uygulamasıdır. Projenin temel amacı; ilişkisel veritabanı mimarisini standartlara uygun biçimde tasarlamak, tablolar arası ilişkileri kurgulamak ve bu veri yapısını TypeScript tabanlı modern bir RESTful API aracılığıyla yönetilebilir hale getirmektir.

Depo içerisinde yer alan şema ve dokümantasyonlar (`Tables.md`, `dbDiagram.svg`) aracılığıyla veri modeli görselleştirilmiş ve detaylandırılmıştır. Node.js ve Express.js altyapısı üzerine inşa edilen uygulama katmanı, veritabanı tasarımının iş kuralları ve veri operasyonlarıyla nasıl entegre edileceğini somutlaştırmaktadır.

## 🛠️ Kullanılan Teknolojiler

- **Çalışma Zamanı (Runtime):** Node.js
- **Programlama Dili:** TypeScript, PostgreSQL
- **Web Framework:** Express.js
- **Frontend:** React, Vite
- **Geliştirme Araçları:** ts-node, nodemon, JWT, bcrypt, Zod, Prisma CLI, nodemailer
- **Konteynerizasyon & Sunucu:** Docker, Docker Compose, Nginx
- **Veritabanı Tasarım ve Dokümantasyon:** dbDiagram (SVG ERD), DBeaver, PgAdmin, Prisma

---

## 🚀 Docker ile Kurulum ve Çalıştırma (Önerilen)

Proje, Docker ve Docker Compose kullanılarak geliştirilmiştir. Bu sayede bilgisayarınızda ayrıca Node.js veya PostgreSQL kurulumuna ihtiyaç duymadan tüm sistemi çalıştırabilirsiniz.

### Gereksinimler

- Docker Desktop veya Docker Engine
- Docker Compose (V2)

### 1. Projeyi Klonlayın

```bash
git clone https://github.com/Merenylmz/DatabaseAndManagementHomework.git

cd DatabaseAndManagementHomework
```

### 2. Tüm Servisleri Başlatın

Aşağıdaki komut, gerekli Docker imajlarını oluşturur ve tüm servisleri arka planda başlatır.

```bash
docker compose up --build -d
```

### 3. Örnek (Seed) Verilerini Yükleyin

Uygulama servisleri başlatıldıktan sonra örnek veritabanı kayıtlarını aşağıdaki komutla yükleyebilirsiniz.

```bash
docker compose exec backend npx prisma db seed
```

### 4. Uygulamaya Erişim

Sistem başarıyla başlatıldıktan sonra aşağıdaki adreslerden servislere erişebilirsiniz:

| Servis | Adres / Bağlantı |
|---|---|
| **Frontend (Arayüz)** | http://localhost:5173 |
| **Backend API (Sağlık Kontrolü)** | http://localhost:3002/api/health |
| **PostgreSQL Host** | localhost:5433 |
| **Database** | otel_db |
| **Username** | otel_user |
| **Password** | otel_password |

PostgreSQL veritabanına DBeaver veya PgAdmin gibi araçlar üzerinden de bağlanabilirsiniz.

**DBeaver / PgAdmin bağlantı ayarları:**

- Host: `localhost`
- Port: `5433`
- Database: `otel_db`
- Username: `otel_user`
- Password: `otel_password`

### 5. Container Loglarını İzleme

Backend servisinin canlı loglarını takip etmek için:

```bash
docker compose logs -f backend
```

Tüm servislerin loglarını görüntülemek için:

```bash
docker compose logs -f
```

### 6. Sistemi Durdurma

Çalışan tüm servisleri durdurmak için:

```bash
docker compose down
```

Veritabanı verileriyle birlikte sistemi tamamen sıfırlamak için:

```bash
docker compose down -v
```

**Not:** `-v` parametresi Docker volume'larını da siler. Bu nedenle PostgreSQL içerisindeki kalıcı veriler silinir.

---

## 📌 Ek Bilgiler ve Özellikler

- **Veritabanı Modelleme Şeması:** Proje kök dizininde bulunan `dbDiagram.svg` ve `Tables.md` dosyaları, sistemde tanımlanan varlıkları (entities), birincil/yabancı anahtar (PK/FK) ilişkilerini ve tablo alan tiplerini ayrıntılı olarak belgeler.

- **Docker Altyapısı:** `Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf` ve `docker-compose.yml` dosyaları ile uygulamanın tüm servisleri konteynerler üzerinden çalıştırılmaktadır. Veritabanı şeması, SQL nesneleri (trigger, view, fonksiyon), backend ve frontend servisleri Docker altyapısıyla ayağa kaldırılır.

- **Modern Express & TypeScript Yapısı:** Proje, Express 5.x sürümü ve katı tip denetimi sağlayan TypeScript konfigürasyonu ile yapılandırılmıştır.

- **Ortam Değişkenleri Yönetimi:** Güvenlik ve yapılandırma yönetimi için `.example.env` şablonu projeye dahil edilmiştir.

- **Veritabanı Yönetimi:** Prisma ORM kullanılarak veritabanı şeması ve veri modelleri yönetilmekte, PostgreSQL üzerinde özel SQL nesneleri desteklenmektedir.

**Geliştirme Ortamı Notu:** Proje, VS Code kullanılırken `.vscode/settings.json` içerisinde aşağıdaki ayarı gerektirebilir:

```json
{
  "prisma.pinToPrisma6": true
}
```

---

# Hotel Reservation Project (English)

## 🎯 Project Purpose

This project is a comprehensive hotel reservation application developed as part of a Database and Management coursework. The primary goal is to architect a normalized relational database schema, define entity relationships, and provide a manageable interface for these data structures using a modern TypeScript-based REST API.

The data models and relational schemas are documented and visualized through `Tables.md` and `dbDiagram.svg`. Built on top of Node.js and Express.js, the application layer demonstrates the integration between database design, business logic, and backend data operations.

## 🛠️ Technologies Used

- **Runtime:** Node.js
- **Programming Language:** TypeScript, PostgreSQL
- **Web Framework:** Express.js
- **Frontend:** React, Vite
- **Development Tooling:** ts-node, nodemon, JWT, bcrypt, Zod, Prisma CLI, nodemailer
- **Containerization & Server:** Docker, Docker Compose, Nginx
- **Database Design & Documentation:** dbDiagram (SVG ERD), DBeaver, PgAdmin, Prisma

---

## 🚀 Installation and Usage with Docker (Recommended)

The project is configured to run using Docker and Docker Compose. This allows you to run the entire application without installing Node.js or PostgreSQL directly on your machine.

### Requirements

- Docker Desktop or Docker Engine
- Docker Compose (V2)

### 1. Clone the Repository

```bash
git clone https://github.com/Merenylmz/DatabaseAndManagementHomework.git

cd DatabaseAndManagementHomework
```

### 2. Build and Start All Services

The following command builds the required Docker images and starts all application services in detached mode.

```bash
docker compose up --build -d
```

### 3. Seed the Database

After the application services have started, populate the database with sample data using:

```bash
docker compose exec backend npx prisma db seed
```

### 4. Access the Application

Once all services are running, the application and database can be accessed through the following addresses:

| Service | Address / Connection |
|---|---|
| **Frontend** | http://localhost:5173 |
| **Backend API (Health Check)** | http://localhost:3002/api/health |
| **PostgreSQL Host** | localhost:5433 |
| **Database** | otel_db |
| **Username** | otel_user |
| **Password** | otel_password |

You can also connect to the PostgreSQL database using tools such as DBeaver or PgAdmin.

**Database Connection Settings:**

- Host: `localhost`
- Port: `5433`
- Database: `otel_db`
- Username: `otel_user`
- Password: `otel_password`

### 5. View Container Logs

To follow the backend container logs in real time:

```bash
docker compose logs -f backend
```

To view logs from all services:

```bash
docker compose logs -f
```

### 6. Stop the Application

To stop all running services:

```bash
docker compose down
```

To completely reset the environment, including persistent database volumes:

```bash
docker compose down -v
```

**Note:** The `-v` flag removes Docker volumes, permanently deleting the persisted PostgreSQL data.

---

## 📌 Additional Information & Features

- **Database Architectural Design:** Includes `dbDiagram.svg` and `Tables.md` files at the root level, documenting entity attributes, primary/foreign key mappings, and table relationships.

- **Docker Infrastructure:** The project uses `Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, and `docker-compose.yml` to run the entire application in containers. Database schema initialization, SQL objects (triggers, views, functions), backend, and frontend services are integrated into the Docker environment.

- **Modern TypeScript & Express Stack:** Leverages Express 5.x along with strict TypeScript configuration for reliable and maintainable application development.

- **Environment Configuration:** Includes an `.example.env` template for secure and reproducible environment configuration.

- **Database Management:** Uses Prisma ORM to manage database schemas and data models, with support for custom PostgreSQL SQL objects.

**Development Environment Note:** When using VS Code, the project may require the following setting in `.vscode/settings.json`:

```json
{
  "prisma.pinToPrisma6": true
}
```

---

## 🗄️ Project Database Design / Proje Veritabanı Tasarımı

![Database Diagram](dbDiagram.svg)
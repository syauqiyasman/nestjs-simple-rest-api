# NestJS Simple REST API

## Isi fitur

- Register dan login user
- Authentication menggunakan JWT token
- Database SQL menggunakan SQLite
- CRUD Project
- CRUD Task
- Relasi data:
  - 1 user bisa punya banyak project
  - 1 project bisa punya banyak task
  - task harus terhubung ke project
- Unit test untuk beberapa service
- E2E test untuk alur JWT token
- Dokumentasi API menggunakan Postman collection
- UI sederhana di folder `public`

## Pattern yang digunakan

Project ini menggunakan pola modular/layered bawaan NestJS.

Struktur folder utamanya seperti ini:

```txt
src/
  auth/
  users/
  projects/
  tasks/
public/
  index.html
  styles.css
  app.js
docs/
  postman_collection.json
test/
  app.e2e-spec.ts
```

Setiap fitur dibuat dalam module sendiri. Contohnya fitur project ada di folder `projects`, sedangkan task ada di folder `tasks`.

Di dalam tiap module, pembagiannya seperti ini:

- `controller` untuk menerima request dari client
- `service` untuk logic aplikasi
- `entity` untuk struktur tabel database
- `dto` untuk validasi data request

Alasan memakai pattern ini karena lebih mudah dipisahkan per fitur. Kalau nanti mau menambah fitur lain, misalnya comment atau label, tinggal buat module baru tanpa terlalu mengubah module yang sudah ada. Selain itu, struktur seperti ini juga umum dipakai di NestJS dan lebih mudah dites karena logic utama ada di service.

## Cara menjalankan

### 1. Clone repository

```bash
git clone https://github.com/syauqiyasman/nestjs-simple-rest-api.git
cd nestjs-simple-rest-api
```

### 2. Install dependency

```bash
npm install
```

### 3. Buat file `.env`

```bash
cp .env.example .env
```

Isi `.env.example`:

```env
PORT=3000
JWT_SECRET=super-secret-jwt-key
DB_PATH=database.sqlite
```

### 4. Jalankan aplikasi

```bash
npm run start:dev
```

Setelah berjalan, buka:

```txt
http://localhost:3000
```

Endpoint API ada di:

```txt
http://localhost:3000/api
```

## Cara mencoba dari UI

1. Buka `http://localhost:3000`
2. Register user baru
3. Setelah register/login, buka menu Projects
4. Tambahkan project
5. Klik Detail pada project
6. Tambahkan task untuk project tersebut
7. Task bisa diedit, dihapus, dan statusnya bisa diganti
8. Menu All Tasks menampilkan semua task dari semua project

Token JWT disimpan di `localStorage`, lalu dipakai otomatis saat UI memanggil endpoint yang membutuhkan login.

## Endpoint API

### Auth

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/auth/register` | Register user baru |
| POST | `/api/auth/login` | Login user |

### Projects

Endpoint project membutuhkan header:

```txt
Authorization: Bearer <token>
```

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/projects` | Membuat project |
| GET | `/api/projects` | Mengambil semua project user |
| GET | `/api/projects/:id` | Mengambil detail project |
| PATCH | `/api/projects/:id` | Mengubah project |
| DELETE | `/api/projects/:id` | Menghapus project |

### Tasks

Endpoint task juga membutuhkan header JWT.

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/tasks` | Membuat task |
| GET | `/api/tasks` | Mengambil semua task user |
| GET | `/api/tasks/:id` | Mengambil detail task |
| PATCH | `/api/tasks/:id` | Mengubah task |
| DELETE | `/api/tasks/:id` | Menghapus task |

## Contoh body request

### Register

```json
{
  "name": "User",
  "email": "user@example.com",
  "password": "secret123"
}
```

### Login

```json
{
  "email": "user@example.com",
  "password": "secret123"
}
```

### Create Project

```json
{
  "name": "Website Project",
  "description": "Project untuk latihan API"
}
```

### Create Task

```json
{
  "title": "Buat halaman login",
  "description": "Halaman login sederhana",
  "projectId": 1,
  "status": "TODO"
}
```

## Menjalankan test

Unit test:

```bash
npm run test
```

E2E test:

```bash
npm run test:e2e
```

Test e2e menggunakan database sementara dan JWT secret khusus test, jadi tidak mengganggu database utama.

E2E test mengecek alur berikut:

1. Register user
2. Mendapatkan JWT token
3. Mengakses protected route tanpa token
4. Mengakses protected route dengan token
5. Membuat project dengan token
6. Membuat task yang terhubung ke project

## Dokumentasi Postman

File Postman collection ada di:

```txt
docs/postman_collection.json
```

Cara pakai:

1. Buka Postman
2. Import file `docs/postman_collection.json`
3. Jalankan register atau login
4. Ambil `accessToken` dari response
5. Masukkan token ke variable collection atau header Authorization
6. Coba endpoint projects dan tasks
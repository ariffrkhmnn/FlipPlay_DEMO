# FlipPlay API

REST API FlipPlay (Laravel 12) — kelanjutan prototipe terminal OOP di Modul 3.
Class `Media` (Anime, Drama, Manga, Light Novel) dan `User` kini menjadi Model Eloquent yang tersimpan di database,
lengkap dengan Migration, Controller, Routing, Validasi, dan relasi many-to-many (koleksi media milik pengguna).

> Praktikum Pemrograman Web — Modul 4 (CRUD, Eloquent ORM & Relationship), Modul 5 (Autentikasi JWT, Middleware, RBAC & File Upload), dilanjutkan di Modul 6 (Integrasi Frontend, Dokumentasi & Deployment)

## Fitur

- CRUD Media (index, show, store, update, destroy) dengan pagination, eager loading, dan filter (`search`, `type`, `genre`, `available`)
- Relasi **many-to-many** `Media` <-> `User` lewat pivot table `media_user` (koleksi pengguna)
- Form Request Validation (pesan error Bahasa Indonesia, status 422); judul media wajib diisi dan tidak boleh duplikat
- API Resource dengan `whenLoaded` agar format JSON konsisten
- Custom action koleksi: tambah (attach), lihat, dan hapus (detach) media dari koleksi pengguna
- Aturan dari Modul 3 tetap berlaku: rating 0–10, media "segera hadir" (`is_available = false`) tidak bisa masuk koleksi, media tidak boleh masuk koleksi dua kali

## Fitur Modul 5

- **Autentikasi JWT** (`php-open-source-saver/jwt-auth`): register, login, me, logout. Token yang sudah di-logout masuk blacklist dan tidak bisa dipakai lagi (401).
- **Middleware & proteksi route**: `auth:api` pada protected route, public dan protected dipisah pakai route group.
- **RBAC**: role `user` (default) dan `creator`. Role tidak bisa dikirim lewat register; akun creator dibuat lewat `CreatorSeeder`. Middleware `role:creator` menolak role lain dengan 403.
- **Creator Studio** (`/api/creator/media`): CRUD konten, hanya untuk role creator.
- **File upload**: thumbnail konten (jpg/jpeg/png/webp, maks 2 MB) disimpan di disk `public`, URL publik ada di respons (`thumbnail_url`).

## Fitur Modul 6 (Frontend)

Frontend JavaScript murni (HTML + CSS + `fetch`, tanpa framework/bundler) ada di folder [`frontend/`](frontend/).

- **Halaman**: katalog publik (`index.html`, dengan pencarian, filter jenis, dan pagination), `register.html`, `login.html`, dan `creator.html` (Creator Studio).
- **Autentikasi**: register, login (token JWT dan role disimpan di `localStorage`), token otomatis dilampirkan ke setiap request lewat satu fungsi `apiFetch` (`frontend/js/api.js`), dan logout memanggil `POST /api/auth/logout` lalu menghapus token.
- **Role**: menu Creator Studio hanya tampil untuk role `creator`. Halaman `creator.html` punya *route guard*: tanpa login atau sebagai `user`, pengguna dialihkan ke halaman login. Ini hanya kosmetik, proteksi sebenarnya tetap di backend (`role:creator`).
- **Creator Studio**: tambah, ubah, dan hapus konten, termasuk upload thumbnail memakai `FormData` (ubah dengan file memakai `POST` + `_method=PATCH`). File yang diunggah ditampilkan dari `thumbnail_url` yang dikembalikan API.
- **Loading dan error**: loading state di setiap pengambilan/pengiriman data, tombol submit dinonaktifkan selama request, error validasi 422 tampil per field, 403 dan error jaringan tampil sebagai pesan (halaman tidak crash). Token kedaluwarsa/tidak valid (401) membersihkan sesi dan mengembalikan pengguna ke login dengan pesan "sesi berakhir".
- **Keamanan tampilan**: semua teks dari API dilewatkan `escapeHtml()` sebelum masuk `innerHTML` (mencegah XSS lewat judul konten).

## Struktur Database

```
users                      media_user (pivot)               media
-----                      ------------------               -----
id                         id                               id
name                       user_id  -> users.id             title (unique)
email (unique)             media_id -> media.id             type (anime|drama|manga|light_novel)
password (hashed)             timestamps                       genre
                           unique(user_id, media_id)        year
                                                            length (episode/chapter/volume)
                                                            rating (0-10)
                                                            is_available
                                                            thumbnail_path (nullable)

users.role : 'user' (default) | 'creator'
```

## Instalasi

Kebutuhan: PHP 8.2+, Composer, MySQL (Laragon/XAMPP).

```bash
git clone <url-repo-ini>
cd <nama-folder>
composer install
copy .env.example .env        # Linux/Mac: cp .env.example .env
php artisan key:generate
```

Buat database kosong bernama `flipplay_api` (HeidiSQL / phpMyAdmin), lalu cek konfigurasi `.env`:

```
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=flipplay_api
DB_USERNAME=root
DB_PASSWORD=
```

Pasang JWT (sekali saja), lalu buat secret key dan symlink storage:

```bash
composer require php-open-source-saver/jwt-auth
php artisan vendor:publish --provider="PHPOpenSourceSaver\JWTAuth\Providers\LaravelServiceProvider"
php artisan jwt:secret
php artisan storage:link
```

Pastikan `APP_URL=http://127.0.0.1:8000` di `.env` (supaya `thumbnail_url` benar). Lalu jalankan migration + seeder dan server:

```bash
php artisan migrate:fresh --seed
php artisan route:list
php artisan serve
```

API tersedia di `http://127.0.0.1:8000/api`. Seeder mengisi 3 user, 1 creator, dan 6 media (data yang sama dengan Modul 3);
user pertama sudah punya 2 media di koleksinya.

| Akun | Email | Password | Role |
|---|---|---|---|
| Rip | `rip@example.com` | `password123` | user |
| Budi | `budi@example.com` | `password123` | user |
| Citra | `citra@example.com` | `password123` | user |
| Creator | `creator@example.com` | `creator123` | creator |

> Akun di atas hanya untuk development lokal.

## Menjalankan Frontend

1. Pastikan backend sudah jalan (`php artisan serve`) dan `APP_URL=http://127.0.0.1:8000` di `.env`.
2. Base URL API disimpan terpusat di [`frontend/js/config.js`](frontend/js/config.js) (`API_BASE_URL`). Ubah di sini saja saat pindah ke production.
3. Buka folder `frontend/` dengan **Live Server** (VS Code, biasanya `http://127.0.0.1:5500`), atau jalankan salah satu perintah berikut dari dalam folder `frontend/`:

```bash
php -S 127.0.0.1:5500
# atau
npx serve -l 5500
```

4. Buka `http://127.0.0.1:5500/index.html`.

**CORS**: alamat frontend harus terdaftar di `CORS_ALLOWED_ORIGINS` pada `.env` backend (pisahkan dengan koma, tanpa `/` di belakang). Bawaan: `http://127.0.0.1:5500`, `http://localhost:5500`, `http://localhost:5173`. Jika frontend berjalan di alamat/port lain, tambahkan di `.env`, lalu jalankan `php artisan config:clear`. Error "Failed to fetch" biasanya berarti server mati atau diblokir CORS.

### Alur demo singkat

1. Daftar akun baru di `register.html`, lalu login. Perhatikan menu Creator Studio tidak muncul untuk role `user`.
2. Buka `creator.html` langsung lewat URL: dialihkan ke login.
3. Login sebagai creator (`creator@example.com`), menu Creator Studio muncul.
4. Tambah konten (coba kosongkan judul untuk melihat error per field), pilih thumbnail, simpan. Konten muncul di halaman utama dan file bisa dibuka lewat `thumbnail_url`.
5. Ubah atau hapus konten.
6. Hapus `token` lewat DevTools (Application, Local Storage), lalu coba aksi protected: dialihkan ke login dengan pesan sesi berakhir.
7. Login lagi, lalu logout. Token lama ditolak (401) saat dicoba di Postman.

## Dokumentasi Endpoint

Tabel lengkap (Method, Endpoint, Auth, Role, Deskripsi, kode status, dan contoh respons) ada di [`docs/API.md`](docs/API.md). Ringkasan di bagian "Daftar Endpoint" di bawah.

## Daftar Endpoint

Header untuk route protected: `Authorization: Bearer <token>`.

| Method | Endpoint | Akses | Fungsi | Sukses |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | Daftar (role selalu `user`) | 201 |
| POST | `/api/auth/login` | public | Login, mengembalikan token JWT | 200 |
| GET | `/api/auth/me` | auth | Profil user yang login | 200 |
| POST | `/api/auth/logout` | auth | Logout, token masuk blacklist | 200 |
| GET | `/api/media` | public | Daftar media (`?search=`, `?type=`, `?genre=`, `?available=`) | 200 |
| GET | `/api/media/{media}` | public | Detail media | 200 |
| GET | `/api/users/{user}` | auth (diri sendiri / creator) | Detail user + koleksi | 200 |
| GET | `/api/users/{user}/collection` | auth (diri sendiri / creator) | Koleksi media user | 200 |
| POST | `/api/users/{user}/collection` | auth (diri sendiri) | Tambah ke koleksi (`{"media_id": 1}`) | 201 |
| DELETE | `/api/users/{user}/collection/{media}` | auth (diri sendiri) | Hapus dari koleksi | 200 |
| GET | `/api/users` | creator | Daftar semua user | 200 |
| GET | `/api/creator/media` | creator | Daftar konten (Creator Studio) | 200 |
| GET | `/api/creator/media/{media}` | creator | Detail konten + pengguna yang mengoleksi | 200 |
| POST | `/api/creator/media` | creator | Tambah konten (JSON, atau form-data + `thumbnail`) | 201 |
| PATCH/PUT | `/api/creator/media/{media}` | creator | Ubah konten | 200 |
| DELETE | `/api/creator/media/{media}` | creator | Hapus konten + file thumbnail | 200 |

Kode error: `401` belum login / token tidak valid / token sudah logout, `403` role atau kepemilikan tidak sesuai, `404` data tidak ditemukan, `409` konflik koleksi, `422` validasi gagal.

**Upload thumbnail** (Postman): body `form-data`, key `thumbnail` bertipe File. Untuk mengganti thumbnail saat update, kirim **POST** dengan field `_method` = `PATCH` (PHP tidak mem-parse multipart pada PATCH asli).

### Contoh

`POST /api/media`
```json
{ "title": "Solo Leveling", "type": "manga", "genre": "Action", "year": 2018, "length": 200, "rating": 8.9 }
```

Respons `201`:
```json
{
  "data": {
    "id": 7,
    "title": "Solo Leveling",
    "type": "manga",
    "type_label": "Manga",
    "genre": "Action",
    "year": 2018,
    "length": 200,
    "length_label": "200 chapter",
    "action": "Baca",
    "rating": 8.9,
    "is_available": true
  }
}
```

Respons `422` (judul kosong):
```json
{
  "message": "Judul media wajib diisi",
  "errors": { "title": ["Judul media wajib diisi"] }
}
```

`POST /api/users/2/collection` dengan `{"media_id": 2}` dua kali -> kedua kalinya `409`:
```json
{ "message": "Media sudah ada di koleksi" }
```

## Pengujian (Postman)

Import `postman/FlipPlay-API.postman_collection.json` ke Postman. Koleksi berisi 49 request (happy path dan failure path: 401, 403, 404, 409, 422) dengan test status code, dan **token tersimpan otomatis** ke variable koleksi lewat script saat login. Jalankan lewat **Runner** dari atas ke bawah setelah `php artisan migrate:fresh --seed`. Tiga request upload perlu memilih file di tab Body (dua file gambar, satu file non-gambar untuk skenario gagal).

## Screenshot

<!-- Ganti dengan screenshot hasil pengujian Postman milikmu sendiri -->

| Pengujian | Screenshot |
|---|---|
| `php artisan route:list` | ![route list](docs/screenshots/route-list.png) |
| GET `/api/media` | ![index](docs/screenshots/media-index.png) |
| POST `/api/media` (201) | ![store](docs/screenshots/media-store.png) |
| POST `/api/media` judul kosong (422) | ![validasi](docs/screenshots/media-422.png) |
| POST koleksi (201) dan duplikat (409) | ![koleksi](docs/screenshots/collection.png) |
| DELETE koleksi | ![detach](docs/screenshots/collection-delete.png) |

## Struktur Kode Penting

```
app/Models/Media.php, User.php                    Model + relasi belongsToMany
app/Http/Controllers/AuthController.php           register, login, me, logout (JWT)
app/Http/Controllers/MediaController.php          Katalog publik (index, show)
app/Http/Controllers/CreatorMediaController.php   Creator Studio: CRUD + upload thumbnail
app/Http/Middleware/CheckRole.php                 Middleware role:creator (RBAC)
app/Http/Controllers/UserController.php           User + custom action koleksi
app/Http/Requests/StoreMediaRequest.php           Validasi Media + thumbnail
app/Http/Requests/RegisterRequest.php, LoginRequest.php   Validasi auth
app/Http/Resources/MediaResource.php, UserResource.php   Format JSON (whenLoaded)
database/migrations/                              media, media_user (pivot)
database/seeders/                                 UserSeeder, CreatorSeeder, MediaSeeder
routes/api.php                                    Seluruh endpoint
config/cors.php                                   Origin frontend yang diizinkan (CORS_ALLOWED_ORIGINS)
frontend/                                         Frontend JS murni (index, login, register, creator)
docs/API.md                                       Dokumentasi endpoint
```

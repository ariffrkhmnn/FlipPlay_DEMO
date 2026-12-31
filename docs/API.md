# Dokumentasi Endpoint FlipPlay API

Base URL lokal: `http://127.0.0.1:8000/api`

- **Auth**: `Public` = tanpa token. `Bearer` = wajib header `Authorization: Bearer <token>` (token dari `POST /api/auth/login`).
- **Role**: `-` = semua pengunjung/pengguna yang login. `creator` = hanya akun role creator (role lain ditolak **403**).
- Semua respons berformat JSON. Kirim header `Accept: application/json`.

## Autentikasi

| Method | Endpoint | Auth | Role | Deskripsi | Sukses |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | Public | - | Mendaftarkan akun baru. Role selalu `user` (field `role` diabaikan). Body: `name`, `email`, `password` (min. 8) | 201 |
| POST | `/api/auth/login` | Public | - | Login, mengembalikan `user` dan `token` JWT. Body: `email`, `password` | 200 |
| GET | `/api/auth/me` | Bearer | - | Profil pengguna yang sedang login | 200 |
| POST | `/api/auth/logout` | Bearer | - | Logout. Token masuk blacklist dan tidak bisa dipakai lagi | 200 |

## Katalog (publik)

| Method | Endpoint | Auth | Role | Deskripsi | Sukses |
|---|---|---|---|---|---|
| GET | `/api/media` | Public | - | Daftar media, 10 per halaman. Query: `page`, `search`, `type`, `genre`, `available` | 200 |
| GET | `/api/media/{id}` | Public | - | Detail satu media | 200 |

## Creator Studio

| Method | Endpoint | Auth | Role | Deskripsi | Sukses |
|---|---|---|---|---|---|
| GET | `/api/creator/media` | Bearer | creator | Daftar semua konten (termasuk "segera hadir") + pengguna yang mengoleksi. Query: `page`, `search`, `type`, `available` | 200 |
| GET | `/api/creator/media/{id}` | Bearer | creator | Detail konten | 200 |
| POST | `/api/creator/media` | Bearer | creator | Tambah konten. JSON, atau `multipart/form-data` jika ada file `thumbnail` | 201 |
| PATCH / PUT | `/api/creator/media/{id}` | Bearer | creator | Ubah konten (hanya field yang dikirim). Untuk mengganti thumbnail: kirim **POST** dengan field `_method=PATCH` | 200 |
| DELETE | `/api/creator/media/{id}` | Bearer | creator | Hapus konten + file thumbnail | 200 |
| GET | `/api/users` | Bearer | creator | Daftar semua pengguna | 200 |

Field konten: `title` (unik), `type` (`anime`/`drama`/`manga`/`light_novel`), `genre`, `year` (1900-2100), `length` (1-9999), `rating` (0-10, opsional), `is_available` (boolean, opsional), `thumbnail` (opsional: jpg/jpeg/png/webp, maks. 2 MB).

## Koleksi pengguna

| Method | Endpoint | Auth | Role | Deskripsi | Sukses |
|---|---|---|---|---|---|
| GET | `/api/users/{id}` | Bearer | - (diri sendiri atau creator) | Detail pengguna + koleksinya | 200 |
| GET | `/api/users/{id}/collection` | Bearer | - (diri sendiri atau creator) | Koleksi media pengguna | 200 |
| POST | `/api/users/{id}/collection` | Bearer | - (diri sendiri) | Tambah media ke koleksi. Body: `{"media_id": 2}` | 201 |
| DELETE | `/api/users/{id}/collection/{media}` | Bearer | - (diri sendiri) | Hapus media dari koleksi | 200 |

## Kode status

| Kode | Arti |
|---|---|
| 401 | Token tidak ada, tidak valid, kedaluwarsa, atau sudah logout (ditolak `auth:api`). Login gagal juga 401 |
| 403 | Sudah login tetapi role/kepemilikan tidak sesuai (ditolak middleware `role` / pengecekan pemilik) |
| 404 | Data tidak ditemukan |
| 409 | Konflik koleksi (media sudah ada di koleksi, atau media belum tersedia) |
| 422 | Validasi gagal. Detail per field ada di `errors` |

## Contoh respons

`POST /api/auth/login` (200). Respons auth **tidak** dibungkus `data`:
```json
{
  "message": "Login successfully",
  "user": { "id": 4, "name": "Creator", "email": "creator@example.com", "role": "creator" },
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer",
  "expires_in": 3600
}
```

`GET /api/media` (200). Respons resource dibungkus `data`, ada `meta` untuk pagination:
```json
{
  "data": [
    {
      "id": 1, "title": "Frieren: Beyond Journey's End", "type": "anime", "type_label": "Anime",
      "genre": "Fantasy", "year": 2023, "length": 28, "length_label": "28 episode", "action": "Tonton",
      "rating": 9.3, "is_available": true,
      "thumbnail_path": "thumbnails/abc.jpg",
      "thumbnail_url": "http://127.0.0.1:8000/storage/thumbnails/abc.jpg",
      "collectors_count": 1
    }
  ],
  "meta": { "current_page": 1, "last_page": 1, "per_page": 10, "total": 6 }
}
```

`POST /api/creator/media` dengan judul kosong (422):
```json
{
  "message": "Judul media wajib diisi",
  "errors": { "title": ["Judul media wajib diisi"] }
}
```

Token dari role `user` ke `/api/creator/media` (403):
```json
{ "message": "Forbidden" }
```

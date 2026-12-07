# Coffee Stand: Katalog Digital + Kasir (POS)

Tiga bagian dalam satu repo:

| Folder | Isi | Port lokal |
|---|---|---|
| `frontend/` | React + Vite (katalog, rekomendasi, kasir, kelola menu, panduan) | 5173 |
| `backend/` | Node.js + Express + Joi + PostgreSQL, API `/api/v1`, Swagger di `/docs` | 4000 |
| `model-service/` | FastAPI, endpoint `POST /predict` | 8000 |

Alur rekomendasi: Browser → Express → FastAPI → (Gemini/template) → Browser. Frontend tidak pernah memanggil FastAPI atau Gemini langsung.

## Peran pengguna

| Peran | Bisa |
|---|---|
| **owner** | Semua: menu, harga, hapus menu, kasir, rekap, kelola pengguna |
| **barista** | Tambah/ubah menu dan harga, kasir, rekap |
| **kasir** | Kasir (simpan transaksi), riwayat, rekap, **unggah/ganti foto menu**. Tidak bisa ubah nama, harga, atau hapus menu |

Pelanggan tidak perlu login (katalog dan rekomendasi publik).

---

## A. Cara menjalankan di komputer sendiri

### 1. Siapkan alat
- **Node.js 20+** (https://nodejs.org), **Python 3.10+**, dan **Git**.
- Database PostgreSQL gratis di **Neon**: daftar di https://neon.tech, buat project, salin *connection string* (diawali `postgresql://...`).
  Alternatif: PostgreSQL lokal, lalu pakai `postgresql://user:password@localhost:5432/namadb`.

### 2. Backend
```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
```
Buka `backend/.env` dan isi:
- `DATABASE_URL` = connection string Neon/PostgreSQL
- `JWT_SECRET` = teks acak panjang (mis. 40 karakter)
- `OWNER_EMAIL` / `OWNER_PASSWORD`, serta `BARISTA_*` dan `KASIR_*` = akun awal (kata sandi minimal 8 karakter, **ganti dari contoh**)
- `GEMINI_API_KEY` = opsional. Kosong = penjelasan memakai template. Isi jika punya API key Gemini.

```bash
npm install
npm run seed     # membuat tabel + 36 menu + 3 akun awal (aman dijalankan ulang)
npm start        # API di http://localhost:4000 , dokumentasi di /docs
```

### 3. Model service (terminal baru)
```bash
cd model-service
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export DATABASE_URL="postgresql://..."     # Windows PowerShell: $env:DATABASE_URL="postgresql://..."
uvicorn app.main:app --port 8000
```

### 4. Frontend (terminal baru)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Buka **http://localhost:5173**.

### 5. Coba
1. `/menu`: daftar menu muncul. `/recommendation`: pilih preferensi lalu Temukan Minuman.
2. `/kasir`: login dengan akun kasir/barista/owner dari `.env`, tambah pesanan, Simpan Transaksi.
3. `/kelola` (owner/barista): kelola menu. Owner juga melihat panel Pengguna di bawahnya.

### 6. Tes otomatis
```bash
cd backend
DATABASE_URL="postgresql://...database-uji-kosong..." npm test
```
**Peringatan:** tes menghapus seluruh isi schema `public` pada database yang dipakai. Gunakan database uji terpisah, jangan database produksi.

---

## Menu di database
36 menu dari menu fisik (7 kategori + kategori Topping) masuk ke database lewat `npm run seed`, dan website membaca semuanya dari database (tidak ada menu yang ditulis di kode React). Cara lain tanpa Node: buka **Neon → SQL Editor**, tempel isi `backend/migrations/setup_lengkap.sql`, lalu Run (membuat tabel + kategori + menu; akun login tetap dibuat lewat `npm run seed`). Aman diulang, data tidak dobel. Edit daftar menu awal di `backend/seeds/menu-data.js`, lalu `node seeds/make-sql.js` untuk membuat ulang file SQL.

## B. Mengisi harga dan foto

**Harga:** buka `/kelola`, klik **Ubah** pada menu, isi kolom *Harga (Rp)* (angka penuh, mis. `18000`), simpan. Menu tanpa harga (Americano, Espresso, Filter Coffee, Indonesian Tubruk) tampil "—" dan tidak bisa dijual sampai harga diisi. Angka di seed adalah menu x 1000 (asumsi "25" = Rp25.000); periksa semuanya.

**Foto (kasir, barista, atau owner):** buka `/kasir` → login → buka bagian **Foto menu** di bawah daftar menu → tekan **Pilih foto** pada menu yang dimaksud (di ponsel bisa langsung memotret). Foto dikecilkan otomatis, disimpan **di database** (tidak hilang saat server restart), dan langsung tampil di katalog. Format JPG/PNG/WebP, maksimal 2 MB. Foto bisa diganti atau dihapus kapan saja.
Foto hanya boleh dipakai dengan izin pemilik Coffee Stand.

**Topping:** kategori *Topping* sudah ada. Tambahkan lewat `/kelola` dengan kategori Topping; topping tidak ikut direkomendasikan model.

**Atribut rasa, kafein, suhu** di seed adalah draf. Validasi bersama owner/barista lalu perbarui lewat `/kelola`.

**Info bisnis:** edit `frontend/src/config.js` (jam operasional, WhatsApp, Instagram, alamat). Nilai kosong tidak ditampilkan.

---

## C. Deploy online (gratis)

Urutan penting: database → model service → backend → frontend.

1. **Database (Neon):** pakai connection string yang sama; jalankan `npm run seed` sekali dari komputer Anda dengan `DATABASE_URL` Neon.
2. **Model service (Render, Web Service):** root `model-service`, runtime Docker (ada `Dockerfile`). Env: `DATABASE_URL`. Catat URL-nya.
3. **Backend (Render, Web Service):** root `backend`, build `npm install`, start `npm start`. Env: `DATABASE_URL`, `JWT_SECRET`, `MODEL_SERVICE_URL` (URL langkah 2), `GEMINI_API_KEY` (opsional), `CORS_ORIGIN` (URL frontend langkah 4, tanpa garis miring di akhir).
4. **Frontend (Netlify/Vercel):** root `frontend`, build `npm run build`, output `dist`. Env: `VITE_API_URL` = `https://URL-BACKEND/api/v1`.
   Agar tautan seperti `/menu` tidak 404 saat di-refresh: Netlify, buat `frontend/public/_redirects` berisi `/* /index.html 200`. Vercel, tambahkan `vercel.json` berisi `{"rewrites":[{"source":"/(.*)","destination":"/"}]}`.
5. Buka URL frontend di ponsel. Layanan gratis Render tertidur saat sepi; buka URL backend dan model service sekitar 1 menit sebelum demo.

**Keamanan:** jangan commit `.env`. Ganti semua kata sandi contoh. Jika API key terlanjur ter-commit, cabut dan buat yang baru.

---

## D. Panduan singkat pengguna
Juga tersedia di dalam aplikasi pada halaman **Panduan**.

- **Kasir:** `/kasir` → login → tekan menu untuk menambah → atur jumlah → cek total → *Simpan Transaksi* → tunggu pesan hijau. Keranjang kosong ditolak. Rekap hari ini ada di bawah pesanan.
- **Barista/owner:** `/kelola` untuk menambah, mengubah, menonaktifkan menu. Hanya owner yang menghapus menu dan mengelola pengguna.
- **Pesan merah** = gagal; baca pesannya lalu coba lagi.

## E. Masalah umum
| Gejala | Penyebab / solusi |
|---|---|
| Menu tidak muncul, ada pesan "tidak dapat terhubung" | Backend belum jalan atau `VITE_API_URL` salah |
| Error CORS di browser | `CORS_ORIGIN` di backend belum sama dengan alamat frontend |
| Rekomendasi: "layanan sedang tidak tersedia" | Model service mati/tertidur atau `MODEL_SERVICE_URL` salah. Menu dan kasir tetap jalan |
| Login gagal | Jalankan `npm run seed`; cek email/kata sandi di `.env` |
| `npm run seed` gagal koneksi | `DATABASE_URL` salah; untuk Neon pastikan memuat `sslmode=require` |

## Catatan jujur
- `model-service` saat ini **baseline berbasis aturan** (`v0-baseline`), bukan model terlatih. Ganti fungsi `score()` di `model-service/app/main.py` dengan model tim Data Science; kontrak `/predict` tidak berubah. Notebook, data dictionary, dan tabel perbandingan model tetap tugas tim DS.
- Hasil validasi atribut menu oleh owner dan data transaksi asli untuk analisis belum ada.
- Rekap berbasis zona waktu WITA (Asia/Makassar).

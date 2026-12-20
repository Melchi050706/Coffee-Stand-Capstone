# Coffee Stand: Katalog Digital + Kasir (POS) + Analisis Data

Empat bagian dalam satu repo:

| Folder | Isi | Port lokal |
|---|---|---|
| `frontend/` | React + Vite (katalog, rekomendasi, kasir, kelola menu, panduan) | 5173 |
| `backend/` | Node.js + Express + Joi + PostgreSQL, API `/api/v1`, Swagger di `/docs` | 4000 |
| `model-service/` | FastAPI, endpoint `POST /predict` | 8000 |
| `analisis-data/` | Python + Streamlit + pandas + seaborn (EDA 5 S.M.A.R.T. questions, data wrangling, dasbor interaktif) | 8501 |

Alur rekomendasi: Browser → Express → FastAPI → (Gemini/template) → Browser. Frontend tidak pernah memanggil FastAPI atau Gemini langsung.

Alur analisis data: `analisis-data/dashboard.py` berjalan terpisah berbasis berkas CSV (`clean_menu.csv` dan `clean_sales.csv` atau unggahan CSV pengguna), belum terhubung langsung ke PostgreSQL atau backend Express.

## Peran pengguna

| Peran | Bisa |
|---|---|
| **owner** | Semua: menu, harga, hapus menu, kasir, rekap, kelola pengguna |
| **barista** | Tambah/ubah menu dan harga, kasir, rekap |
| **kasir** | Kasir (simpan transaksi), riwayat, rekap, **unggah/ganti foto menu**. Tidak bisa ubah nama, harga, atau hapus menu |

Pelanggan tidak perlu login (katalog dan rekomendasi publik). Dasbor analitik Streamlit juga bersifat mandiri dan dapat dibuka tanpa login aplikasi kasir.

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

### 5. Analisis data & dasbor Streamlit (terminal baru)
```bash
cd analisis-data
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
streamlit run dashboard.py
```
Buka **http://localhost:8501**. (Bila dijalankan dari folder root repo setelah dependensi terpasang: `streamlit run analisis-data/dashboard.py`.) Tidak memerlukan `.env` atau koneksi database.

### 6. Coba
1. `/menu`: daftar menu muncul. `/recommendation`: pilih preferensi lalu Temukan Minuman.
2. `/kasir`: login dengan akun kasir/barista/owner dari `.env`, tambah pesanan, Simpan Transaksi.
3. `/kelola` (owner/barista): kelola menu. Owner juga melihat panel Pengguna di bawahnya.
4. `http://localhost:8501`: cek 4 KPI utama, filter *sidebar*, Tab 1–4, serta fitur unggah CSV di dasbor Streamlit.

### 7. Tes otomatis
```bash
cd backend
DATABASE_URL="postgresql://...database-uji-kosong..." npm test
```
**Peringatan:** tes menghapus seluruh isi schema `public` pada database yang dipakai. Gunakan database uji terpisah, jangan database produksi.

---

## Menu di database
36 menu dari menu fisik (7 kategori + kategori Topping) masuk ke database lewat `npm run seed`, dan website membaca semuanya dari database (tidak ada menu yang ditulis di kode React). Cara lain tanpa Node: buka **Neon → SQL Editor**, tempel isi `backend/migrations/setup_lengkap.sql`, lalu Run (membuat tabel + kategori + menu; akun login tetap dibuat lewat `npm run seed`). Aman diulang, data tidak dobel. Edit daftar menu awal di `backend/seeds/menu-data.js`, lalu `node seeds/make-sql.js` untuk membuat ulang file SQL.

## Artefak analisis data (`analisis-data/`)
- `dashboard.py`: aplikasi dasbor interaktif Streamlit (4 KPI, filter *sidebar*, unggah CSV dinamis, 4 tab analisis, dan ekspor data terfilter).
- `EDA Analysis.ipynb`: *notebook* analisis eksploratif untuk menjawab 5 pertanyaan bisnis *S.M.A.R.T.*, pemeriksaan kualitas data, dan *disclaimer* data *dummy*.
- `clean_menu.csv` dan `clean_sales.csv`: data bersih hasil *data wrangling* (rujukan utama dasbor).
- `Data Mentah/`: dataset *dummy* awal (`menu_items_processed.csv`, `ratings_processed.csv`) serta arsip pengerjaan `wrangling_coffeestand.xlsx`.
- `Dataset Summary/`: 8 berkas CSV ringkasan agregat (`summary_*.csv`) untuk basis pengetahuan tim Gen AI dan referensi katalog tim Full-Stack.
- `requirements.txt`: daftar dependensi Python khusus dasbor Streamlit.
- `README.md`: dokumentasi lengkap kamus data, metodologi, temuan, dan rekomendasi bisnis.

## B. Mengisi harga dan foto

**Harga:** buka `/kelola`, klik **Ubah** pada menu, isi kolom *Harga (Rp)* (angka penuh, mis. `18000`), simpan. Menu tanpa harga (Americano, Espresso, Filter Coffee, Indonesian Tubruk) tampil "—" dan tidak bisa dijual sampai harga diisi. Angka di seed adalah menu x 1000 (asumsi "25" = Rp25.000); periksa semuanya.

**Foto (kasir, barista, atau owner):** buka `/kasir` → login → buka bagian **Foto menu** di bawah daftar menu → tekan **Pilih foto** pada menu yang dimaksud (di ponsel bisa langsung memotret). Foto dikecilkan otomatis, disimpan **di database** (tidak hilang saat server restart), dan langsung tampil di katalog. Format JPG/PNG/WebP, maksimal 2 MB. Foto bisa diganti atau dihapus kapan saja.
Foto hanya boleh dipakai dengan izin pemilik Coffee Stand.

**Topping:** kategori *Topping* sudah ada. Tambahkan lewat `/kelola` dengan kategori Topping; topping tidak ikut direkomendasikan model.

**Atribut rasa, kafein, suhu** di seed adalah draf. Validasi bersama owner/barista lalu perbarui lewat `/kelola`.

**Info bisnis:** edit `frontend/src/config.js` (jam operasional, WhatsApp, Instagram, alamat). Nilai kosong tidak ditampilkan.

---

## C. Deploy online (gratis)

Urutan penting untuk aplikasi utama: database → model service → backend → frontend. Dasbor Streamlit berjalan terpisah dan dapat dideploy paralel.

1. **Database (Neon):** pakai connection string yang sama; jalankan `npm run seed` sekali dari komputer Anda dengan `DATABASE_URL` Neon.
2. **Model service (Railway, Web Service):** root `model-service`, runtime Docker (ada `Dockerfile`). Env: `DATABASE_URL`. Catat URL-nya.
3. **Backend (Railway, Web Service):** root `backend`, build `npm install`, start `npm start`. Env: `DATABASE_URL`, `JWT_SECRET`, `MODEL_SERVICE_URL` (URL langkah 2), `GEMINI_API_KEY` (opsional), `CORS_ORIGIN` (URL frontend langkah 4, tanpa garis miring di akhir).
4. **Frontend (Netlify/Vercel):** root `frontend`, build `npm run build`, output `dist`. Env: `VITE_API_URL` = `https://URL-BACKEND/api/v1`.
   Agar tautan seperti `/menu` tidak 404 saat di-refresh: Netlify, buat `frontend/public/_redirects` berisi `/* /index.html 200`. Vercel, tambahkan `vercel.json` berisi `{"rewrites":[{"source":"/(.*)","destination":"/"}]}`.
5. **Dasbor Analisis Data (Streamlit Community Cloud):** hubungkan repositori GitHub ini, pilih branch `main`, lalu atur *Main file path* ke `analisis-data/dashboard.py`. Tidak perlu menambahkan *Secrets*/`.env` untuk mode berbasis CSV saat ini.
   URL aktif: https://coffee-stand-capstonee-yxdrdpwztuw543xf8p6hx6.streamlit.app/
6. Buka URL frontend dan URL dasbor Streamlit di ponsel/browser. Layanan gratis Railway dan Streamlit Community Cloud tertidur saat sepi; buka URL backend, model service, dan dasbor sekitar 1 menit sebelum demo (klik *Wake up* bila diminta pada Streamlit).

**Keamanan:** jangan commit `.env`. Ganti semua kata sandi contoh. Jika API key terlanjur ter-commit, cabut dan buat yang baru.

---

## D. Panduan singkat pengguna
Juga tersedia di dalam aplikasi pada halaman **Panduan**.

- **Kasir:** `/kasir` → login → tekan menu untuk menambah → atur jumlah → cek total → *Simpan Transaksi* → tunggu pesan hijau. Keranjang kosong ditolak. Rekap hari ini ada di bawah pesanan.
- **Barista/owner:** `/kelola` untuk menambah, mengubah, menonaktifkan menu. Hanya owner yang menghapus menu dan mengelola pengguna.
- **Dasbor analitik (Streamlit):** buka URL dasbor → atur filter di *sidebar* (rentang tanggal, tipe hari, segmen waktu, kelompok produk) → jelajahi Tab 1–4 (jam sibuk & omzet mingguan, menu unggulan & *slow-moving*, *bundling* & AOV per sesi, rekomendasi & ekspor data terfilter). Unggah berkas CSV baru lewat *sidebar* untuk memperbarui visualisasi tanpa mengubah kode. Panduan lengkap dan kamus data tersedia di `analisis-data/README.md`.
- **Pesan merah** = gagal; baca pesannya lalu coba lagi.

## E. Masalah umum
| Gejala | Penyebab / solusi |
|---|---|
| Menu tidak muncul, ada pesan "tidak dapat terhubung" | Backend belum jalan atau `VITE_API_URL` salah |
| Error CORS di browser | `CORS_ORIGIN` di backend belum sama dengan alamat frontend |
| Rekomendasi: "layanan sedang tidak tersedia" | Model service mati/tertidur atau `MODEL_SERVICE_URL` salah. Menu dan kasir tetap jalan |
| Login gagal | Jalankan `npm run seed`; cek email/kata sandi di `.env` |
| `npm run seed` gagal koneksi | `DATABASE_URL` salah; untuk Neon pastikan memuat `sslmode=require` |
| Dasbor Streamlit gagal dijalankan atau error *import* | Pastikan seluruh paket pada `analisis-data/requirements.txt` terpasang dan *Main file path* di Streamlit Cloud mengarah ke `analisis-data/dashboard.py` |
| Unggahan CSV di dasbor ditolak | Pastikan nama dan format kolom sesuai dengan struktur `clean_sales.csv` dan kamus data di `analisis-data/README.md` |
| Dasbor Streamlit Cloud tampil tertidur (*sleep*) | Buka URL dasbor sekitar 1 menit sebelum demo lalu klik tombol *Wake up* |

## Catatan jujur
- `model-service` saat ini **baseline berbasis aturan** (`v0-baseline`), bukan model terlatih. Ganti fungsi `score()` di `model-service/app/main.py` dengan model tim Data Science; kontrak `/predict` tidak berubah. Notebook perbandingan model tetap tugas tim DS jika beralih ke model terlatih (notebook EDA bisnis dan kamus data saat ini tersedia di `analisis-data/`).
- Hasil validasi atribut menu oleh owner dan data transaksi POS asli belum ada. Seluruh analisis EDA, 8 berkas CSV ringkasan di `analisis-data/Dataset Summary/`, dan dasbor Streamlit saat ini menggunakan **dataset dummy (sintetis) buatan tim Gen AI** (3.414 baris / 1.795 sesi transaksi periode Desember 2024 dengan 87 item simulasi dibanding 36 menu fisik asli mitra), sehingga metrik bisnis wajib dikalibrasi ulang ketika data transaksi riil terkumpul.
- Dasbor Streamlit saat ini berjalan mandiri berbasis CSV (belum di-*embed* ke halaman web `frontend/` maupun terkoneksi langsung ke PostgreSQL).
- Rekap transaksi dan waktu analisis berbasis zona waktu WITA (Asia/Makassar).

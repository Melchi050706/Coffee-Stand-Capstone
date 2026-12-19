# Analisis Data & Business Intelligence — Coffee Stand (Tenggarong)

Direktori ini berisi seluruh artefak pengolahan data (*data wrangling*), eksplorasi data (*Exploratory Data Analysis*), ringkasan metrik bisnis, serta dasbor interaktif **Streamlit** untuk mendukung pengambilan keputusan operasional, kurasi katalog digital, dan pengembangan fitur berbasis AI pada **Coffee Stand (Tenggarong, Kalimantan Timur)**.

---

## Catatan & Pelabelan Dataset Dummy

* **Status Data:** Dataset pada direktori ini merupakan **dataset dummy (data sintetis)** yang berasal dari dua berkas `ratings_processed.csv` dan `menu_items_processed.csv`, **bukan** data transaksi riil Coffee Stand (Tenggarong).
* **Cara Pembuatan & Alasan Penggunaan:** Dataset dummy ini dibuat secara internal oleh **tim Gen AI** untuk keperluan pelatihan dan pengembangan model AI, karena mitra UMKM **Coffee Stand (Tenggarong)** belum memiliki dataset transaksi digital (catatan operasional sebelumnya hanya berupa daftar menu fisik dan nota manual terbatas).
* **Penyesuaian Domain (Data Science):** Kedua berkas dummy mentah tersebut telah melalui tahap *data wrangling* menggunakan Power Query (`wrangling_coffeestand.xlsx`), konversi zona waktu ke **WITA (UTC+8)**, segmentasi jam operasional kedai, dan pengelompokan transaksi menjadi `clean_sales.csv` (3.414 baris) serta `clean_menu.csv` (87 item) untuk simulasi periode 30 hari (1–31 Desember 2024).
* **Keterbatasan Penggunaan:** Seluruh temuan numerik (jam sibuk, *best seller*, *attach rate topping*, *slow-moving items*, dan AOV) merepresentasikan distribusi **data simulasi**, bukan perilaku pelanggan maupun performa penjualan aktual Coffee Stand. Pola transaksi pada data dummy tersebar selama 24 jam penuh (termasuk dini hari), dan jumlah item menu pada simulasi (87 item) berbeda dengan katalog fisik kedai (36 menu). Seluruh metrik wajib dikalibrasi ulang menggunakan log transaksi asli setelah sistem kasir web (POS) beroperasi.

---

## Struktur Direktori (`analisis-data/`)

```text
analisis-data/
├── Data Mentah/                        # Berkas sumber mentah & proses pembersihan awal (Excel/Power Query)
│   ├── menu_items_processed.csv        # Dataset dummy mentah katalog item menu sebelum pembersihan
│   ├── ratings_processed.csv           # Dataset dummy mentah interaksi dan ulasan transaksi sebelum pembersihan
│   └── wrangling_coffeestand.xlsx      # Workbook proses data wrangling, transformasi Power Query, & validasi profil data
├── Dataset Summary/                    # Tabel ringkasan teragregasi (siap pakai untuk Tim Gen AI & Full-Stack)
│   ├── summary_aov_segmen.csv          # Perbandingan Average Order Value (AOV) & basket size per sesi waktu
│   ├── summary_attach_rate_topping.csv # Persentase transaksi minuman yang disertai tambahan topping/addon
│   ├── summary_bundling_pairs.csv      # Top 10 pasangan menu utama dan topping yang paling sering dibeli bersamaan
│   ├── summary_peak_hours.csv          # Agregasi volume item, transaksi unik, dan omzet per jam operasional
│   ├── summary_performa_kategori.csv   # Kontribusi omzet dan unit terjual tiap kelompok produk
│   ├── summary_slow_moving.csv         # Daftar 10 item dengan kontribusi penjualan terendah beserta skor rating
│   ├── summary_top_coffee.csv          # Top 5 produk terlaris kategori Coffee
│   └── summary_top_non_coffee.csv      # Top 5 produk terlaris kategori Non-Coffee
├── clean_menu.csv                      # Dataset master katalog menu bersih (87 item)
├── clean_sales.csv                     # Dataset transaksi penjualan bersih hasil penggabungan & feature engineering (3.414 baris)
├── dashboard.py                        # Aplikasi dasbor interaktif berbasis Streamlit
├── EDA Analysis.ipynb                  # Notebook dokumentasi lengkap (Data Understanding, Wrangling, EDA 5 S.M.A.R.T. Questions)
├── README.md                           # Dokumentasi struktur folder, kamus data, dan panduan penggunaan tim
└── requirements.txt                    # Daftar dependensi pustaka Python untuk menjalankan notebook & dasbor
```

---

## Kamus Data (*Data Dictionary*)

### 1. `clean_menu.csv` (Master Katalog Menu — 87 Baris)
| Nama Kolom | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `item_id` | Integer | Kunci utama (*primary key*) unik untuk setiap item menu. |
| `title` | String | Nama produk menu (contoh: *Japanese*, *Kopi Susu Caramel*, *Green Tea*). |
| `category` | String | Sub-kategori menu pada katalog (contoh: *Daily Dose of Happiness*, *Signature Coffee*, *Tea Series*, *Extra*). |
| `price` | Integer | Harga satuan produk dalam Rupiah (Rp). |
| `Coffee`, `Non_Coffee`, `Tea_Based`, `Milk_Creamy`, `Sweet`, `Fruity_Fresh`, `Bitter_Strong`, `Snack`, `Heavy_Meal`, `Addon` | Integer (`0`/`1`) | Atribut penanda biner karakteristik rasa, jenis sajian, dan status *topping/addon* (`1` = Ya, `0` = Tidak). |

### 2. `clean_sales.csv` (Transaksi Penjualan Bersih — 3.414 Baris)
| Nama Kolom | Tipe Data | Deskripsi |
| :--- | :--- | :--- |
| `transaction_id` | String | Kode unik pengelompokan satu sesi pesanan pelanggan berdasarkan kombinasi pengguna dan jendela waktu transaksi. |
| `user_id` | String/Integer | Identitas pelanggan yang melakukan transaksi. |
| `item_id` | Integer | Kunci asing (*foreign key*) yang merujuk ke `clean_menu.csv`. |
| `waktu_wita` | Datetime | Waktu transaksi yang telah dikonversi dari *Unix timestamp* ke zona waktu **WITA (UTC+8)**. |
| `tanggal` | Date | Tanggal transaksi (`YYYY-MM-DD`). |
| `jam` | Integer | Jam transaksi (`0`–`23` WITA). |
| `nama_hari` | String | Nama hari dalam bahasa Inggris (`Monday`–`Sunday`). |
| `tipe_hari` | String | Klasifikasi hari operasional (`Hari Kerja` vs. `Akhir Pekan`). |
| `segmen_waktu` | String | Pembagian sesi operasional (`Pagi-Siang` untuk `< 15.00 WITA` vs. `Sore-Malam` untuk `>= 15.00 WITA`). |
| `qty` | Integer | Jumlah unit item yang dibeli pada baris transaksi tersebut. |
| `total_harga` | Integer | Total nilai transaksi (`qty * price`) dalam Rupiah (Rp). |
| `rating_skala_5` | Float | Skor ulasan pelanggan yang telah dinormalisasi ke skala `1.0`–`5.0`. |

---

## Panduan Penggunaan untuk Anggota Tim Lintas Divisi

### 1. Untuk Tim Gen AI (`model-service`)
Gunakan seluruh berkas CSV di dalam folder **`Dataset Summary/`** sebagai basis pengetahuan (*knowledge base* / konteks *Retrieval-Augmented Generation* maupun *system prompt*) agar asisten AI/chatbot dapat menjawab pertanyaan pemilik maupun pelanggan secara faktual:
* **Rekomendasi Menu Pelanggan:** Rujuk `summary_top_coffee.csv` dan `summary_top_non_coffee.csv` untuk merekomendasikan menu terlaris beserta harga dan ratingnya.
* **Saran *Upselling* / Tambahan Topping:** Rujuk `summary_bundling_pairs.csv` dan `summary_attach_rate_topping.csv` untuk menawarkan kombinasi *topping* yang paling cocok dengan minuman yang dipilih pengguna.
* **Konsultasi Operasional Pemilik Kedai:** Rujuk `summary_peak_hours.csv`, `summary_performa_kategori.csv`, `summary_slow_moving.csv`, dan `summary_aov_segmen.csv` untuk menjawab pertanyaan seputar jam sibuk, evaluasi menu kurang laku, dan strategi promo.

### 2. Untuk Tim Full-Stack (`backend` & `frontend`)
* **Inisialisasi Data Menu (`Seeding`):** Gunakan `clean_menu.csv` sebagai referensi struktur nama menu, kategori, harga satuan, serta penanda atribut (`Coffee`, `Non_Coffee`, `Addon`, dll.) pada skema database PostgreSQL.
* **Kurasi Bagian *Featured Menu* / *Best Seller*:** Tampilkan 5 item dari `summary_top_coffee.csv` dan 4 minuman utama dari `summary_top_non_coffee.csv` (tanpa *Extra Ice Cream*) pada etalase utama halaman depan website katalog.
* **Fitur Rekomendasi *Add-on*:** Gunakan temuan dari `summary_bundling_pairs.csv` untuk menampilkan pilihan tambahan *topping* (terutama *Extra Ice Cream*) saat pelanggan membuka detail produk minuman.

---

## Cara Menjalankan Dasbor Streamlit (Lokal)

Dashboard bisa dijalankan secara *lokal* atau menggunakan cloud. Berikut link cloud: https://coffee-stand-capstonee-yxdrdpwztuw543xf8p6hx6.streamlit.app/

1. Pastikan Python 3.10+ sudah terpasang, lalu buka terminal pada direktori utama repositori (`Coffee-Stand-Capstone/`) atau langsung di dalam folder `analisis-data/`.
2. Instal seluruh pustaka yang dibutuhkan:
   ```bash
   pip install -r analisis-data/requirements.txt
   ```
3. Jalankan aplikasi dasbor Streamlit:
   ```bash
   streamlit run analisis-data/dashboard.py
   ```
4. Buka tautan lokal yang muncul di terminal (umumnya `http://localhost:8501`).
5. **Pembaruan Data Dinamis:** Gunakan fitur **"Unggah Data Penjualan Baru (CSV)"** di panel *sidebar* sebelah kiri untuk memuat dataset transaksi terbaru dengan struktur kolom yang sama seperti `clean_sales.csv`.

---

## Ringkasan Temuan Utama (5 S.M.A.R.T. Questions)
(Seluruh angka berikut dihitung dari data dummy buatan tim Gen AI untuk mendemonstrasikan alur analitik, bukan performa penjualan aktual Coffee Stand.)

1. **Jam Sibuk (*Peak Hours*):** Lonjakan pesanan pada hari kerja terjadi pada **pukul 14.00 WITA** (159 unit) serta rentang **pukul 16.00–21.00 WITA** (puncak **pukul 19.00 WITA** dengan omzet Rp2.972.000), sedangkan pada akhir pekan bergeser ke sesi pagi (**05.00–08.00 WITA**) dan sore (**15.00 WITA**).
2. **Menu Unggulan (*Best Sellers*):** Kategori *Coffee* dipimpin oleh **Japanese** (57 unit), **Coffee Mocha** (50 unit), **Espresso** (48 unit), **Cappucino** (44 unit), dan **Kopi Susu Caramel** (43 unit). Kategori *Non-Coffee* dipimpin oleh **Green Tea** (49 unit), **Choco Banana** (47 unit), **Choco Hazelnut** (47 unit), dan **Lychee Mojito** (43 unit; rating tertinggi **4,58**).
3. ***Upselling* & *Bundling Topping*:** *Attach rate* tambahan *topping* berada di angka **3,51%** (4,65% pada *Coffee* dan 3,17% pada *Non-Coffee*), dengan **Extra Ice Cream** mendominasi separuh dari 10 pasangan *bundling* teratas.
4. **Performa Kategori & *Slow-Moving Items*:** Segmen minuman menyumbang **71,43%** dari total omzet Rp62.916.000 (**Non-Coffee** 46,60% dan **Coffee** 24,83%). Item *slow-moving* ber-rating rendah seperti *Nasi Goreng Biasa* (26 unit; rating **3,69**) direkomendasikan untuk dievaluasi, sedangkan item *slow-moving* ber-rating tinggi seperti *Kopi Susu Pisang* (**4,58**) dan *Caramel Macchiato* (**4,55**) direkomendasikan untuk dipromosikan ulang.
5. ***Average Order Value* (AOV):** Sesi **Pagi–Siang** mencatat AOV **Rp23.441** (rata-rata **1,27 item/transaksi**; **23,49%** pembelian ganda), lebih tinggi dibandingkan sesi **Sore–Malam** sebesar **Rp20.934** (rata-rata **1,14 item/transaksi**; **12,25%** pembelian ganda), sehingga sesi sore–malam menjadi target utama promo paket *buy more*.

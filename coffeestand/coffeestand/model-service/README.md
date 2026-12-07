# Sistem Rekomendasi Menu Kafe & AI Barista

## 1. Permasalahan yang Diselesaikan
Banyak pelanggan kafe sering mengalami kebingungan saat memilih pesanan dari puluhan varian menu yang tersedia (*choice overload*), sehingga cenderung memesan menu yang sama berulang kali atau memilih secara acak yang terkadang tidak sesuai dengan selera rasa mereka.

* **i. Pengguna Sasaran:**
  1. **Pelanggan Kafe:** Pengunjung yang membutuhkan saran menu cepat sesuai preferensi rasa (kopi, non-kopi, manis, segar, atau makanan) beserta alasan kecocokannya.
  2. **Pihak Manajemen / Barista Kafe (UMKM):** Pemilik usaha yang ingin meningkatkan pengalaman pemesanan digital dan membantu pelanggan mengeksplorasi variasi menu lain.
* **ii. Penanganan Masalah Sebelum Ada Solusi:**
  Sebelum sistem ini dibuat, pelanggan hanya melihat daftar menu statis (buku menu cetak atau poster kasir) tanpa informasi profil rasa yang terstruktur. Jika bingung, pelanggan harus bertanya langsung ke kasir/barista secara manual—yang memakan waktu saat jam ramai—atau menebak-nebak rasa menu berdasarkan namanya saja.

---

## 2. Sumber Data, API, dan Library yang Digunakan
Seluruh komponen yang digunakan dalam pengembangan sistem ini bersumber dari:
* **Dataset Menu (`menu_items.csv`):** Data primer berisi 87 item menu dan harga dari daftar menu kafe mitra UMKM, yang dipetakan ke dalam 11 atribut karakteristik rasa/kategori (`Coffee`, `Non_Coffee`, `Tea_Based`, `Milk_Creamy`, `Sweet`, `Fruity_Fresh`, `Bitter_Strong`, `Snack`, `Heavy_Meal`, `Savory_Spicy`, dan `Addon`).
* **Dataset Pelanggan & Rating (`users.csv` & `ratings.csv`):** Data sintetis (*synthetic dataset*) sebanyak 150 pelanggan dan 3.414 interaksi rating (skala 1–5) yang dibangkitkan secara terprogram berdasarkan 4 arketipe selera pelanggan karena keterbatasan log transaksi historis POS.
* **API Generatif AI:** Google Gemini API menggunakan model `gemini-3.5-flash-lite` melalui SDK `google-genai` dengan fitur *Structured Outputs* (JSON Schema).
* **Library & Framework:**
  * Pemodelan & Evaluasi: `TensorFlow` (v1 compat), `NumPy`, `Pandas`
  * Visualisasi EDA: `Altair`, `Matplotlib`
  * Backend REST API: `FastAPI`, `Uvicorn`, `Pydantic`

---

## 3. Tahapan Preprocessing & Arsitektur Model
1. **Preprocessing Data:** Konversi `user_id` dan `item_id` menjadi indeks numerik mulai dari `0`, penggabungan label fitur aktif setiap menu (`all_features`), pembagian data latih dan uji (*train/test split* 90:10), serta transformasi matriks rating ke bentuk `tf.SparseTensor`.
2. **Model Rekomendasi:** *Collaborative Filtering* berbasis *Matrix Factorization* untuk mempelajari vektor laten (*embedding*) pelanggan dan menu.

---

## 4. Perbandingan Konfigurasi Model & Pemilihan Model Terbaik
Pengujian dilakukan pada dua konfigurasi model menggunakan metrik evaluasi **Mean Squared Error (MSE)** dan **Root Mean Squared Error (RMSE)**:

| Model / Konfigurasi | Hyperparameter Utama | Train MSE | Test MSE | Test RMSE |
| :--- | :--- | :---: | :---: | :---: |
| **Model 1: Baseline Matrix Factorization** | `embedding_dim=4`, `reg=0.0`, `gravity=0.0` | **0.147** | **0.372** | **0.610** |
| **Model 2: Regularized MF + Gravity** | `embedding_dim=12`, `reg=0.05`, `gravity=0.5` | 1.513 | 9.139 | 3.023 |

### Alasan Pemilihan Model Terbaik
**Model 1 (Baseline Matrix Factorization)** dipilih sebagai model produksi karena menghasilkan **Test MSE (`0.372`)** dan **Test RMSE (`0.610`)** yang jauh lebih rendah dibandingkan Model 2 (`Test RMSE 3.023`). Dimensi laten `embedding_dim=4` sudah optimal merepresentasikan 4 kelompok arketipe selera utama pada dataset tanpa mengalami *underfitting* akibat penalti regularisasi dan *gravity* yang terlalu besar pada Model 2.

---

## 5. Fitur Generatif AI & Cara Menjalankan Backend API
Server FastAPI (`main.py`) memuat bobot *embedding* terbaik (`user_embeddings.npy` & `item_embeddings.npy`) dan memanggil Gemini API di sisi server untuk menyertakan alasan singkat personal pada setiap item menu yang direkomendasikan.

```bash
pip install -r requirements.txt
export GEMINI_API_KEY="API_KEY_ANDA"
uvicorn main:app --host 0.0.0.0 --port 8000
import axios from 'axios';

const rawBase = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';
const BASE = rawBase.replace(/\/+$/, '');

const api = axios.create({
  baseURL: BASE,
  timeout: 30000,
});

const safeGetStorage = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeRemoveStorage = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Abaikan jika browser memblokir storage
  }
};

api.interceptors.request.use((config) => {
  const token = safeGetStorage('cs_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = error?.config?.url || '';
    const isLoginRequest = reqUrl.includes('/auth/login');
    const hadToken = Boolean(safeGetStorage('cs_token'));

    if (error?.response?.status === 401 && !isLoginRequest && hadToken) {
      safeRemoveStorage('cs_token');
      safeRemoveStorage('cs_user');
      window.dispatchEvent(new CustomEvent('cs:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export const rupiah = (n) => {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return 'Rp' + Number(n).toLocaleString('id-ID');
};

export const errMsg = (e) => {
  const serverMsg = e?.response?.data?.message;
  if (serverMsg) return serverMsg;

  const status = e?.response?.status;
  if (status >= 500) return 'Terjadi kesalahan di server. Silakan coba beberapa saat lagi.';
  if (status === 413) return 'Ukuran berkas terlalu besar (maksimal 2 MB).';
  if (status === 404) return 'Data atau alamat layanan tidak ditemukan.';
  if (status === 403) return 'Akses ditolak untuk peran akun ini.';
  if (status === 401) return 'Sesi login telah berakhir. Silakan masuk kembali.';
  if (status) return `Permintaan gagal diproses (kode ${status}).`;

  if (e?.code === 'ECONNABORTED') {
    return 'Server terlalu lama merespons. Silakan coba beberapa saat lagi.';
  }

  if (!e?.response && e?.message && !/network error/i.test(e.message)) {
    return e.message;
  }

  return 'Tidak dapat terhubung ke server. Periksa koneksi internet atau status server.';
};

export const imgSrc = (m) => {
  if (!m) return '';
  if (m.has_image) {
    return `${BASE}/menu/${m.id}/image?v=${m.image_version ?? ''}`;
  }
  return m.image_url || '';
};

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_BYTES = 2 * 1024 * 1024;

// Kecilkan foto di browser (maks 900px, JPEG) agar ringan dan di bawah batas 2 MB.
const shrink = (file) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Pilih berkas foto terlebih dahulu.'));
      return;
    }

    if (file.type && !ALLOWED_TYPES.includes(file.type.toLowerCase())) {
      reject(new Error('Format foto harus JPG, PNG, atau WebP.'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Browser tidak mendukung pemrosesan gambar.');
        }
        
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal memproses gambar. Coba gunakan berkas foto lain.'));
              return;
            }
            if (blob.size > MAX_BYTES) {
              reject(new Error('Ukuran foto masih melebihi 2 MB setelah dikompres. Pilih foto lain.'));
              return;
            }
            resolve(blob);
          },
          'image/jpeg',
          0.82
        );
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Gagal memproses gambar.'));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Berkas bukan gambar yang valid atau formatnya tidak didukung browser.'));
    };

    img.src = objectUrl;
  });

export const uploadPhoto = async (id, file) => {
  const blob = await shrink(file);
  return api.put(`/menu/${id}/image`, blob, {
    headers: { 'Content-Type': 'image/jpeg' },
    timeout: 60000,
  });
};

export default api;
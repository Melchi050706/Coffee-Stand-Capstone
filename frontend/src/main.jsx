import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import api, { rupiah, errMsg, imgSrc, uploadPhoto } from './api.js';
import cfg from './config.js';
import './styles.css';

// HELPER PENYIMPANAN AMAN

const safeLoadJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // Abaikan jika browser memblokir storage
    }
    return fallback;
  }
};

const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Abaikan jika storage penuh atau diblokir
  }
};

const safeRemoveItem = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Abaikan jika browser memblokir storage
  }
};

// Tipografi judul section yang seragam untuk seluruh halaman depan
const sectionHeadingStyle = {
  fontSize: 'clamp(1.625rem, 3vw, 2.125rem)',
  lineHeight: 1.18,
  letterSpacing: '-0.015em',
};

// KOMPONEN IKON SVG SEDERHANA

function Icon({ name, className = 'w-4 h-4' }) {
  const props = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': 'true',
  };

  switch (name) {
    case 'dashboard':
      return (
        <svg {...props}>
          <rect width="7" height="9" x="3" y="3" rx="1" />
          <rect width="7" height="5" x="14" y="3" rx="1" />
          <rect width="7" height="9" x="14" y="12" rx="1" />
          <rect width="7" height="5" x="3" y="16" rx="1" />
        </svg>
      );
    case 'pos':
      return (
        <svg {...props}>
          <rect width="16" height="20" x="4" y="2" rx="2" />
          <line x1="8" x2="16" y1="6" y2="6" />
          <line x1="16" x2="16" y1="14" y2="18" />
          <path d="M16 10h.01" />
          <path d="M12 10h.01" />
          <path d="M8 10h.01" />
          <path d="M12 14h.01" />
          <path d="M8 14h.01" />
          <path d="M12 18h.01" />
          <path d="M8 18h.01" />
        </svg>
      );
    case 'menu':
      return (
        <svg {...props}>
          <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
          <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
          <line x1="6" x2="6" y1="2" y2="4" />
          <line x1="10" x2="10" y1="2" y2="4" />
          <line x1="14" x2="14" y1="2" y2="4" />
        </svg>
      );
    case 'photo':
      return (
        <svg {...props}>
          <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      );
    case 'users':
      return (
        <svg {...props}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'guide':
      return (
        <svg {...props}>
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      );
    case 'external':
      return (
        <svg {...props}>
          <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" x2="21" y1="14" y2="3" />
        </svg>
      );
    case 'logout':
      return (
        <svg {...props}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" x2="9" y1="12" y2="12" />
        </svg>
      );
    case 'wallet':
      return (
        <svg {...props}>
          <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
          <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
        </svg>
      );
    case 'receipt':
      return (
        <svg {...props}>
          <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
          <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
          <path d="M12 17.5v-11" />
        </svg>
      );
    case 'star':
      return (
        <svg {...props}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...props}>
          <path d="M3 6h18" />
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
          <line x1="10" x2="10" y1="11" y2="17" />
          <line x1="14" x2="14" y1="11" y2="17" />
        </svg>
      );
    default:
      return null;
  }
}

// KOMPONEN BANNER PESAN BERKONTRAS JELAS

function Notice({ type = 'info', className = '', children, action }) {
  if (!children) return null;

  const tone =
    type === 'ok'
      ? 'bg-emerald-50 border-emerald-200 border-l-emerald-600 text-emerald-900'
      : type === 'err'
      ? 'bg-red-50 border-red-200 border-l-red-600 text-red-900'
      : 'bg-amber-50 border-amber-200 border-l-amber-600 text-amber-950';

  return (
    <div
      role={type === 'err' ? 'alert' : 'status'}
      className={`rounded-xl border border-l-4 px-4 py-3 text-[13.5px] leading-snug flex items-center justify-between gap-3 flex-wrap ${tone} ${className}`}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// KOMPONEN GAMBAR AMAN (FALLBACK SAAT GAGAL DIMUAT)

function SafeImage({ src, alt = '', className = '', loading = 'lazy', fallback = null }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (!src || failedSrc === src) {
    return fallback;
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      className={className}
      onError={() => setFailedSrc(src)}
    />
  );
}

// KOMPONEN DIALOG KONFIRMASI

function ConfirmModal({
  open,
  title,
  message,
  confirmText = 'Hapus',
  confirmingText = 'Menghapus…',
  cancelText = 'Batal',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const [hoverConfirm, setHoverConfirm] = useState(false);

  useEffect(() => {
    if (!open || busy) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#160f0c]/60 backdrop-blur-xs"
      onClick={() => !busy && onCancel()}
    >
      <div
        className="bg-paper border border-line rounded-2xl shadow-2xl max-w-[400px] w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 pt-7 pb-6 text-center">
          <div
            className="w-12 h-12 mx-auto mb-4 rounded-2xl flex items-center justify-center"
            style={{
              backgroundColor: '#fef2f2',
              color: '#b42318',
              border: '1px solid #fecaca',
            }}
          >
            <Icon name="trash" className="w-5 h-5" />
          </div>

          <h3 className="m-0 text-[19px] font-bold text-esp tracking-tight">
            {title}
          </h3>

          <p className="mt-2.5 mb-0 text-[13.5px] text-[#6b5a50] leading-relaxed">
            {message}
          </p>
        </div>

        <div className="px-6 py-4 bg-cream/75 border-t border-line grid grid-cols-2 gap-3">
          <button
            type="button"
            className="btn ghost w-full justify-center"
            disabled={busy}
            onClick={onCancel}
          >
            {cancelText}
          </button>

          <button
            type="button"
            className="btn w-full justify-center"
            disabled={busy}
            onMouseEnter={() => setHoverConfirm(true)}
            onMouseLeave={() => setHoverConfirm(false)}
            onClick={onConfirm}
            style={{
              backgroundColor: hoverConfirm && !busy ? '#912018' : '#b42318',
              borderColor: hoverConfirm && !busy ? '#912018' : '#b42318',
              color: '#ffffff',
            }}
          >
            {busy ? confirmingText : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// BAR KATEGORI DENGAN TOMBOL PANAH KIRI & KANAN

function CategoryScroller({ categories, active, onSelect }) {
  const trackRef = useRef(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const checkScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [categories, checkScroll]);

  const scrollByAmount = (offset) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <div className="flex items-center gap-2 min-w-0 w-full">
      <button
        type="button"
        onClick={() => scrollByAmount(-220)}
        disabled={!canLeft}
        aria-label="Geser kategori ke kiri"
        title="Geser kategori ke kiri"
        className="w-8 h-8 rounded-full bg-cream border border-line text-esp flex items-center justify-center shrink-0 hover:border-cara hover:bg-sand disabled:opacity-35 disabled:cursor-not-allowed transition-colors p-0"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      <div
        ref={trackRef}
        onScroll={checkScroll}
        className="chips flex-1 min-w-0"
      >
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            className={c === active ? 'on' : ''}
            onClick={() => onSelect(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => scrollByAmount(220)}
        disabled={!canRight}
        aria-label="Geser kategori ke kanan"
        title="Geser kategori ke kanan"
        className="w-8 h-8 rounded-full bg-cream border border-line text-esp flex items-center justify-center shrink-0 hover:border-cara hover:bg-sand disabled:opacity-35 disabled:cursor-not-allowed transition-colors p-0"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>
    </div>
  );
}

// PELINDUNG RUTE (CEK LOGIN & HAK AKSES ROLE)

function ProtectedRoute({ user, allowedRoles, children }) {
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-lg mx-auto my-8 bg-paper border border-line rounded-2xl p-6 shadow-xs">
        <small className="section-kicker">AKSES TERBATAS</small>
        <h2 className="mt-1 mb-2">Halaman Khusus Barista &amp; Owner</h2>
        <p className="text-[#6b5a50] mt-0">
          Akun kamu masuk sebagai <strong className="uppercase">{user.role}</strong>. Fitur ini hanya dapat diakses oleh Barista atau Owner.
        </p>
        <Link to="/kasir" className="btn pill mt-2">
          Kembali ke Kasir
        </Link>
      </div>
    );
  }

  return children;
}

// LAYOUT HALAMAN DEPAN (PELANGGAN & PRATINJAU PUBLIK)

function PublicLayout({ customerCart, user, toast, onCloseToast, children }) {
  const totalPesananPelanggan = customerCart.reduce((a, b) => a + b.qty, 0);
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isHome = location.pathname === '/';
  const isCartPage = location.pathname === '/keranjang';
  const isSolid = !isHome || scrolled || menuOpen;
  const isStaff = Boolean(user);
  const adminHome = user?.role === 'kasir' ? '/kasir' : '/dashboard';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    if (!location.hash) {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  const keBeranda = (e) => {
    setMenuOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      if (location.hash) navigate('/', { replace: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="app-shell">
      <header className={`nav ${isSolid ? 'nav-solid' : 'nav-top'}`}>
        <div className="nav-inner">
          <Link to="/" className="brand-link" onClick={keBeranda}>
            <img src="/logo.png" alt="Coffee Stand" className="logo" />
          </Link>

          <nav className={menuOpen ? 'open' : ''}>
            <NavLink to="/" end onClick={keBeranda}>
              Beranda
            </NavLink>
            <NavLink to="/menu">Menu</NavLink>
            <NavLink to="/recommendation">Rekomendasi</NavLink>
            <NavLink to="/panduan">Panduan</NavLink>

            <div className="md:hidden mt-2 pt-2 border-t border-white/10 flex flex-col gap-2">
              {isStaff ? (
                <Link
                  to={adminHome}
                  className="py-2 px-2 rounded-md text-[13.5px] text-hero-accent font-semibold"
                >
                  ← Kembali ke Dashboard ({user.role.toUpperCase()})
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="py-2 px-2 rounded-md text-[13.5px] text-hero-accent font-semibold"
                >
                  Masuk Staf / Owner →
                </Link>
              )}
            </div>
          </nav>

          <div className="nav-actions">
            {!isStaff && (
              <Link
                to="/keranjang"
                className="cart-pill whitespace-nowrap"
                title="Lihat catatan pesananmu"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
                  <path d="M3 6h18" />
                  <path d="M16 10a4 4 0 0 1-8 0" />
                </svg>
                <span className="cart-label">Pesanan</span>
                <span className={`cart-badge ${totalPesananPelanggan > 0 ? 'has-items' : ''}`}>
                  {totalPesananPelanggan}
                </span>
              </Link>
            )}

            {isStaff ? (
              <Link
                to={adminHome}
                className="hidden md:inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-full text-[12.5px] font-semibold bg-hero-accent text-white hover:bg-hero-hover transition-colors whitespace-nowrap"
              >
                ← Panel Admin
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden md:inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-full text-[13px] font-medium bg-hero-accent/15 border border-hero-accent/40 text-hero-accent hover:bg-hero-accent hover:text-white transition-colors whitespace-nowrap"
              >
                Masuk
              </Link>
            )}

            <button
              type="button"
              className={`nav-toggle ${menuOpen ? 'open' : ''}`}
              aria-label="Buka menu navigasi"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      <main className={!isHome ? 'page-offset' : ''}>{children}</main>

      {!isStaff && !isCartPage && toast && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 flex items-center justify-between sm:justify-start gap-3 bg-esp text-cream border border-hero-accent/40 px-4 py-3 rounded-xl shadow-xl">
          <div className="text-[13.5px] min-w-0">
            <strong className="text-paper">{toast}</strong>{' '}
            <span className="text-cream/80">ditambahkan ke catatan pesanan.</span>
          </div>
          <Link
            to="/keranjang"
            onClick={onCloseToast}
            className="text-[12.5px] font-semibold text-hero-accent hover:underline whitespace-nowrap shrink-0"
          >
            Lihat →
          </Link>
        </div>
      )}

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-col">
            <b className="footer-brand">COFFEE STAND</b>
            <p>{cfg.address}</p>
            {cfg.hours && <p>{cfg.hours}</p>}
          </div>

          <div className="footer-col">
            <span className="footer-title">Navigasi</span>
            <div className="footer-links">
              <Link to="/" onClick={keBeranda}>Beranda</Link>
              <Link to="/menu">Menu</Link>
              <Link to="/recommendation">Rekomendasi</Link>
              <Link to="/panduan">Panduan</Link>
              {!isStaff && <Link to="/login">Login Staf</Link>}
            </div>
          </div>

          <div className="footer-col">
            <span className="footer-title">Media Sosial</span>
            <div className="footer-links">
              {cfg.instagram && (
                <a href={`https://instagram.com/${cfg.instagram}`} target="_blank" rel="noreferrer">
                  Instagram @{cfg.instagram}
                </a>
              )}
              {cfg.whatsapp && (
                <a href={`https://wa.me/${cfg.whatsapp}`} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {cfg.name || 'Coffee Stand'}</span>
        </div>
      </footer>
    </div>
  );
}

// ISI SIDEBAR ADMIN

function AdminSidebarContent({ user, onClose, onLogout }) {
  const isOwner = user?.role === 'owner';
  const canManage = user?.role === 'barista' || isOwner;

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all ${
      isActive
        ? 'bg-hero-accent text-white shadow-sm'
        : 'text-cream/75 hover:bg-white/[0.07] hover:text-paper'
    }`;

  return (
    <div className="flex flex-col h-full bg-[#160f0c] text-cream select-none">
      <div className="px-5 py-5 border-b border-white/[0.08] flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center">
          <img src="/logo.png" alt="Coffee Stand" className="h-4 w-auto invert" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden w-8 h-8 p-0 flex items-center justify-center rounded-lg bg-white/5 border-transparent text-cream/75 hover:text-white"
          aria-label="Tutup menu"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
        <div>
          <div className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream/40">
            Operasional
          </div>
          <div className="space-y-1">
            <NavLink to="/dashboard" className={navLinkClass}>
              <Icon name="dashboard" />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/kasir" className={navLinkClass}>
              <Icon name="pos" />
              <span>Kasir</span>
            </NavLink>
          </div>
        </div>

        {canManage && (
          <div>
            <div className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream/40">
              Manajemen Kedai
            </div>
            <div className="space-y-1">
              <NavLink to="/kelola" className={navLinkClass}>
                <Icon name="menu" />
                <span>Kelola Menu</span>
              </NavLink>
              <NavLink to="/foto-produk" className={navLinkClass}>
                <Icon name="photo" />
                <span>Foto Produk</span>
              </NavLink>
            </div>
          </div>
        )}

        {isOwner && (
          <div>
            <div className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream/40">
              Administrasi
            </div>
            <div className="space-y-1">
              <NavLink to="/staf" className={navLinkClass}>
                <Icon name="users" />
                <span>Akun Staf</span>
              </NavLink>
              <a
                href="https://share.google/3Zz2GZr4575iBDt00"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-all text-cream/75 hover:bg-white/[0.07] hover:text-paper"
              >
                <Icon name="external" />
                <span>Analytics Dashboard</span>
              </a>
            </div>
          </div>
        )}

        <div>
          <div className="px-3 mb-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-cream/40">
            Bantuan
          </div>
          <div className="space-y-1">
            <NavLink to="/panduan" className={navLinkClass}>
              <Icon name="guide" />
              <span>Panduan</span>
            </NavLink>
          </div>
        </div>
      </div>

      <div className="p-3.5 border-t border-white/[0.08] space-y-2.5 bg-[#110b09]">
        <div className="px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.07] flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-hero-accent/20 border border-hero-accent/40 text-hero-accent flex items-center justify-center font-bold text-sm shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-semibold text-paper truncate">{user?.name}</div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-hero-accent">
              {user?.role}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Link
            to="/"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-[13px] font-medium bg-white/[0.06] text-cream/90 hover:bg-white/[0.12] hover:text-paper transition-colors"
            title="Pratinjau halaman depan pelanggan"
          >
            <Icon name="external" className="w-4 h-4" />
            <span>Web Publik</span>
          </Link>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-[13px] font-medium bg-[#a33333]/20 border-[#a33333]/40 text-[#f3a6a6] hover:bg-[#a33333] hover:text-white transition-colors"
          >
            <Icon name="logout" className="w-4 h-4" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// LAYOUT ADMIN SIDEBAR (OWNER, BARISTA, KASIR)

function AdminLayout({ user, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const keluarAkun = () => {
    onLogout();
    navigate('/');
  };

  const pageTitleMap = {
    '/dashboard': { title: 'Dashboard Ringkasan', subtitle: 'Pantau performa transaksi & aktivitas kedai hari ini' },
    '/kasir': { title: 'Kasir', subtitle: 'Catat transaksi pesanan pelanggan secara cepat' },
    '/kelola': { title: 'Kelola Menu', subtitle: 'Atur daftar minuman, harga, dan ketersediaan stok' },
    '/foto-produk': { title: 'Foto Produk', subtitle: 'Unggah dan atur foto tampilan setiap menu' },
    '/staf': { title: 'Akun Staf', subtitle: 'Kelola hak akses Kasir, Barista, dan Owner' },
    '/panduan': { title: 'Panduan Operasional', subtitle: 'Petunjuk penggunaan sistem untuk seluruh tim' },
  };
  const currentMeta = pageTitleMap[location.pathname] || {
    title: 'Panel Pengelola',
    subtitle: 'Coffee Stand Backoffice',
  };

  const tanggalHariIni = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen flex bg-[#f5efe6] text-ink">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen border-r border-black/10">
        <AdminSidebarContent user={user} onClose={() => setSidebarOpen(false)} onLogout={keluarAkun} />
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            <AdminSidebarContent user={user} onClose={() => setSidebarOpen(false)} onLogout={keluarAkun} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur-md border-b border-line px-4 sm:px-7 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-cream border-line text-esp hover:bg-sand"
              aria-label="Buka sidebar"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-[18px] sm:text-[21px] leading-tight m-0 text-esp truncate">
                {currentMeta.title}
              </h1>
              <p className="text-[12px] text-[#7a6659] m-0 hidden sm:block truncate">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <span className="text-[11.5px] sm:text-[12px] text-[#7a6659] bg-cream border border-line px-3 sm:px-3.5 py-1.5 rounded-full">
              {tanggalHariIni}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

// HALAMAN DASHBOARD RINGKASAN

function DashboardPage({ user }) {
  const [sum, setSum] = useState(null);
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sumErr, setSumErr] = useState('');
  const [menuErr, setMenuErr] = useState('');

  const isOwner = user?.role === 'owner';
  const canManage = user?.role === 'barista' || isOwner;

  const loadData = useCallback(async () => {
    setLoading(true);
    const [sumRes, menuRes] = await Promise.allSettled([
      api.get('/reports/summary'),
      api.get('/menu'),
    ]);

    if (sumRes.status === 'fulfilled') {
      setSum(sumRes.value.data);
      setSumErr('');
    } else {
      setSum(null);
      setSumErr(errMsg(sumRes.reason));
    }

    if (menuRes.status === 'fulfilled') {
      setMenu(Array.isArray(menuRes.value.data) ? menuRes.value.data : []);
      setMenuErr('');
    } else {
      setMenu(null);
      setMenuErr(errMsg(menuRes.reason));
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const menuList = Array.isArray(menu) ? menu : [];
  const menuAktif = menuList.filter((m) => m.is_available && m.price != null).length;
  const produkTerlaris = sum?.top_products?.[0];

  return (
    <div className="space-y-6">
      {(sumErr || menuErr) && (
        <Notice
          type="err"
          action={
            <button type="button" className="btn ghost small" onClick={loadData} disabled={loading}>
              Coba Lagi
            </button>
          }
        >
          {sumErr && <div>Gagal memuat ringkasan transaksi: {sumErr}</div>}
          {menuErr && <div>Gagal memuat data menu: {menuErr}</div>}
        </Notice>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs flex items-start justify-between gap-4">
          <div>
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#7a6659]">
              Pendapatan Hari Ini
            </span>
            <div className="text-[26px] font-bold text-esp mt-1.5 leading-tight">
              {loading ? '…' : sum ? rupiah(sum.total || 0) : '—'}
            </div>
            <p className="text-[12.5px] text-[#6b5a50] mt-1.5 mb-0">
              {sum ? 'Total pemasukan tercatat hari ini' : 'Data belum tersedia'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-cara/15 text-cara flex items-center justify-center shrink-0">
            <Icon name="wallet" className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs flex items-start justify-between gap-4">
          <div>
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#7a6659]">
              Total Transaksi
            </span>
            <div className="text-[26px] font-bold text-esp mt-1.5 leading-tight">
              {loading ? '…' : sum ? `${sum.count || 0} Pesanan` : '—'}
            </div>
            <p className="text-[12.5px] text-[#6b5a50] mt-1.5 mb-0">
              {menu ? `${menuAktif} dari ${menuList.length} menu siap dijual` : 'Status menu belum tersedia'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-esp/10 text-esp flex items-center justify-center shrink-0">
            <Icon name="receipt" className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#7a6659]">
              Menu Terlaris Hari Ini
            </span>
            <div className="text-[22px] font-bold text-esp mt-1.5 leading-tight truncate">
              {loading ? '…' : !sum ? '—' : produkTerlaris ? produkTerlaris.name : 'Belum ada data'}
            </div>
            <p className="text-[12.5px] text-[#6b5a50] mt-1.5 mb-0">
              {!sum
                ? 'Data belum tersedia'
                : produkTerlaris
                ? `Terjual ${produkTerlaris.qty} gelas hari ini`
                : 'Belum ada transaksi tercatat'}
            </p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#3a7a46]/15 text-[#2d6337] flex items-center justify-center shrink-0">
            <Icon name="star" className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-paper border border-line rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <small className="section-kicker">STATISTIK KUNJUNGAN</small>
              <h2 className="m-0 text-[19px]">Jam Ramai Kedai</h2>
            </div>
            <span className="text-[12px] text-[#7a6659]">Hari ini</span>
          </div>

          {sum?.busy_hours?.length ? (
            <div className="space-y-3 mt-4">
              {sum.busy_hours.map((h) => {
                const maxCount = Math.max(...sum.busy_hours.map((x) => x.count));
                const pct = Math.max(8, Math.round((h.count / maxCount) * 100));
                return (
                  <div key={h.hour} className="flex items-center gap-3 text-[13px]">
                    <span className="w-14 font-semibold text-esp shrink-0">
                      {String(h.hour).padStart(2, '0')}.00
                    </span>
                    <div className="flex-1 h-3 bg-cream rounded-full overflow-hidden border border-line">
                      <div
                        className="h-full bg-cara rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-20 text-right font-semibold text-[#6b5a50] shrink-0">
                      {h.count} transaksi
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-[#7a6659] text-[13.5px] bg-cream/60 rounded-xl border border-dashed border-line">
              {sumErr
                ? 'Grafik jam ramai tidak dapat ditampilkan karena gagal memuat data.'
                : 'Belum ada aktivitas transaksi untuk ditampilkan pada grafik jam ramai.'}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-paper border border-line rounded-2xl p-6 shadow-xs">
          <small className="section-kicker">PERINGKAT PENJUALAN</small>
          <h2 className="m-0 text-[19px] mb-4">Produk Terlaris</h2>

          {sum?.top_products?.length ? (
            <div className="divide-y divide-line">
              {sum.top_products.map((p, idx) => (
                <div key={p.name} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-[11.5px] font-bold flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-cara text-white'
                          : 'bg-cream border border-line text-esp'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="font-medium text-ink truncate">{p.name}</span>
                  </div>
                  <span className="text-[12.5px] font-bold text-esp bg-cream px-2.5 py-0.5 rounded-full border border-line shrink-0">
                    {p.qty} terjual
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center text-[#7a6659] text-[13.5px] bg-cream/60 rounded-xl border border-dashed border-line">
              {sumErr
                ? 'Produk terlaris tidak dapat ditampilkan.'
                : 'Belum ada produk terjual hari ini.'}
            </div>
          )}
        </div>
      </div>

      <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs">
        <div className="text-[11.5px] font-bold uppercase tracking-wider text-[#7a6659] mb-3">
          Pintasan Kerja Cepat
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Link
            to="/kasir"
            className="p-3.5 rounded-xl bg-cream/70 border border-line hover:border-cara transition-colors flex items-center gap-3"
          >
            <div className="p-2 rounded-lg bg-esp text-cream">
              <Icon name="pos" />
            </div>
            <div>
              <div className="font-semibold text-[13.5px] text-esp">Buka Kasir</div>
              <div className="text-[11.5px] text-[#7a6659]">Input pesanan baru</div>
            </div>
          </Link>

          {canManage && (
            <Link
              to="/kelola"
              className="p-3.5 rounded-xl bg-cream/70 border border-line hover:border-cara transition-colors flex items-center gap-3"
            >
              <div className="p-2 rounded-lg bg-cara text-white">
                <Icon name="menu" />
              </div>
              <div>
                <div className="font-semibold text-[13.5px] text-esp">Kelola Menu</div>
                <div className="text-[11.5px] text-[#7a6659]">Tambah / ubah harga</div>
              </div>
            </Link>
          )}

          {canManage && (
            <Link
              to="/foto-produk"
              className="p-3.5 rounded-xl bg-cream/70 border border-line hover:border-cara transition-colors flex items-center gap-3"
            >
              <div className="p-2 rounded-lg bg-esp/85 text-cream">
                <Icon name="photo" />
              </div>
              <div>
                <div className="font-semibold text-[13.5px] text-esp">Foto Produk</div>
                <div className="text-[11.5px] text-[#7a6659]">Atur gambar katalog</div>
              </div>
            </Link>
          )}

          {isOwner && (
            <Link
              to="/staf"
              className="p-3.5 rounded-xl bg-cream/70 border border-line hover:border-cara transition-colors flex items-center gap-3"
            >
              <div className="p-2 rounded-lg bg-hero-accent text-white">
                <Icon name="users" />
              </div>
              <div>
                <div className="font-semibold text-[13.5px] text-esp">Akun Staf</div>
                <div className="text-[11.5px] text-[#7a6659]">Atur kasir &amp; barista</div>
              </div>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

// HALAMAN KASIR

function Kasir({ user, cart, setCart, add }) {
  const [menu, setMenu] = useState([]);
  const [cats, setCats] = useState([]);
  const [cat, setCat] = useState('Semua');
  const [q, setQ] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [sum, setSum] = useState(null);
  const [sumErr, setSumErr] = useState('');
  const [loadErr, setLoadErr] = useState('');
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [note, setNote] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadingMenu(true);
    const [menuRes, catRes, sumRes] = await Promise.allSettled([
      api.get('/menu'),
      api.get('/categories'),
      api.get('/reports/summary'),
    ]);

    let loadedMenu = [];
    if (menuRes.status === 'fulfilled') {
      loadedMenu = Array.isArray(menuRes.value.data) ? menuRes.value.data : [];
      setMenu(loadedMenu);
      setLoadErr('');
    } else {
      setLoadErr(errMsg(menuRes.reason));
    }

    if (catRes.status === 'fulfilled') {
      setCats(
        Array.isArray(catRes.value.data) ? catRes.value.data.map((c) => c.name) : []
      );
    } else if (loadedMenu.length) {
      setCats([...new Set(loadedMenu.map((m) => m.category).filter(Boolean))]);
    }

    if (sumRes.status === 'fulfilled') {
      setSum(sumRes.value.data);
      setSumErr('');
    } else {
      setSumErr(errMsg(sumRes.reason));
    }

    setLoadingMenu(false);
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const total = cart.reduce((a, b) => a + b.qty * b.price, 0);
  const totalGelasan = cart.reduce((a, b) => a + b.qty, 0);

  const pay = async () => {
    if (!cart.length || saving) return;
    setSaving(true);
    setNote({ type: 'info', text: 'Memproses transaksi…' });
    try {
      const t = (
        await api.post('/transactions', {
          payment_method: paymentMethod,
          items: cart.map((c) => ({ menu_item_id: c.id, quantity: c.qty })),
        })
      ).data;
      setCart([]);
      setNote({
        type: 'ok',
        text: `Transaksi ${t.transaction_number} tersimpan (${paymentMethod.toUpperCase()}): ${rupiah(t.total)}`,
      });
      load();
    } catch (x) {
      setNote({ type: 'err', text: errMsg(x) });
    }
    setSaving(false);
  };

  const menuSiapJual = menu
    .filter(
      (m) =>
        m.is_available &&
        m.price != null &&
        (cat === 'Semua' || m.category === cat) &&
        m.name.toLowerCase().includes(q.toLowerCase())
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }));

  return (
    <div className="space-y-4">
      {loadErr && (
        <Notice
          type="err"
          action={
            <button type="button" className="btn ghost small" onClick={load} disabled={loadingMenu}>
              Coba Lagi
            </button>
          }
        >
          Gagal memuat daftar menu POS: {loadErr}
        </Notice>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 bg-paper border border-line rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col gap-3">
            <div className="w-full sm:max-w-xs">
              <SearchInput value={q} onChange={setQ} placeholder="Cari nama menu…" />
            </div>
            <CategoryScroller
              categories={['Semua', ...cats]}
              active={cat}
              onSelect={setCat}
            />
          </div>

          {loadingMenu && !menu.length ? (
            <p className="text-center text-[#7a6659] py-8">Memuat daftar menu…</p>
          ) : (
            <>
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
                {menuSiapJual.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => add(m)}
                    className="p-3.5 rounded-xl bg-cream/65 border border-line text-left hover:border-cara hover:bg-sand/60 transition-all flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#8c7561]">
                        {m.category}
                      </span>
                      <span className="block font-semibold text-[14px] text-ink leading-snug mt-0.5">
                        {m.name}
                      </span>
                    </div>
                    <span className="text-[13px] font-bold text-cara">{rupiah(m.price)}</span>
                  </button>
                ))}
              </div>

              {!menuSiapJual.length && !loadErr && (
                <p className="text-center text-[#7a6659] py-8">
                  Tidak ada menu siap jual yang cocok.
                </p>
              )}
            </>
          )}
        </div>

        <div className="space-y-5">
          <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <h2 className="m-0 text-[18px]">Pesanan Aktif</h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="py-1 px-2.5 text-[11.5px] bg-transparent border-line text-[#7a6659] hover:text-[#a33333] hover:border-[#a33333]"
                >
                  Reset
                </button>
              )}
            </div>

            {!cart.length ? (
              <p className="text-[13.5px] text-[#7a6659] py-6 text-center m-0">
                Klik menu di sebelah kiri untuk mulai mencatat pesanan.
              </p>
            ) : (
              <div className="divide-y divide-line my-2">
                {cart.map((c) => (
                  <div className="py-2.5 flex items-center justify-between gap-2" key={c.id}>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-ink truncate">{c.name}</div>
                      <div className="text-[11.5px] text-[#7a6659]">{rupiah(c.price)}</div>
                    </div>
                    <div className="inline-flex items-center gap-1.5 bg-cream border border-line rounded-lg px-1 py-0.5 shrink-0">
                      <button
                        type="button"
                        className="py-0 px-2 text-[13px]"
                        onClick={() =>
                          setCart(
                            cart
                              .map((x) => (x.id === c.id ? { ...x, qty: x.qty - 1 } : x))
                              .filter((x) => x.qty > 0)
                          )
                        }
                      >
                        −
                      </button>
                      <span className="min-w-[18px] text-center text-[13px] font-bold text-esp">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        className="py-0 px-2 text-[13px]"
                        onClick={() => add(c)}
                      >
                        +
                      </button>
                    </div>
                    <b className="text-[13px] text-esp min-w-[76px] text-right">
                      {rupiah(c.qty * c.price)}
                    </b>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 mt-2 border-t border-line space-y-3">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#6b5a50]">
                  Metode Pembayaran
                </label>
                <select
                  className="w-full"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">Tunai (Cash)</option>
                  <option value="qris">QRIS</option>
                  <option value="transfer">Transfer Bank</option>
                </select>
              </div>

              <div className="flex justify-between items-baseline">
                <span className="text-[13px] text-[#6b5a50]">
                  Total ({totalGelasan} item)
                </span>
                <strong className="text-[21px] text-esp">{rupiah(total)}</strong>
              </div>

              <button
                type="button"
                className="btn w-full py-2.5 font-semibold"
                disabled={!cart.length || saving}
                onClick={pay}
              >
                {saving ? 'Menyimpan…' : 'Simpan Transaksi'}
              </button>
            </div>

            {note && (
              <Notice type={note.type} className="mt-3">
                {note.text}
              </Notice>
            )}
          </div>

          <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11.5px] font-bold uppercase tracking-wider text-[#7a6659]">
                Shift Hari Ini
              </span>
              <Link to="/dashboard" className="text-[12px] font-semibold text-cara hover:underline">
                Detail →
              </Link>
            </div>
            {sum ? (
              <div className="text-[18px] font-bold text-esp">
                {sum.count} transaksi · {rupiah(sum.total)}
              </div>
            ) : (
              <div className="text-[13px] text-[#7a6659]">
                {sumErr ? `Gagal memuat rekap: ${sumErr}` : 'Memuat rekap…'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// HALAMAN KELOLA MENU (BARISTA & OWNER)

function Kelola({ user }) {
  const formKosong = {
    category_id: '',
    name: '',
    description: '',
    price: '',
    image_url: '',
    is_available: true,
    taste_profile: '',
    caffeine_level: '',
    temperature_type: '',
  };

  const [menu, setMenu] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [form, setForm] = useState(formKosong);
  const [editId, setEditId] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [removeDbPhoto, setRemoveDbPhoto] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalErr, setModalErr] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [filterCat, setFilterCat] = useState('Semua');

  const isOwner = user.role === 'owner';

  const load = useCallback(async () => {
    setLoading(true);
    const [menuRes, catRes] = await Promise.allSettled([
      api.get('/menu'),
      api.get('/categories'),
    ]);

    const errs = [];
    if (menuRes.status === 'fulfilled') {
      setMenu(Array.isArray(menuRes.value.data) ? menuRes.value.data : []);
    } else {
      errs.push(`Menu: ${errMsg(menuRes.reason)}`);
    }

    if (catRes.status === 'fulfilled') {
      setCats(Array.isArray(catRes.value.data) ? catRes.value.data : []);
    } else {
      errs.push(`Kategori: ${errMsg(catRes.reason)}`);
    }

    setLoadErr(errs.join(' · '));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  useEffect(() => {
    if (!selectedFile) {
      setFilePreview('');
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const ubahField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const tutupModal = () => {
    if (busy) return;
    setModalOpen(false);
    setModalErr('');
    setSelectedFile(null);
    setRemoveDbPhoto(false);
    setEditingItem(null);
    setEditId(null);
    setForm(formKosong);
  };

  const bukaTambah = () => {
    setEditId(null);
    setEditingItem(null);
    setSelectedFile(null);
    setRemoveDbPhoto(false);
    setModalErr('');
    setForm(formKosong);
    setModalOpen(true);
  };

  const bukaUbah = (item) => {
    setEditId(item.id);
    setEditingItem(item);
    setSelectedFile(null);
    setRemoveDbPhoto(false);
    setModalErr('');
    setForm({
      category_id: item.category_id,
      name: item.name,
      description: item.description || '',
      price: item.price ?? '',
      image_url: item.image_url || '',
      is_available: item.is_available,
      taste_profile: item.taste_profile || '',
      caffeine_level: item.caffeine_level || '',
      temperature_type: item.temperature_type || '',
    });
    setModalOpen(true);
  };

  const simpanMenu = async (e) => {
    e.preventDefault();
    if (busy) return;
    setModalErr('');

    const trimmedName = form.name.trim();
    if (trimmedName.length < 2) {
      setModalErr('Nama menu minimal 2 karakter.');
      return;
    }
    if (!Number(form.category_id)) {
      setModalErr('Pilih kategori menu terlebih dahulu.');
      return;
    }

    const parsedPrice = form.price === '' ? null : Number(form.price);
    if (parsedPrice !== null && (!Number.isInteger(parsedPrice) || parsedPrice < 0)) {
      setModalErr('Harga harus berupa angka bulat tidak negatif.');
      return;
    }

    const payload = {
      category_id: Number(form.category_id),
      name: trimmedName,
      description: form.description.trim(),
      price: parsedPrice,
      image_url: form.image_url.trim() || null,
      is_available: form.is_available,
      taste_profile: form.taste_profile || null,
      caffeine_level: form.caffeine_level ? Number(form.caffeine_level) : null,
      temperature_type: form.temperature_type || null,
    };

    setBusy(true);
    let savedId = editId;
    try {
      if (editId) {
        await api.put('/menu/' + editId, payload);
      } else {
        const res = await api.post('/menu', payload);
        savedId = res.data?.id;
      }
    } catch (err) {
      // Foto lama tetap aman karena belum disentuh
      setModalErr(errMsg(err));
      setBusy(false);
      return;
    }

    // Tahap foto dijalankan SETELAH data menu berhasil tersimpan
    let photoWarning = '';
    if (selectedFile && savedId) {
      try {
        await uploadPhoto(savedId, selectedFile);
      } catch (photoErr) {
        photoWarning = `Menu "${trimmedName}" tersimpan, namun foto gagal diunggah: ${errMsg(photoErr)}. Silakan unggah ulang lewat menu Foto Produk.`;
      }
    } else if (editId && removeDbPhoto && editingItem?.has_image) {
      try {
        await api.delete(`/menu/${editId}/image`);
      } catch (delErr) {
        photoWarning = `Perubahan menu "${trimmedName}" tersimpan, namun foto unggahan gagal dihapus: ${errMsg(delErr)}.`;
      }
    }

    if (photoWarning) {
      setNote({ type: 'err', text: photoWarning });
    } else {
      setNote({
        type: 'ok',
        text: editId
          ? `Menu "${trimmedName}" berhasil diperbarui.`
          : `Menu "${trimmedName}" ditambahkan.`,
      });
    }

    setBusy(false);
    setModalOpen(false);
    setModalErr('');
    setSelectedFile(null);
    setRemoveDbPhoto(false);
    setEditingItem(null);
    setEditId(null);
    setForm(formKosong);
    load();
  };

  const konfirmasiHapusMenu = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const r = await api.delete('/menu/' + deleteTarget.id);
      setNote({
        type: 'ok',
        text: r.data?.message || `Menu "${deleteTarget.name}" dihapus.`,
      });
      setDeleteTarget(null);
      load();
    } catch (err) {
      setNote({ type: 'err', text: errMsg(err) });
      setDeleteTarget(null);
    }
    setDeleting(false);
  };

  const filtered = menu
    .filter(
      (m) =>
        (filterCat === 'Semua' || m.category === filterCat) &&
        m.name.toLowerCase().includes(q.toLowerCase())
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }));

  const labelStyle = 'block text-[11.5px] font-semibold uppercase tracking-wider text-[#6b5a50]';

  const currentPreviewSrc = filePreview
    ? filePreview
    : removeDbPhoto
    ? ''
    : editingItem?.has_image
    ? imgSrc(editingItem)
    : form.image_url.trim();

  return (
    <div className="space-y-5">
      {loadErr && (
        <Notice
          type="err"
          action={
            <button type="button" className="btn ghost small" onClick={load} disabled={loading}>
              Coba Lagi
            </button>
          }
        >
          Gagal memuat data: {loadErr}
        </Notice>
      )}
      {note && <Notice type={note.type}>{note.text}</Notice>}

      <div className="bg-paper border border-line rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <SearchInput value={q} onChange={setQ} placeholder="Cari nama menu…" />
          </div>
          <button
            type="button"
            onClick={bukaTambah}
            className="btn pill py-2.5 px-5 text-[13.5px] whitespace-nowrap self-start sm:self-auto"
          >
            + Tambah Menu
          </button>
        </div>

        <div className="pt-3 border-t border-line">
          <CategoryScroller
            categories={['Semua', ...cats.map((c) => c.name)]}
            active={filterCat}
            onSelect={setFilterCat}
          />
        </div>
      </div>

      <div className="bg-paper border border-line rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-cream/80 border-b border-line text-[11px] font-bold uppercase tracking-wider text-[#6b5a50]">
                <th className="py-3.5 px-4">Produk</th>
                <th className="py-3.5 px-4">Kategori</th>
                <th className="py-3.5 px-4">Harga</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[14px]">
              {filtered.map((m) => (
                <tr key={m.id} className="hover:bg-cream/40 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-sand overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-[#8c7561] font-bold">
                        <SafeImage
                          src={imgSrc(m)}
                          alt={m.name}
                          className="w-full h-full object-cover"
                          fallback={<span>IMG</span>}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold text-ink">{m.name}</div>
                        {m.description && (
                          <div className="text-[12px] text-[#7a6659] truncate max-w-xs">
                            {m.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[#6b5a50] whitespace-nowrap">{m.category}</td>
                  <td className="py-3 px-4 font-semibold text-esp whitespace-nowrap">
                    {rupiah(m.price)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full ${
                        m.is_available && m.price != null
                          ? 'bg-[#3a7a46]/15 text-[#2d6337]'
                          : 'bg-sand text-[#7a6659]'
                      }`}
                    >
                      {m.is_available && m.price != null ? 'Tersedia' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      type="button"
                      onClick={() => bukaUbah(m)}
                      className="py-1.5 px-3 text-[12.5px]"
                    >
                      Ubah
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(m)}
                        className="btn ghost py-1.5 px-3 text-[12.5px]"
                      >
                        Hapus
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {loading && !menu.length && (
          <div className="p-8 text-center text-[#7a6659] text-[13.5px]">
            Memuat daftar menu…
          </div>
        )}

        {!loading && !filtered.length && !loadErr && (
          <div className="p-8 text-center text-[#7a6659] text-[13.5px]">
            Tidak ada menu yang sesuai dengan filter saat ini.
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#160f0c]/60 backdrop-blur-xs"
          onClick={tutupModal}
        >
          <div
            className="bg-paper border border-line rounded-2xl shadow-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-line">
              <div>
                <small className="section-kicker">{editId ? 'EDIT DATA PRODUK' : 'PRODUK BARU'}</small>
                <h2 className="m-0 text-[20px]">{editId ? 'Ubah Menu' : 'Tambah Menu Baru'}</h2>
              </div>
              <button
                type="button"
                onClick={tutupModal}
                disabled={busy}
                className="w-8 h-8 p-0 flex items-center justify-center rounded-full bg-cream border border-line text-[#6b5a50] hover:text-esp hover:bg-sand transition-colors shrink-0"
                aria-label="Tutup dialog"
              >
                ✕
              </button>
            </div>

            {modalErr && (
              <Notice type="err" className="mb-4">
                {modalErr}
              </Notice>
            )}

            <form onSubmit={simpanMenu} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className={labelStyle}>Nama Menu *</label>
                  <input
                    required
                    minLength={2}
                    className="w-full"
                    value={form.name}
                    onChange={(e) => ubahField('name', e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelStyle}>Kategori *</label>
                  <select
                    required
                    className="w-full"
                    value={form.category_id}
                    onChange={(e) => ubahField('category_id', e.target.value)}
                  >
                    <option value="">Pilih kategori…</option>
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelStyle}>Harga (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="w-full"
                    value={form.price}
                    onChange={(e) => ubahField('price', e.target.value)}
                    placeholder="Kosongkan jika belum ada"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelStyle}>Profil Rasa</label>
                  <select
                    className="w-full"
                    value={form.taste_profile}
                    onChange={(e) => ubahField('taste_profile', e.target.value)}
                  >
                    <option value="">—</option>
                    <option value="sweet">Manis</option>
                    <option value="balanced">Seimbang</option>
                    <option value="bitter">Pahit</option>
                    <option value="sour">Asam</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelStyle}>Kadar Kafein</label>
                  <select
                    className="w-full"
                    value={form.caffeine_level}
                    onChange={(e) => ubahField('caffeine_level', e.target.value)}
                  >
                    <option value="">—</option>
                    <option value="1">Rendah</option>
                    <option value="2">Sedang</option>
                    <option value="3">Tinggi</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className={labelStyle}>Suhu Penyajian</label>
                  <select
                    className="w-full"
                    value={form.temperature_type}
                    onChange={(e) => ubahField('temperature_type', e.target.value)}
                  >
                    <option value="">—</option>
                    <option value="hot">Panas</option>
                    <option value="iced">Es</option>
                    <option value="both">Keduanya</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className={labelStyle}>Deskripsi Singkat</label>
                <input
                  type="text"
                  className="w-full"
                  value={form.description}
                  onChange={(e) => ubahField('description', e.target.value)}
                  placeholder="Contoh: Perpaduan espresso hangat dengan es krim vanila lembut"
                />
              </div>

              <div className="rounded-xl bg-cream/60 border border-line p-3.5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-lg bg-sand border border-line overflow-hidden shrink-0 flex items-center justify-center text-[10px] text-[#7a6659] text-center px-1">
                    <SafeImage
                      src={currentPreviewSrc}
                      alt="Pratinjau foto"
                      className="w-full h-full object-cover"
                      fallback={<span>{removeDbPhoto ? 'Akan dihapus' : 'No img'}</span>}
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <label className={labelStyle}>Unggah Foto (Opsional)</label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="w-full text-[12.5px] bg-paper"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setSelectedFile(f);
                        if (f) setRemoveDbPhoto(false);
                      }}
                    />
                    <span className="block text-[11.5px] text-[#7a6659]">
                      JPG, PNG, atau WebP (maks 2 MB). Foto disimpan langsung di database dan tidak hilang saat harga diubah.
                    </span>
                  </div>
                </div>

                {editId && editingItem?.has_image && !selectedFile && (
                  <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#b42318] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={removeDbPhoto}
                      onChange={(e) => setRemoveDbPhoto(e.target.checked)}
                    />
                    <span>Hapus foto unggahan database saat menyimpan</span>
                  </label>
                )}

                <div className="flex flex-col gap-1 pt-2 border-t border-line/70">
                  <label className={labelStyle}>Atau URL / Path Foto (Opsional)</label>
                  <input
                    type="text"
                    className="w-full"
                    value={form.image_url}
                    onChange={(e) => ubahField('image_url', e.target.value)}
                    placeholder="https://... atau /menu/nama-foto.jpg"
                  />
                  {editId && editingItem?.has_image && !removeDbPhoto && !selectedFile && (
                    <span className="text-[11px] text-[#7a6659]">
                      Selama foto unggahan database masih ada, foto itulah yang ditampilkan di katalog.
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-1">
                <label className="inline-flex items-center gap-2 text-[13.5px] font-medium text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) => ubahField('is_available', e.target.checked)}
                  />
                  <span>Menu tersedia untuk dijual</span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-line">
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={tutupModal}
                >
                  Batal
                </button>
                <button type="submit" className="btn" disabled={busy}>
                  {busy ? 'Menyimpan…' : editId ? 'Simpan Perubahan' : 'Simpan Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Permanen Menu?"
        message={
          deleteTarget && (
            <>
              Menu <strong className="text-esp">"{deleteTarget.name}"</strong> akan dihapus permanen dari daftar dan tidak dapat dikembalikan.
            </>
          )
        }
        confirmText="Ya, Hapus"
        busy={deleting}
        onConfirm={konfirmasiHapusMenu}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// HALAMAN GALERI FOTO PRODUK (BARISTA & OWNER)

function FotoProdukPage() {
  const [menu, setMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [note, setNote] = useState(null);
  const [editingItem, setEditingItem] = useState(null);
  const [photoMode, setPhotoMode] = useState('upload');
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [modalErr, setModalErr] = useState('');
  const [deletePhotoTarget, setDeletePhotoTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/menu');
      setMenu(Array.isArray(r.data) ? r.data : []);
      setLoadErr('');
    } catch (err) {
      setLoadErr(errMsg(err));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selectedFile) {
      setFilePreview('');
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const bukaModalFoto = (item) => {
    setEditingItem(item);
    setPhotoMode(!item.has_image && item.image_url ? 'url' : 'upload');
    setSelectedFile(null);
    setUrlInput(item.image_url || '');
    setModalErr('');
    setNote(null);
  };

  const tutupModalFoto = () => {
    if (busy) return;
    setEditingItem(null);
    setSelectedFile(null);
    setModalErr('');
  };

  const buatPayloadMenu = (item, newImageUrl) => ({
    category_id: item.category_id,
    name: item.name,
    description: item.description || '',
    price: item.price ?? null,
    image_url: newImageUrl,
    is_available: item.is_available,
    taste_profile: item.taste_profile || null,
    caffeine_level: item.caffeine_level || null,
    temperature_type: item.temperature_type || null,
  });

  const simpanFoto = async (e) => {
    e.preventDefault();
    if (!editingItem || busy) return;
    setModalErr('');
    setBusy(true);

    if (photoMode === 'upload') {
      if (!selectedFile) {
        setModalErr('Pilih berkas foto (JPG, PNG, atau WebP) terlebih dahulu.');
        setBusy(false);
        return;
      }
      try {
        await uploadPhoto(editingItem.id, selectedFile);
        setNote({
          type: 'ok',
          text: `Foto "${editingItem.name}" berhasil diunggah ke database.`,
        });
        setEditingItem(null);
        setSelectedFile(null);
        load();
      } catch (err) {
        setModalErr(errMsg(err));
      }
      setBusy(false);
      return;
    }

    // Mode URL / Path
    const cleanUrl = urlInput.trim();
    if (!cleanUrl) {
      setModalErr('Masukkan URL atau path foto. Untuk melepas foto yang ada, gunakan tombol Hapus Foto.');
      setBusy(false);
      return;
    }

    try {
      // Simpan URL dulu; foto lama di DB baru dihapus setelah PUT berhasil
      await api.put('/menu/' + editingItem.id, buatPayloadMenu(editingItem, cleanUrl));
    } catch (err) {
      setModalErr(errMsg(err));
      setBusy(false);
      return;
    }

    let warning = '';
    if (editingItem.has_image) {
      try {
        await api.delete(`/menu/${editingItem.id}/image`);
      } catch (delErr) {
        warning = `URL foto tersimpan, namun foto unggahan lama gagal dilepas: ${errMsg(delErr)}.`;
      }
    }

    setNote(
      warning
        ? { type: 'err', text: warning }
        : { type: 'ok', text: `Foto "${editingItem.name}" berhasil diperbarui.` }
    );
    setEditingItem(null);
    setSelectedFile(null);
    setBusy(false);
    load();
  };

  const konfirmasiHapusFoto = async () => {
    if (!deletePhotoTarget || busy) return;
    setBusy(true);
    const target = deletePhotoTarget;
    let urlCleared = !target.image_url;

    try {
      if (target.image_url) {
        await api.put('/menu/' + target.id, buatPayloadMenu(target, null));
        urlCleared = true;
      }
      if (target.has_image) {
        await api.delete(`/menu/${target.id}/image`);
      }
      setNote({ type: 'ok', text: `Foto "${target.name}" berhasil dihapus.` });
      setDeletePhotoTarget(null);
      load();
    } catch (err) {
      const prefix =
        target.image_url && urlCleared
          ? 'URL foto sudah dilepas, namun foto unggahan database gagal dihapus: '
          : 'Gagal menghapus foto: ';
      setNote({ type: 'err', text: prefix + errMsg(err) });
      setDeletePhotoTarget(null);
      load();
    }
    setBusy(false);
  };

  const list = menu
    .filter((m) => {
      const punyaFoto = Boolean(imgSrc(m));
      if (filter === 'with' && !punyaFoto) return false;
      if (filter === 'without' && punyaFoto) return false;
      return m.name.toLowerCase().includes(q.toLowerCase());
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'id', { sensitivity: 'base' }));

  const modalPreviewSrc =
    photoMode === 'upload'
      ? filePreview || imgSrc(editingItem)
      : urlInput.trim();

  return (
    <div className="space-y-5">
      {loadErr && (
        <Notice
          type="err"
          action={
            <button type="button" className="btn ghost small" onClick={load} disabled={loading}>
              Coba Lagi
            </button>
          }
        >
          Gagal memuat daftar produk: {loadErr}
        </Notice>
      )}
      {note && <Notice type={note.type}>{note.text}</Notice>}

      <div className="bg-paper border border-line rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3 flex-wrap">
        <div className="chips">
          <button type="button" className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>
            Semua ({menu.length})
          </button>
          <button type="button" className={filter === 'with' ? 'on' : ''} onClick={() => setFilter('with')}>
            Sudah Ada Foto ({menu.filter((m) => Boolean(imgSrc(m))).length})
          </button>
          <button type="button" className={filter === 'without' ? 'on' : ''} onClick={() => setFilter('without')}>
            Belum Ada Foto ({menu.filter((m) => !imgSrc(m)).length})
          </button>
        </div>

        <div className="w-full sm:w-64">
          <SearchInput value={q} onChange={setQ} placeholder="Cari nama menu…" />
        </div>
      </div>

      {loading && !menu.length ? (
        <div className="bg-paper border border-line rounded-2xl p-8 text-center text-[#7a6659] text-[13.5px]">
          Memuat katalog foto produk…
        </div>
      ) : (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {list.map((m) => {
            const src = imgSrc(m);
            return (
              <div
                key={m.id}
                className="bg-paper border border-line rounded-2xl overflow-hidden shadow-xs flex flex-col"
              >
                <div className="relative aspect-square bg-sand flex items-center justify-center overflow-hidden">
                  <SafeImage
                    src={src}
                    alt={m.name}
                    className="w-full h-full object-cover"
                    fallback={
                      <span className="text-[11px] font-bold uppercase tracking-widest text-[#8c7561]">
                        Belum Ada Foto
                      </span>
                    }
                  />
                  {src && (
                    <span className="absolute top-2.5 right-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#160f0c]/75 text-paper">
                      {m.has_image ? 'Database' : 'URL'}
                    </span>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-cara">
                      {m.category}
                    </div>
                    <div className="font-semibold text-ink text-[15px] truncate">{m.name}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="btn small flex-1 text-center"
                      onClick={() => bukaModalFoto(m)}
                    >
                      {src ? 'Ubah Foto' : 'Tambah Foto'}
                    </button>
                    {src && (
                      <button
                        type="button"
                        disabled={busy}
                        className="btn ghost small"
                        onClick={() => setDeletePhotoTarget(m)}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && !list.length && !loadErr && (
        <div className="bg-paper border border-line rounded-2xl p-8 text-center text-[#7a6659] text-[13.5px]">
          Tidak ada produk yang sesuai dengan filter atau pencarian saat ini.
        </div>
      )}

      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#160f0c]/60 backdrop-blur-xs"
          onClick={tutupModalFoto}
        >
          <div
            className="bg-paper border border-line rounded-2xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-line">
              <div className="min-w-0 pr-2">
                <small className="section-kicker">{editingItem.category}</small>
                <h2 className="m-0 text-[20px] truncate">{editingItem.name}</h2>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={tutupModalFoto}
                className="w-8 h-8 p-0 flex items-center justify-center rounded-full bg-cream border border-line text-[#6b5a50] hover:text-esp hover:bg-sand transition-colors shrink-0"
                aria-label="Tutup dialog"
              >
                ✕
              </button>
            </div>

            {modalErr && (
              <Notice type="err" className="mb-4">
                {modalErr}
              </Notice>
            )}

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-cream border border-line mb-4">
              <button
                type="button"
                onClick={() => {
                  setPhotoMode('upload');
                  setModalErr('');
                }}
                className={`py-1.5 px-3 text-[12.5px] font-semibold rounded-lg border-transparent ${
                  photoMode === 'upload'
                    ? 'bg-esp text-cream'
                    : 'bg-transparent text-esp hover:bg-sand'
                }`}
              >
                Unggah Foto
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhotoMode('url');
                  setModalErr('');
                }}
                className={`py-1.5 px-3 text-[12.5px] font-semibold rounded-lg border-transparent ${
                  photoMode === 'url'
                    ? 'bg-esp text-cream'
                    : 'bg-transparent text-esp hover:bg-sand'
                }`}
              >
                URL / Path
              </button>
            </div>

            <form onSubmit={simpanFoto} className="space-y-4">
              <div className="w-full h-44 rounded-xl bg-sand border border-line overflow-hidden flex items-center justify-center">
                <SafeImage
                  src={modalPreviewSrc}
                  alt="Pratinjau foto"
                  className="w-full h-full object-cover"
                  fallback={
                    <span className="text-[12px] text-[#7a6659] px-4 text-center">
                      {photoMode === 'url' && urlInput.trim()
                        ? 'Gambar tidak ditemukan. Pastikan URL valid atau diawali /menu/…'
                        : 'Pratinjau foto akan tampil di sini'}
                    </span>
                  }
                />
              </div>

              {photoMode === 'upload' ? (
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-[#6b5a50]">
                    Pilih File Gambar *
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="w-full text-[13px]"
                    onChange={(e) => {
                      setSelectedFile(e.target.files?.[0] || null);
                      setModalErr('');
                    }}
                  />
                  <p className="text-[12px] text-[#7a6659] m-0 leading-relaxed">
                    Format JPG, PNG, atau WebP (maks 2 MB). Foto dikecilkan otomatis dan disimpan langsung di database—bisa langsung dipakai dari laptop maupun kamera ponsel.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-[#6b5a50]">
                    URL / Path Foto *
                  </label>
                  <input
                    type="text"
                    autoFocus
                    className="w-full"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value);
                      setModalErr('');
                    }}
                    placeholder="https://... atau /menu/kopi-susu.jpg"
                  />
                  <p className="text-[12px] text-[#7a6659] m-0 leading-relaxed">
                    Gunakan alamat URL gambar publik atau path file di folder <code className="bg-cream px-1.5 py-0.5 rounded border border-line">public/menu/</code>.
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-line">
                <button
                  type="button"
                  className="btn ghost"
                  disabled={busy}
                  onClick={tutupModalFoto}
                >
                  Batal
                </button>
                <button type="submit" className="btn" disabled={busy}>
                  {busy
                    ? photoMode === 'upload'
                      ? 'Mengunggah…'
                      : 'Menyimpan…'
                    : photoMode === 'upload'
                    ? 'Unggah & Simpan'
                    : 'Simpan URL'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deletePhotoTarget)}
        title="Hapus Foto Produk?"
        message={
          deletePhotoTarget && (
            <>
              Foto tampilan untuk menu <strong className="text-esp">"{deletePhotoTarget.name}"</strong> akan dilepas dari katalog. Kamu bisa menambahkannya kembali kapan saja.
            </>
          )
        }
        confirmText="Ya, Hapus"
        busy={busy}
        onConfirm={konfirmasiHapusFoto}
        onCancel={() => setDeletePhotoTarget(null)}
      />
    </div>
  );
}

// HALAMAN KELOLA AKUN STAF (KHUSUS OWNER)

function StafPage({ currentUser }) {
  const [us, setUs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState('');
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'kasir' });
  const [busy, setBusy] = useState(false);
  const [deleteUserTarget, setDeleteUserTarget] = useState(null);
  const [deletingUser, setDeletingUser] = useState(false);
  const [note, setNote] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/users');
      setUs(Array.isArray(r.data) ? r.data : []);
      setLoadErr('');
    } catch (x) {
      setLoadErr(errMsg(x));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (e) => {
    e.preventDefault();
    if (busy) return;
    setNote(null);

    if (f.name.trim().length < 2) {
      setNote({ type: 'err', text: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (f.password.length < 8) {
      setNote({ type: 'err', text: 'Kata sandi minimal 8 karakter.' });
      return;
    }

    setBusy(true);
    try {
      await api.post('/users', {
        ...f,
        name: f.name.trim(),
        email: f.email.trim(),
      });
      setNote({ type: 'ok', text: `Akun staf "${f.name.trim()}" ditambahkan.` });
      setF({ name: '', email: '', password: '', role: 'kasir' });
      load();
    } catch (x) {
      setNote({ type: 'err', text: errMsg(x) });
    }
    setBusy(false);
  };

  const konfirmasiHapusStaf = async () => {
    if (!deleteUserTarget || deletingUser) return;
    setDeletingUser(true);
    try {
      await api.delete('/users/' + deleteUserTarget.id);
      setNote({ type: 'ok', text: `Akun ${deleteUserTarget.name} dihapus.` });
      setDeleteUserTarget(null);
      load();
    } catch (x) {
      setNote({ type: 'err', text: errMsg(x) });
      setDeleteUserTarget(null);
    }
    setDeletingUser(false);
  };

  const labelStyle = 'block text-[11.5px] font-semibold uppercase tracking-wider text-[#6b5a50]';

  return (
    <div className="space-y-4">
      {loadErr && (
        <Notice
          type="err"
          action={
            <button type="button" className="btn ghost small" onClick={load} disabled={loading}>
              Coba Lagi
            </button>
          }
        >
          Gagal memuat daftar akun staf: {loadErr}
        </Notice>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs">
          <small className="section-kicker">TAMBAH PENGGUNA</small>
          <h2 className="m-0 text-[19px] mb-4">Buat Akun Staf</h2>

          <form onSubmit={add} className="space-y-3.5">
            <div className="flex flex-col gap-1">
              <label className={labelStyle}>Nama Lengkap</label>
              <input
                required
                minLength={2}
                className="w-full"
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelStyle}>Email Login</label>
              <input
                type="email"
                required
                className="w-full"
                value={f.email}
                onChange={(e) => setF({ ...f, email: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelStyle}>Kata Sandi</label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Minimal 8 karakter"
                className="w-full"
                value={f.password}
                onChange={(e) => setF({ ...f, password: e.target.value })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className={labelStyle}>Jabatan / Peran</label>
              <select className="w-full" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                <option value="kasir">Kasir</option>
                <option value="barista">Barista</option>
                <option value="owner">Owner</option>
              </select>
            </div>
            <button type="submit" className="btn w-full mt-2" disabled={busy}>
              {busy ? 'Menambahkan…' : '+ Tambah Akun'}
            </button>
          </form>

          {note && (
            <Notice type={note.type} className="mt-4">
              {note.text}
            </Notice>
          )}
        </div>

        <div className="lg:col-span-2 bg-paper border border-line rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-line flex items-center justify-between">
            <h2 className="m-0 text-[18px]">Daftar Tim Terdaftar</h2>
            <span className="text-[12.5px] text-[#7a6659]">{us.length} akun</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-cream/80 border-b border-line text-[11px] font-bold uppercase tracking-wider text-[#6b5a50]">
                  <th className="py-3 px-4">Nama</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Peran</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[14px]">
                {us.map((u) => {
                  const isSelf =
                    (currentUser?.id != null && u.id === currentUser.id) ||
                    (Boolean(currentUser?.email) && u.email === currentUser.email);
                  return (
                    <tr key={u.id} className="hover:bg-cream/40">
                      <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap">{u.name}</td>
                      <td className="py-3 px-4 text-[#6b5a50]">{u.email}</td>
                      <td className="py-3 px-4">
                        <span className="uppercase text-[11px] font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-cara/15 text-esp">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isSelf ? (
                          <span className="text-[12px] text-[#8c7561] italic">Akun aktif</span>
                        ) : (
                          <button
                            type="button"
                            className="btn ghost py-1 px-3 text-[12.5px]"
                            onClick={() => setDeleteUserTarget(u)}
                          >
                            Hapus
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {loading && !us.length && (
            <div className="p-8 text-center text-[#7a6659] text-[13.5px]">
              Memuat daftar staf…
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(deleteUserTarget)}
        title="Hapus Akun Staf?"
        message={
          deleteUserTarget && (
            <>
              Akun milik <strong className="text-esp">{deleteUserTarget.name}</strong> ({deleteUserTarget.email}) akan dihapus dan tidak lagi bisa masuk ke sistem.
            </>
          )
        }
        confirmText="Ya, Hapus"
        busy={deletingUser}
        onConfirm={konfirmasiHapusStaf}
        onCancel={() => setDeleteUserTarget(null)}
      />
    </div>
  );
}

// HALAMAN LOGIN STAF

function LoginPage({ user, onLogin, sessionNotice, onClearSessionNotice }) {
  const [cred, setCred] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (user) {
    const defaultDest = user.role === 'kasir' ? '/kasir' : '/dashboard';
    const from =
      typeof location.state?.from === 'string' && location.state.from.startsWith('/')
        ? location.state.from
        : defaultDest;
    return <Navigate to={from} replace />;
  }

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr('');
    onClearSessionNotice?.();
    try {
      const r = (await api.post('/auth/login', cred)).data;
      onLogin(r);
      const defaultDest = r.user.role === 'kasir' ? '/kasir' : '/dashboard';
      const from =
        typeof location.state?.from === 'string' && location.state.from.startsWith('/')
          ? location.state.from
          : defaultDest;
      navigate(from, { replace: true });
    } catch (x) {
      setErr(errMsg(x));
    }
    setBusy(false);
  };

  return (
    <section className="wrap narrow">
      <div className="bg-paper border border-line rounded-2xl p-6 sm:p-7 shadow-xs">
        <small className="section-kicker">AREA OPERASIONAL</small>
        <h1 className="mt-1">Masuk Staf</h1>
        <p className="text-[13.5px] text-[#6b5a50] mt-1">
          Khusus untuk <strong>Kasir</strong>, <strong>Barista</strong>, dan <strong>Owner</strong> Coffee Stand.
        </p>

        {sessionNotice && (
          <Notice type="warn" className="mt-3">
            {sessionNotice}
          </Notice>
        )}

        <form className="form col" onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              required
              placeholder="nama@coffeestand.id"
              value={cred.email}
              onChange={(e) => setCred({ ...cred, email: e.target.value })}
            />
          </label>
          <label>
            Kata Sandi
            <input
              type="password"
              required
              placeholder="••••••••"
              value={cred.password}
              onChange={(e) => setCred({ ...cred, password: e.target.value })}
            />
          </label>
          <button className="btn mt-1 w-full justify-center" disabled={busy}>
            {busy ? 'Memeriksa akun…' : 'Masuk ke Panel'}
          </button>
        </form>

        {err && <Notice type="err" className="mb-3">{err}</Notice>}

        <p className="text-[12.5px] text-[#7a6659] mb-0 pt-3 border-t border-line">
          Pelanggan tidak perlu login untuk melihat menu atau mencatat pesanan sebelum ke toko.
        </p>
      </div>
    </section>
  );
}

// HALAMAN CATATAN PESANAN PELANGGAN

function KeranjangPelanggan({ cart, setCart, add }) {
  const [copyStatus, setCopyStatus] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const totalItem = cart.reduce((a, b) => a + b.qty, 0);
  const totalHarga = cart.reduce((a, b) => a + b.qty * (b.price || 0), 0);

  const setStatusTemp = (status) => {
    setCopyStatus(status);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopyStatus(''), 2500);
  };

  const salinPesanan = async () => {
    const baris = cart.map((c) => `- ${c.qty}x ${c.name} (${rupiah(c.qty * (c.price || 0))})`);
    const teks = [
      'Catatan Pesanan Coffee Stand:',
      ...baris,
      `Estimasi Total: ${rupiah(totalHarga)}`,
    ].join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(teks);
        setStatusTemp('ok');
        return;
      }
      throw new Error('Clipboard API tidak tersedia');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = teks;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        setStatusTemp(ok ? 'ok' : 'err');
      } catch {
        setStatusTemp('err');
      }
    }
  };

  return (
    <section className="wrap max-w-[680px]">
      <div>
        <small className="section-kicker">CATATAN PESANANMU</small>
        <h1 className="m-0 mt-1">Daftar Pilihan Minuman</h1>
        <p className="text-[#6b5a50] mt-2.5 mb-0 leading-relaxed max-w-[60ch]">
          Halaman ini berfungsi sebagai catatan agar kamu tidak lupa dengan minuman yang ingin dipesan. Saat tiba di lokasi, cukup tunjukkan daftar ini atau sebutkan langsung ke barista untuk melanjutkan proses pembayaran.
        </p>
      </div>

      <div className="bg-paper border border-line rounded-2xl p-5 sm:p-7 mt-6 shadow-xs">
        {!cart.length ? (
          <div className="py-6 text-center">
            <p className="mt-0 mb-5 text-[#6b5a50]">
              Belum ada minuman di daftar catatan pesananmu.
            </p>
            <div className="flex justify-center gap-3 flex-wrap">
              <Link to="/menu" className="btn pill">
                Pilih dari Menu
              </Link>
              <Link to="/recommendation" className="btn ghost pill">
                Cari Rekomendasi
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="divide-y divide-line -mt-3">
              {cart.map((c) => (
                <div
                  className="py-4 flex flex-col min-[460px]:flex-row min-[460px]:items-center justify-between gap-3 sm:gap-4"
                  key={c.id}
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-esp text-[16px] leading-snug">
                      {c.name}
                    </div>
                    <div className="text-[13px] text-[#7a6659] mt-0.5">
                      {rupiah(c.price)} / gelas
                    </div>
                  </div>

                  <div className="flex items-center justify-between min-[460px]:justify-end gap-4 shrink-0">
                    <div className="inline-flex items-center gap-1.5 bg-cream border border-line rounded-xl px-1.5 py-1">
                      <button
                        type="button"
                        className="py-0.5 px-2.5 text-[14px]"
                        onClick={() =>
                          setCart(
                            cart
                              .map((x) => (x.id === c.id ? { ...x, qty: x.qty - 1 } : x))
                              .filter((x) => x.qty > 0)
                          )
                        }
                      >
                        −
                      </button>
                      <span className="min-w-[24px] text-center font-bold text-esp text-[14px]">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        className="py-0.5 px-2.5 text-[14px]"
                        onClick={() => add(c)}
                      >
                        +
                      </button>
                    </div>

                    <b className="min-w-[96px] text-right text-esp text-[15px]">
                      {rupiah(c.qty * (c.price || 0))}
                    </b>
                  </div>
                </div>
              ))}
            </div>

            {copyStatus === 'err' && (
              <Notice type="err" className="mt-4">
                Browser tidak mengizinkan penyalinan otomatis. Tunjukkan layar ini langsung ke barista.
              </Notice>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-5 mt-2 border-t border-line">
              <div>
                <span className="text-[12.5px] text-[#7a6659] block">
                  Estimasi Total ({totalItem} gelas)
                </span>
                <strong className="text-[24px] font-bold text-esp tracking-tight">
                  {rupiah(totalHarga)}
                </strong>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  className="btn ghost flex-1 sm:flex-initial justify-center"
                  onClick={salinPesanan}
                >
                  {copyStatus === 'ok' ? 'Tersalin!' : 'Salin Daftar'}
                </button>
                <button
                  type="button"
                  className="btn flex-1 sm:flex-initial justify-center"
                  onClick={() => setCart([])}
                >
                  Selesai &amp; Hapus
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

// KOMPONEN KARTU & HALAMAN DEPAN (HOME, MENU, REKOMENDASI, PANDUAN)

function Card({ m, add, readOnly = false }) {
  const off = !m.is_available || m.price == null;

  return (
    <article className="card shadow-xs hover:shadow-md transition-shadow flex flex-col">
      <div className="ph">
        <SafeImage
          src={imgSrc(m)}
          alt={m.name}
          fallback={<span>{m.category || 'Menu'}</span>}
        />
      </div>
      {m.category && <small>{m.category}</small>}
      <h3 className="text-[17px] font-bold text-esp leading-snug">{m.name}</h3>
      {m.description && <p>{m.description}</p>}
      {m.explanation && <p className="why">{m.explanation}</p>}

      {readOnly ? (
        <div className="mt-auto pt-2.5 border-t border-line flex items-center justify-between text-[13.5px]">
          <span className="text-[#7a6659]">Harga</span>
          <strong className={off ? 'text-[#8c7561] font-medium' : 'text-esp font-bold'}>
            {off ? 'Belum tersedia' : rupiah(m.price)}
          </strong>
        </div>
      ) : (
        <button disabled={off} onClick={() => add(m)}>
          {off ? 'Belum tersedia' : rupiah(m.price)}
        </button>
      )}

      {m.match_percent != null && <em>{m.match_percent}% cocok</em>}
    </article>
  );
}

function SignatureCard({ m, add, readOnly = false }) {
  const off = !m.is_available || m.price == null;

  return (
    <article className="bg-paper border border-line rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-cara/60 transition-all flex flex-col min-[460px]:flex-row">
      <div className="h-44 min-[460px]:h-auto min-[460px]:w-36 sm:w-44 bg-sand shrink-0 overflow-hidden flex items-center justify-center">
        <SafeImage
          src={imgSrc(m)}
          alt={m.name}
          className="w-full h-full object-cover"
          fallback={
            <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#8c7561] px-3 text-center">
              {m.category}
            </span>
          }
        />
      </div>

      <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col justify-between gap-3">
        <div>
          <span className="inline-block text-[10px] font-bold uppercase tracking-[0.14em] px-2.5 py-0.5 rounded-full bg-cream border border-line text-cara">
            {m.category}
          </span>
          <h3 className="mt-2 mb-0 text-[18px] sm:text-[19px] font-bold text-esp leading-snug">
            {m.name}
          </h3>
          {m.description && (
            <p className="mt-1 mb-0 text-[13px] text-[#6b5a50] leading-relaxed line-clamp-2">
              {m.description}
            </p>
          )}
        </div>

        <div className="pt-2.5 border-t border-line/70 flex items-center justify-between gap-3">
          <strong className="text-[15.5px] font-bold text-esp">
            {off ? 'Belum tersedia' : rupiah(m.price)}
          </strong>
          {readOnly ? (
            <span className="text-[12px] font-medium px-3 py-1 rounded-full bg-cream border border-line text-[#6b5a50]">
              {off ? 'Nonaktif' : 'Tersedia'}
            </span>
          ) : (
            <button
              type="button"
              disabled={off}
              onClick={() => add(m)}
              className="btn small pill"
            >
              {off ? 'Belum tersedia' : '+ Tambah'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function SearchInput({ value, onChange, placeholder = 'Cari minuman…' }) {
  return (
    <div className="search-box w-full">
      <svg
        className="search-icon"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          className="search-clear"
          aria-label="Hapus pencarian"
          onClick={() => onChange('')}
        >
          ×
        </button>
      )}
    </div>
  );
}

function PreferenceSelect({ label, value, onChange, opts }) {
  return (
    <label className="flex flex-col gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#6b5a50]">
      {label}
      <select className="w-full" value={value} onChange={(e) => onChange(e.target.value)}>
        {opts.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

function useMenu() {
  const [menu, setMenu] = useState(null);
  const [err, setErr] = useState('');

  const reload = useCallback(() => {
    setErr('');
    setMenu(null);
    api
      .get('/menu')
      .then((r) => setMenu(Array.isArray(r.data) ? r.data : []))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { menu, err, reload };
}

function Home({ add, readOnly = false }) {
  const { menu, err, reload } = useMenu();
  const [cat, setCat] = useState('Semua');
  const [q, setQ] = useState('');
  const [cs, setCs] = useState([]);
  const location = useLocation();

  useEffect(() => {
    api
      .get('/categories')
      .then((r) => {
        if (Array.isArray(r.data)) setCs(r.data.map((c) => c.name));
      })
      .catch(() => {
        // Fallback kategori akan diambil dari daftar menu jika /categories gagal
      });
  }, []);

  useEffect(() => {
    if (location.hash === '#menu') {
      const t = setTimeout(() => {
        document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return () => clearTimeout(t);
    }
  }, [location]);

  const fallbackCats = Array.isArray(menu)
    ? [...new Set(menu.map((m) => m.category).filter(Boolean))]
    : [];
  const cats = ['Semua', ...(cs.length ? cs : fallbackCats)];

  const sig = Array.isArray(menu) ? menu.filter((m) => m.category === 'Our Signature') : [];
  const sigPreview = sig.slice(0, 4);

  const filteredList = Array.isArray(menu)
    ? menu.filter(
        (m) => (cat === 'Semua' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase())
      )
    : [];
  const previewList = filteredList.slice(0, 8);

  const scrollKeMenu = (e) => {
    e.preventDefault();
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth' });
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cfg.address)}`;

  return (
    <>
      <section className="hero">
        <div className="hero-bg">
          <img src="/hero-coffee.jpg" alt="Kopi Coffee Stand" />
        </div>

        <div className="hero-inner">
          <div className="hero-text">
            <span className="hero-badge">COFFEE STAND · TENGGARONG</span>
            <h1>
              Ngopi santai, obrolan <em>makin mengalir.</em>
            </h1>
            <p>
              Kopi dan minuman buatan tangan buat nemenin nugas, kerja, atau
              sekadar duduk santai di Jalan Jenderal Sudirman. Pilih rasa yang
              paling pas sama mood kamu hari ini.
            </p>

            <div className="hero-actions">
              <a href="#menu" className="btn pill" onClick={scrollKeMenu}>
                Lihat Menu
              </a>
              <Link className="btn ghost pill" to="/recommendation">
                Rekomendasi
              </Link>
            </div>

            <div className="hero-highlights">
              <div>
                <strong>Racikan Segar</strong>
                <span>Diseduh pas kamu pesan</span>
              </div>
              <div>
                <strong>Sesuai Mood</strong>
                <span>Kopi &amp; non-kopi lengkap</span>
              </div>
              <div>
                <strong>Jend. Sudirman</strong>
                <span>No. 16, Tenggarong</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sig-section">
        <div className="wrap">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <small className="section-kicker block text-[11px] font-bold uppercase tracking-[0.18em] text-cara mb-1.5">
                RACIKAN KHAS KAMI
              </small>
              <h2 className="m-0 font-bold text-esp" style={sectionHeadingStyle}>
                Our Signature
              </h2>
            </div>

            {menu && sig.length > 4 && (
              <span className="text-[12.5px] text-[#7a6659]">
                Menampilkan {sigPreview.length} dari {sig.length} signature
              </span>
            )}
          </div>

          {err ? (
            <Notice
              type="err"
              action={
                <button type="button" className="btn ghost small" onClick={reload}>
                  Coba Lagi
                </button>
              }
            >
              Gagal memuat menu signature. {err}
            </Notice>
          ) : !menu ? (
            <p className="text-[#7a6659]">Memuat menu signature…</p>
          ) : sigPreview.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {sigPreview.map((m) => (
                  <SignatureCard key={m.id} m={m} add={add} readOnly={readOnly} />
                ))}
              </div>

              {sig.length > 4 && (
                <div className="mt-7 flex justify-center">
                  <Link
                    to="/menu"
                    state={{ initialCat: 'Our Signature', initialQuery: '' }}
                    className="btn ghost pill px-6"
                  >
                    Lihat Semua Our Signature ({sig.length}) →
                  </Link>
                </div>
              )}
            </>
          ) : (
            <p className="text-[#7a6659]">Racikan signature segera hadir.</p>
          )}
        </div>
      </section>

      <section id="menu" className="wrap menu-section">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
          <div>
            <small className="section-kicker block text-[11px] font-bold uppercase tracking-[0.18em] text-cara mb-1.5">
              PILIHAN MINUMAN
            </small>
            <h2 className="m-0 font-bold text-esp" style={sectionHeadingStyle}>
              Menu Kami
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 w-full md:w-auto">
            {menu && (
              <span className="text-[12.5px] text-[#7a6659] whitespace-nowrap">
                Menampilkan {previewList.length} dari {filteredList.length} menu
              </span>
            )}
            <div className="w-full sm:w-64 md:w-72">
              <SearchInput value={q} onChange={setQ} />
            </div>
          </div>
        </div>

        <div className="filter-strip">
          <CategoryScroller categories={cats} active={cat} onSelect={setCat} />
        </div>

        {err && (
          <Notice
            type="err"
            className="mb-4"
            action={
              <button type="button" className="btn ghost small" onClick={reload}>
                Coba Lagi
              </button>
            }
          >
            {err}
          </Notice>
        )}
        {!menu && !err && <p>Memuat menu…</p>}

        {menu && (
          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {previewList.map((m) => (
              <Card key={m.id} m={m} add={add} readOnly={readOnly} />
            ))}
          </div>
        )}

        {menu && !filteredList.length && (
          <p className="text-[#7a6659] mt-4">
            {cat === 'Topping' ? 'Topping segera hadir.' : 'Tidak ada menu yang cocok.'}
          </p>
        )}

        {menu && menu.length > 0 && (
          <div className="menu-more">
            <Link
              to="/menu"
              state={{ initialCat: cat, initialQuery: q }}
              className="btn pill menu-more-btn"
            >
              Lihat Semua Menu ({menu.length}) →
            </Link>
          </div>
        )}
      </section>

      <section className="info-band">
        <div className="wrap flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <small className="section-kicker block text-[11px] font-bold uppercase tracking-[0.18em] text-cara mb-1.5">
              LOKASI KEDAI
            </small>
            <h2 className="m-0 font-bold text-esp" style={sectionHeadingStyle}>
              Kunjungi kami
            </h2>
            <p className="mt-2 mb-0 text-[#6b5a50]">{cfg.address}</p>
            {cfg.hours && <p className="mt-1 mb-0 text-[#6b5a50]">{cfg.hours}</p>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {cfg.instagram && (
              <a
                href={`https://instagram.com/${cfg.instagram}`}
                target="_blank"
                rel="noreferrer"
                className="btn pill social-btn w-full sm:w-auto justify-center"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Instagram @{cfg.instagram}</span>
              </a>
            )}
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn ghost pill social-btn w-full sm:w-auto justify-center"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>Google Maps</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function MenuPage({ add, readOnly = false }) {
  const { menu, err, reload } = useMenu();
  const location = useLocation();
  const [cat, setCat] = useState(location.state?.initialCat || 'Semua');
  const [q, setQ] = useState(location.state?.initialQuery || '');
  const [cs, setCs] = useState([]);

  useEffect(() => {
    api
      .get('/categories')
      .then((r) => {
        if (Array.isArray(r.data)) setCs(r.data.map((c) => c.name));
      })
      .catch(() => {
        // Fallback kategori akan diambil dari daftar menu jika /categories gagal
      });
  }, []);

  const fallbackCats = Array.isArray(menu)
    ? [...new Set(menu.map((m) => m.category).filter(Boolean))]
    : [];
  const cats = ['Semua', ...(cs.length ? cs : fallbackCats)];
  const list = Array.isArray(menu)
    ? menu.filter(
        (m) => (cat === 'Semua' || m.category === cat) && m.name.toLowerCase().includes(q.toLowerCase())
      )
    : [];

  return (
    <section className="wrap">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
        <div>
          <small className="section-kicker block text-[11px] font-bold uppercase tracking-[0.18em] text-cara mb-1.5">
            KATALOG LENGKAP
          </small>
          <h1 className="m-0 font-bold text-esp" style={sectionHeadingStyle}>
            Semua Menu
          </h1>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 w-full md:w-auto">
          {menu && (
            <span className="text-[12.5px] text-[#7a6659] whitespace-nowrap">
              {list.length} minuman tersedia
            </span>
          )}
          <div className="w-full sm:w-64 md:w-72">
            <SearchInput value={q} onChange={setQ} />
          </div>
        </div>
      </div>

      <div className="filter-strip glass">
        <CategoryScroller categories={cats} active={cat} onSelect={setCat} />
      </div>

      {err && (
        <Notice
          type="err"
          className="mb-4"
          action={
            <button type="button" className="btn ghost small" onClick={reload}>
              Coba Lagi
            </button>
          }
        >
          {err}
        </Notice>
      )}
      {!menu && !err && <p>Memuat seluruh menu…</p>}

      {menu && (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {list.map((m) => (
            <Card key={m.id} m={m} add={add} readOnly={readOnly} />
          ))}
        </div>
      )}

      {menu && !list.length && (
        <div className="mt-4">
          <p className="text-[#7a6659]">
            {cat === 'Topping' ? 'Topping segera hadir.' : 'Tidak ada menu yang cocok dengan pencarianmu.'}
          </p>
          {(cat !== 'Semua' || q) && (
            <button
              className="btn ghost"
              onClick={() => {
                setCat('Semua');
                setQ('');
              }}
            >
              Reset Filter
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function Reco({ add, readOnly = false }) {
  const [f, setF] = useState({ taste: 'sweet', caffeine: 'medium', temperature: 'iced' });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      const response = await api.post('/recommendations', f, { timeout: 65000 });
      const items = response?.data?.results;
      if (!Array.isArray(items)) {
        throw new Error('Format hasil rekomendasi tidak sesuai.');
      }
      setRes(items);
    } catch (e) {
      setErr(errMsg(e));
      setRes(null);
    }
    setBusy(false);
  };

  return (
    <section className="wrap">
      <div className="mb-5">
        <small className="section-kicker block text-[11px] font-bold uppercase tracking-[0.18em] text-cara mb-1.5">
          SESUAIKAN SELERAMU
        </small>
        <h1 className="m-0 font-bold text-esp" style={sectionHeadingStyle}>
          Temukan minuman
        </h1>
      </div>

      <div className="bg-paper border border-line rounded-2xl p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end mb-6">
        <PreferenceSelect
          label="Rasa"
          value={f.taste}
          onChange={(v) => setF((prev) => ({ ...prev, taste: v }))}
          opts={[
            ['sweet', 'Manis'],
            ['balanced', 'Seimbang'],
            ['bitter', 'Pahit'],
            ['sour', 'Asam'],
          ]}
        />
        <PreferenceSelect
          label="Kafein"
          value={f.caffeine}
          onChange={(v) => setF((prev) => ({ ...prev, caffeine: v }))}
          opts={[
            ['low', 'Rendah'],
            ['medium', 'Sedang'],
            ['high', 'Tinggi'],
          ]}
        />
        <PreferenceSelect
          label="Suhu"
          value={f.temperature}
          onChange={(v) => setF((prev) => ({ ...prev, temperature: v }))}
          opts={[
            ['hot', 'Panas'],
            ['iced', 'Es / Dingin'],
          ]}
        />
        <button className="btn w-full justify-center py-2.5" onClick={go} disabled={busy}>
          {busy ? 'Mencari…' : 'Temukan Minuman'}
        </button>
      </div>

      {busy && (
        <Notice type="info" className="mb-4">
          Sedang mencari rekomendasi terbaik untukmu...
        </Notice>
      )}
      {err && (
        <Notice type="err" className="mb-4">
          {err}
        </Notice>
      )}
      {res && res.length > 0 && (
        <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {res.map((m) => (
            <Card key={m.id} m={m} add={add} readOnly={readOnly} />
          ))}
        </div>
      )}
      {res && res.length === 0 && !err && (
        <Notice type="info">
          Belum ada menu yang cocok dengan kombinasi preferensi tersebut. Coba ubah pilihan rasa, kafein, atau suhu.
        </Notice>
      )}
    </section>
  );
}

function Panduan({ isAdmin = false }) {
  const S = [
    ['Pelanggan', [
      'Buka halaman Menu atau gulir ke bawah di Beranda, pilih kategori atau cari nama minuman.',
      'Tidak tahu mau pesan apa? Buka Rekomendasi, atur rasa, kafein, dan suhu, lalu tekan Temukan Minuman.',
      'Tekan Tambah pada minuman pilihanmu—daftar akan tersimpan otomatis di tombol Pesanan kanan atas agar tidak lupa saat tiba di kedai.',
    ]],
    ['Kasir', [
      'Masuk lewat tombol Masuk di halaman depan menggunakan akun Kasir dari owner.',
      'Buka menu Kasir POS di sidebar kiri, tekan menu untuk menambah ke pesanan aktif, atur jumlah dengan tombol − dan +, lalu pilih metode pembayaran (Tunai, QRIS, atau Transfer).',
      'Periksa total, lalu tekan Simpan Transaksi. Tunggu pesan hijau "tersimpan".',
      'Ringkasan pendapatan, produk terlaris, dan jam ramai bisa dilihat kapan saja di menu Dashboard.',
    ]],
    ['Barista dan owner', [
      'Login menggunakan akun Barista atau Owner, lalu buka menu Kelola Menu di sidebar kiri untuk menambah, mengubah, atau menonaktifkan minuman dan harga.',
      'Untuk menambahkan atau mengganti foto, buka menu Foto Produk (atau langsung dari form Kelola Menu), pilih tab Unggah Foto, lalu pilih gambar JPG, PNG, atau WebP (maks 2 MB). Foto dikecilkan otomatis dan disimpan langsung di database—bisa juga memakai tab URL / Path bila diperlukan.',
      'Hanya owner yang memiliki akses ke menu Akun Staf dan tombol hapus menu.',
    ]],
    ['Jika ada masalah', [
      'Pesan merah berarti aksi gagal; baca pesannya lalu coba lagi atau tekan tombol Coba Lagi bila tersedia.',
      'Jika sesi login berakhir otomatis, cukup masuk kembali lewat halaman Login.',
      'Rekomendasi tidak tersedia? Menu dan kasir tetap bisa dipakai.',
      'Layanan gratis bisa lambat saat pertama dibuka; tunggu sekitar satu menit.',
    ]],
  ];

  return (
    <div className={isAdmin ? 'bg-paper border border-line rounded-2xl p-6 shadow-xs max-w-3xl' : 'wrap max-w-[720px]'}>
      {!isAdmin && (
        <div className="mb-5">
          <small className="section-kicker block text-[11px] font-bold uppercase tracking-[0.18em] text-cara mb-1.5">
            BANTUAN PENGGUNAAN
          </small>
          <h1 className="m-0 font-bold text-esp" style={sectionHeadingStyle}>
            Panduan
          </h1>
        </div>
      )}
      {S.map(([t, l]) => (
        <div key={t} className="mb-5 last:mb-0">
          <h2 className="text-[19px]">{t}</h2>
          <ol>{l.map((x) => <li key={x}>{x}</li>)}</ol>
        </div>
      ))}
    </div>
  );
}

// HALAMAN 404

function NotFoundPage({ isStaff = false }) {
  return (
    <section className="wrap max-w-[560px] text-center py-12">
      <small className="section-kicker">HALAMAN TIDAK DITEMUKAN</small>
      <h1 className="mt-1 mb-2 font-bold text-esp" style={sectionHeadingStyle}>
        404 — Alamat Tidak Ada
      </h1>
      <p className="text-[#6b5a50] mt-0 mb-6">
        Halaman yang kamu buka tidak ditemukan atau sudah dipindahkan.
      </p>
      <div className="flex justify-center gap-3 flex-wrap">
        <Link to={isStaff ? '/dashboard' : '/'} className="btn pill">
          {isStaff ? 'Kembali ke Dashboard' : 'Kembali ke Beranda'}
        </Link>
        {!isStaff && (
          <Link to="/menu" className="btn ghost pill">
            Lihat Menu
          </Link>
        )}
      </div>
    </section>
  );
}

// KOMPONEN UTAMA APLIKASI & PENGATUR RUTE

function App() {
  const [user, setUser] = useState(() => {
    const u = safeLoadJson('cs_user', null);
    return u && typeof u === 'object' ? u : null;
  });

  const [customerCart, setCustomerCart] = useState(() => {
    const c = safeLoadJson('cs_customer_cart', []);
    return Array.isArray(c) ? c : [];
  });

  const [posCart, setPosCart] = useState([]);
  const [toast, setToast] = useState(null);
  const [sessionNotice, setSessionNotice] = useState('');

  useEffect(() => {
    safeSetItem('cs_customer_cart', JSON.stringify(customerCart));
  }, [customerCart]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setPosCart([]);
      setSessionNotice('Sesi login kamu telah berakhir. Silakan masuk kembali.');
    };
    window.addEventListener('cs:unauthorized', onUnauthorized);
    return () => window.removeEventListener('cs:unauthorized', onUnauthorized);
  }, []);

  const handleLogin = (data) => {
    safeSetItem('cs_token', data.token);
    safeSetItem('cs_user', JSON.stringify(data.user));
    setUser(data.user);
    setPosCart([]);
    setSessionNotice('');
  };

  const handleLogout = () => {
    safeRemoveItem('cs_token');
    safeRemoveItem('cs_user');
    setUser(null);
    setPosCart([]);
    setSessionNotice('');
  };

  const addCustomerItem = (m) => {
    if (user) return;
    setCustomerCart((c) =>
      c.find((x) => x.id === m.id)
        ? c.map((x) => (x.id === m.id ? { ...x, qty: x.qty + 1 } : x))
        : [...c, { id: m.id, name: m.name, price: m.price, qty: 1 }]
    );
    setToast(m.name);
  };

  const addPosItem = (m) => {
    setPosCart((c) =>
      c.find((x) => x.id === m.id)
        ? c.map((x) => (x.id === m.id ? { ...x, qty: x.qty + 1 } : x))
        : [...c, { id: m.id, name: m.name, price: m.price, qty: 1 }]
    );
  };

  const isStaff = Boolean(user);

  const wrapAdmin = (element) => (
    <AdminLayout user={user} onLogout={handleLogout}>
      {element}
    </AdminLayout>
  );

  const wrapPublic = (element) => (
    <PublicLayout
      customerCart={customerCart}
      user={user}
      toast={toast}
      onCloseToast={() => setToast(null)}
    >
      {element}
    </PublicLayout>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={wrapPublic(<Home add={addCustomerItem} readOnly={isStaff} />)} />
        <Route path="/menu" element={wrapPublic(<MenuPage add={addCustomerItem} readOnly={isStaff} />)} />
        <Route path="/recommendation" element={wrapPublic(<Reco add={addCustomerItem} readOnly={isStaff} />)} />
        <Route
          path="/keranjang"
          element={
            isStaff ? (
              <Navigate to="/kasir" replace />
            ) : (
              wrapPublic(
                <KeranjangPelanggan
                  cart={customerCart}
                  setCart={setCustomerCart}
                  add={addCustomerItem}
                />
              )
            )
          }
        />
        <Route
          path="/login"
          element={
            wrapPublic(
              <LoginPage
                user={user}
                onLogin={handleLogin}
                sessionNotice={sessionNotice}
                onClearSessionNotice={() => setSessionNotice('')}
              />
            )
          }
        />

        <Route
          path="/panduan"
          element={isStaff ? wrapAdmin(<Panduan isAdmin />) : wrapPublic(<Panduan />)}
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user} allowedRoles={['kasir', 'barista', 'owner']}>
              {wrapAdmin(<DashboardPage user={user} />)}
            </ProtectedRoute>
          }
        />
        <Route
          path="/kasir"
          element={
            <ProtectedRoute user={user} allowedRoles={['kasir', 'barista', 'owner']}>
              {wrapAdmin(<Kasir user={user} cart={posCart} setCart={setPosCart} add={addPosItem} />)}
            </ProtectedRoute>
          }
        />
        <Route
          path="/kelola"
          element={
            <ProtectedRoute user={user} allowedRoles={['barista', 'owner']}>
              {wrapAdmin(<Kelola user={user} />)}
            </ProtectedRoute>
          }
        />
        <Route
          path="/foto-produk"
          element={
            <ProtectedRoute user={user} allowedRoles={['barista', 'owner']}>
              {wrapAdmin(<FotoProdukPage />)}
            </ProtectedRoute>
          }
        />
        <Route
          path="/staf"
          element={
            <ProtectedRoute user={user} allowedRoles={['owner']}>
              {wrapAdmin(<StafPage currentUser={user} />)}
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={isStaff ? wrapAdmin(<NotFoundPage isStaff />) : wrapPublic(<NotFoundPage />)}
        />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App />);
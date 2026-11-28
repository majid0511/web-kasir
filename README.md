# Wahidiyah Store

Sistem Point-of-Sale (POS) lengkap dengan manajemen inventori, keuangan, dan pelaporan untuk dua organisasi: **BTWP** dan **BUWP**.

## Stack Teknologi

| Layer | Teknologi |
|-------|-----------|
| Web Frontend | React 18 + TypeScript + Vite + Tailwind CSS |
| Mobile | React Native + Expo (Android & iOS) |
| Backend | Supabase (Auth, PostgreSQL, Edge Functions, Storage) |
| Deployment | Vercel (web) · Supabase (backend) · Expo EAS (mobile) |

---

## Prasyarat

Pastikan sudah terinstall:

- **Node.js** v20 atau lebih baru → [nodejs.org](https://nodejs.org)
- **npm** v10+ (sudah termasuk bersama Node.js)
- Akun/proyek **Supabase** (dikelola melalui Web Dashboard, tanpa perlu Supabase CLI)

---

## ⚠️ Catatan Folder OneDrive (Windows)

Jika proyek disimpan di dalam folder OneDrive, proses `npm install` kadang bisa terblokir oleh sinkronisasi OneDrive (`EPERM: operation not permitted`). Jika mengalami hal tersebut:
1. Pause sinkronisasi OneDrive sementara, atau
2. Pindahkan folder proyek ke luar OneDrive (misalnya `C:\Projects\kasir`).

---

## Struktur Proyek

```text
kasir/
├── web/                  # Aplikasi web (React + TypeScript + Vite)
│   ├── src/
│   │   ├── pages/        # Halaman: Login, Dashboard, POS, Inventory, dsb.
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── vite-env.d.ts
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   ├── .env
│   └── .env.example
├── backend/              # Supabase migrations, RLS policies & edge functions
├── docs/                 # Panduan deployment (DEPLOYMENT_GUIDE.md)
├── .env                  # Template/salinan env di root
├── .env.example
├── jest.config.js
├── package.json          # Root workspace config
└── README.md
```

---

## Instalasi

Dari root proyek (`kasir/`):

```bash
npm install
```

---

## Environment Variables

Aplikasi web membaca environment variable dari `web/.env` (lihat template di `web/.env.example`):

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> File `.env` sudah masuk `.gitignore` dan tidak akan ter-commit.

---

## Menjalankan Aplikasi

### Frontend (Web Development)

Dari root proyek (`kasir/`):

```bash
npm run dev
```

Atau dari dalam folder `web/`:

```bash
cd web
npm run dev
```

Aplikasi akan berjalan di: **http://localhost:5173**

### Production Build

Dari root proyek (`kasir/`):

```bash
npm run build
```

Hasil build akan tersimpan di folder `dist/`.

### Type Check (TypeScript)

```bash
npx tsc -p web/tsconfig.json --noEmit
```

---

## Backend (Supabase Web Dashboard)

Backend menggunakan Supabase Cloud sepenuhnya — tidak ada server Node.js maupun Supabase CLI yang perlu diinstall.

1. Buka **Dashboard Supabase → SQL Editor → New Query**.
2. Copy-paste seluruh isi [manual_full_migration.sql](backend/supabase/manual_full_migration.sql) lalu klik **Run**.
   Folder `backend/supabase/migrations/` adalah riwayat lama; jangan dijalankan untuk setup baru.
3. **Wajib:** jalankan [hardening.sql](backend/supabase/hardening.sql) dengan cara yang sama. File ini mengunci RLS per organisasi/role dan membuat fungsi RPC yang aman. Baca komentar di bagian atasnya, terutama soal baris `profiles` untuk tiap user.
4. *(Opsional, hanya DB kosong)* Jalankan [seed_test_data.sql](backend/supabase/seed_test_data.sql) untuk mengisi data contoh.
5. Isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` pada `web/.env` sesuai kredensial proyek Supabase Anda.

---

## Halaman yang Tersedia

| Halaman | Path |
|---------|------|
| Login | `/` |
| Dashboard | `/dashboard` |
| POS (Kasir) | `/pos` |
| Produk | `/products` |
| Kategori | `/categories` |
| Inventori | `/inventory` |
| Riwayat Transaksi | `/transactions` |
| Organisasi | `/organizations` |

---

## Troubleshooting

### `EPERM: operation not permitted` saat `npm install`
**Penyebab:** OneDrive mengunci file saat sinkronisasi.  
**Solusi:** Pause OneDrive sync sementara, lalu jalankan ulang `npm install` (atau pindahkan proyek ke luar OneDrive).

### `Property 'env' does not exist on type 'ImportMeta'`
**Penyebab:** Type definition Vite belum terbaca oleh TypeScript.  
**Solusi:** Pastikan file `web/src/vite-env.d.ts` berisi `/// <reference types="vite/client" />` dan `web/tsconfig.json` mengarah ke `src`.

---

## Dokumentasi Tambahan

- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)

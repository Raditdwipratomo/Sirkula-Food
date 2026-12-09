# SirkulaFood — Platform Pencatatan, Analitik, AI Insights & Pengelolaan Limbah Makanan Sirkular

**SirkulaFood** adalah aplikasi web untuk pencatatan sisa makanan harian (pengguna pribadi/dapur maupun pemantauan multi-pengguna bagi Admin) yang membantu menganalisis pola pemborosan secara deterministik, mendapatkan rekomendasi pencegahan dan jalur pengolahan berbasis AI (**Google Gemini melalui Google AI Studio**), serta menyalurkan sisa makanan ke **7 jalur pengolahan sirkular yang aman** (**donasi aman, recycle dapur, pakan ternak, maggot BSF, pupuk kompos, POC/eco-enzyme, dan biogas**).

> Untuk dokumentasi teknis menyeluruh (arsitektur, spesifikasi API, skema DB/RLS, keamanan pangan, dan keterbatasan diketahui), lihat **[`docs/PROJECT_DOCUMENTATION.md`](./docs/PROJECT_DOCUMENTATION.md)**.

---

## Fitur Utama Produk

1. **Landing Page & Public Impact (`/`):** Pengenalan ekonomi sirkular pangan dengan *auto-sliding hero carousel*, ringkasan dampak publik real-time (`GET /api/public/impact`) yang memisahkan hitungan catatan simulasi secara transparan, fakta FLW (FAO, Bappenas, SIPSN), dan grafik publik Recharts.
2. **Food Waste Tracker (`/app/catat`):** Wizard pencatatan 4 langkah (`Pilih makanan` → `Sisa & penyebab` → `Penanganan` → `Selesai`), pengelolaan daftar menu beserta profil limbah (`karbohidrat`, `sayuran_serat`, `protein_hewani`, `buah_kulit`, `berkuah_berminyak`, `campuran`), **rekomendasi jalur penanganan AI Gemini real-time di Langkah 3**, serta riwayat catatan dengan fitur edit.
3. **Waste Analytics Dashboard (`/app` & `/app/analitik`):** Perhitungan deterministik total sisa (`kg`), rata-rata per catatan/harian, tren 7 & 30 hari, distribusi penyebab/menu/profil/sumber, evaluasi sebelum vs sesudah tindakan, dan ekspor laporan `.csv`.
4. **AI Waste Insights & Contextual Chat (`/app/ai-insights`):** Integrasi **Google Gemini (`gemini-3.8-flash` dengan retry & fallback)** melalui backend Express terautentikasi, validasi skema JSON Zod, riwayat percakapan kontekstual, pembatasan topik, serta larangan menentukan kelayakan makan manusia.
5. **Circular Waste Management (`/app/limbah`):** Pemisahan tegas tab **Makanan Layak Konsumsi (belum disajikan)** dan **Tidak Layak Konsumsi**, penguncian 3 lapis (UI, API, dan trigger PostgreSQL) untuk **sisa piring** agar tidak pernah diarahkan ke konsumsi manusia, serta pencatatan berat pengalihan parsial maupun penuh.
6. **Mode Admin Global Multi-User (`/app/admin`, `/app/pengguna`, `/app/audit`):** Dashboard agregasi lintas seluruh pengguna, Analitik Global, AI Insights Global, Manajemen Pengguna, dan Audit Catatan dengan ekspor CSV — dilindungi peran `profiles.role` di database, RLS, dan middleware `requireAdmin`.

---

## Arsitektur & Teknologi

- **Frontend (`app/`):** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + Radix UI (`shadcn/ui`) + TanStack Query + React Hook Form + Zod + Recharts + GSAP + Sonner.
- **Backend API (`server/`):** Express 5 + TypeScript + `@supabase/supabase-js` + Zod + Google AI Studio Gemini Interactions API (siap berjalan sebagai Node.js server maupun **Vercel Serverless** via `server/api/index.ts` & `server/vercel.json`).
- **Database & Keamanan (`supabase/`):** Supabase Auth, PostgreSQL, Row Level Security (RLS) isolasi per pengguna (`staff`) dan akses global (`admin`), serta trigger keamanan pangan (`trg_enforce_waste_log_integrity` & `trg_enforce_waste_action_integrity`).

---

## Cara Menjalankan Secara Lokal

### 1. Database Supabase
Jalankan kedua file migrasi di `supabase/migrations/` secara berurutan melalui **SQL Editor** di dashboard Supabase:
1. `supabase/migrations/20261029000001_sirkulafood_schema.sql`
2. `supabase/migrations/20261105000002_admin_global_access_and_user_isolation.sql`

### 2. Backend Express (`server/`)
```bash
cd server
npm install
cp .env.example .env
# Isi SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY, GEMINI_MODEL
npm run dev
```
Server berjalan di `http://localhost:5050` (cek kesehatan di `GET http://localhost:5050/api/health`).

### 3. Frontend (`app/`)
```bash
cd app
npm install
cp .env.example .env.local
# Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY
# Untuk local dev, /api otomatis di-proxy Vite ke http://localhost:5050
npm run dev
```
Buka `http://localhost:5173`. Tanpa `.env.local`, aplikasi berjalan dalam **Mode Simulasi Lokal Offline** (`localStorage`); untuk login sungguhan dan fitur AI Gemini, konfigurasikan `.env.local` dan jalankan backend.

---

## Registrasi, Peran & Skrip Utilitas Database

- Setiap pengguna baru yang mendaftar melalui `/auth` otomatis memperoleh ruang pribadi dan peran **`staff`**. Peran **`admin`** hanya ditetapkan melalui proses server/database tepercaya.
- Skrip utilitas di folder `server/` (dilengkapi pengaman `NODE_ENV=production`):
  - `npm run seed` — seed organisasi & data simulasi demo dasar (`is_demo = true`).
  - `npm run recreate-admin` — menyiapkan/menyetel ulang akun admin di Supabase Auth & `public.profiles`.
  - `npm run reset-food-data` — mengosongkan tabel data makanan (`waste_actions`, `waste_logs`, `ai_recommendations`, `menus`) **tanpa menghapus akun user**.
  - `npm run clear-demo-data` — membersihkan data makanan khusus organisasi demo (`is_demo = true`).

> Seluruh data contoh dari seeder diberi label eksplisit `[DATA SIMULASI]` dan/atau `is_demo = true` agar tidak diklaim sebagai dampak operasional lapangan nyata.

---

## Perintah Pengujian & Verifikasi Kualitas

```bash
# Di folder app/
cd app
npm run lint        # oxlint
npm run typecheck   # tsc -b --noEmit
npm run test        # vitest run (7 test files, 19 unit tests)
npm run build       # tsc -b && vite build

# Di folder server/
cd ../server
npm run typecheck   # tsc -p tsconfig.json --noEmit
npm run test        # vitest run (5 test files, 17 unit tests)
npm run build       # tsc -p tsconfig.json
```

---

## Dokumentasi Lengkap

- [`docs/PROJECT_DOCUMENTATION.md`](./docs/PROJECT_DOCUMENTATION.md) — Dokumentasi induk terbaru (arsitektur, peta halaman, API, database/RLS, keamanan, dan batasan diketahui).
- [`docs/deploy.md`](./docs/deploy.md) — Panduan konfigurasi Supabase, migrasi SQL, RLS test, dan deployment gratis ke Vercel.
- [`docs/demo-script.md`](./docs/demo-script.md) — Skenario presentasi & demo 3–5 menit untuk juri.
- [`docs/decisions.md`](./docs/decisions.md) — Catatan keputusan teknis, asumsi, dan riwayat evolusi arsitektur.

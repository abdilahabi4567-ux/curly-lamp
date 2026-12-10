# ABI STORE — Website Jualan Online

Website toko digital **ABI STORE** bertema *liquid glass* (glassmorphism) dengan navigasi tabs,
aksen biru menyala, bento grid, dan efek video latar. Dibangun dengan **HTML + CSS + JavaScript**
murni (tanpa framework, tanpa proses build).

---

## Isi Paket

```
abi-store/
├── index.html            → Halaman pelanggan (Login, Daftar, Beranda, Riwayat, Menu)
├── admin.html            → Panel admin (terpisah & tersembunyi)
├── assets/
│   ├── css/base.css      → Design system (token, glass, tombol, nav, modal, toast)
│   ├── css/app.css       → Halaman auth, bento grid, katalog, riwayat, admin, responsif
│   ├── js/icons.js       → Pustaka ikon SVG (44 ikon garis, tanpa emoji)
│   ├── js/db.js          → Lapisan database + autentikasi (hash SHA-256)
│   ├── js/app.js         → Logika storefront (router, checkout, QRIS, promo, sholat, Al-Qur'an)
│   ├── js/admin.js       → Logika panel admin (CRUD produk/promo, verifikasi order, backup)
│   ├── img/logo.jpg      → Logo ABI STORE
│   ├── img/qris.jpg      → QRIS pembayaran
│   └── video/bg.mp4      → Video background (sudah di-host lokal, tidak bergantung link luar)
└── preview/              → Screenshot tampilan website
```

---

## Cara Menjalankan

**Opsi 1 — Langsung buka**
Klik dua kali `index.html`. Semua data tersimpan di browser (localStorage).

**Opsi 2 — Server lokal (disarankan, agar QRIS & API mulus)**
```bash
cd abi-store
python3 -m http.server 8000
```
Buka `http://localhost:8000`

**Opsi 3 — Upload ke hosting (gratis)**
1. **Netlify Drop** → buka [app.netlify.com/drop](https://app.netlify.com/drop) → seret folder `abi-store`.
2. **Vercel** → `npx vercel --prod` di dalam folder.
3. **GitHub Pages** → upload isi folder ke branch `gh-pages`, aktifkan Pages.
4. **Hostinger / cPanel** → upload ke folder `public_html` (struktur folder ikut, bukan ZIP).

> Untuk domain sendiri, arahkan DNS ke hosting di atas. Situs berjalan 100% statis (HTML/CSS/JS).

---

## Akses Admin

| Metode | Cara |
|---|---|
| **Panel tersembunyi** | Buka halaman login → **klik logo ABI STORE 5×** → masukkan kode admin |
| **Langsung** | Buka `admin.html` → masukkan kode admin |
| **Login akun admin** | Masuk memakai email `abdilahabi4567@gmail.com` + password `ABI2024` |

**Kode admin bawaan: `ABI2024`** — segera ganti di **Panel Admin → Pengaturan → Logo & Keamanan**,
karena kode ini adalah satu-satunya penjaga panel admin.

---

## Fitur yang Terpasang

### Halaman pelanggan
- **Login** dengan efek *liquid glass* (blob bergerak + video background)
- **Buat Akun** (nama, email, nomor WhatsApp, password ter-hash SHA-256)
- **Beranda** — bento grid: hero, jadwal operasional, 5 layanan, jadwal sholat, promo, Al-Qur'an, pesanan terbaru, kontak admin
- **Riwayat** — daftar pesanan + detail lengkap + status proses
- **Menu** — katalog 5 layanan + filter kategori + 24 pilihan paket harga
- **Checkout 3 langkah** — pilih paket → isi data → pakai kode promo → bayar QRIS
- **QRIS bisa diperbesar** (klik gambar → layar penuh, zoom +/-, geser, scroll)
- **Konfirmasi WhatsApp** otomatis dengan pesan berisi kode pesanan
- **Light mode / Dark mode** + toggle efek video
- **Navigasi dock mengambang di bawah** — Beranda / Riwayat / Menu sebagai glass dock di posisi bawah,
  konsisten di desktop maupun mobile, dengan pill gradien biru yang ikut bergeser halus
- **Responsif** — top bar ringkas di layar kecil (status jadi titik warna, tombol ikon mengecil)

### Layanan ABI STORE (sudah terisi sesuai daftar Anda)
| Layanan | Paket |
|---|---|
| Jasa Order JASTEB | 30 RESS (1.000) · 50 (2.000) · 60 (3.000) · 80 (4.000) · 100 (5.000) · 120 (7.000) · 150 (9.000) · 170 RESS (10.000) |
| Reseller JASTEB | 5.000 · 10.000 — dengan seluruh benefit (open jasa order, dapat panel, buka sendiri, balmond, jual ke Gmail & Uncheck) |
| Jasa PP Grup (Paid Promoted) | 15 member (5.000) · 25 (10.000) · 30 (15.000) · 35 member (20.000) |
| Bug WhatsApp (Nomor) | 1 (2.000) · 2 (3.000) · 3 (4.000) · 4 (5.000) · 5 nomor (6.000) |
| Bug Grup WhatsApp | 1 (2.000) · 2 (3.000) · 3 (4.000) · 4 (5.000) · 5 grup (6.000) |

Setiap layanan punya **field data wajib** yang berbeda sesuai permintaan Anda:
- JASTEB → email sendiri (agar langsung diproses admin)
- Reseller → email sendiri + nomor WhatsApp
- PP Grup → link grup + nomor HP
- Bug WA/Grup → nomor Anda + nomor target + link yang ditanyakan

### Ikon (bukan emoji)
Seluruh antarmuka memakai **ikon SVG garis** (24x24, stroke 1.7, currentColor) dari
`assets/js/icons.js` — nol emoji di seluruh tampilan. Ikon otomatis mengikuti warna tema
(terang/gelap). Daftar ikon: rocket, crown, megaphone, bug, grid, sun, moon, sunrise, sunset,
clock, calendar, tag, chat, mail, broadcast, wallet, qr, receipt, box, database, sliders,
dashboard, users, store, search, zoom, download, upload, save, edit, trash, refresh, plus, minus, x,
check, checkCircle, alert, info, dan lainnya.

Cara pakai di HTML statis: `<span data-icon="wallet"></span>` (otomatis di-render saat halaman dimuat).
Di JS: `ic('wallet')`.

### Panel admin
- **Dashboard** — omzet terkonfirmasi, jumlah pesanan, produk terlaris, status toko
- **Pesanan** — ganti status (Menunggu Bayar / Sudah Bayar / Diproses / Selesai / Ditolak), riwayat, tombol konfirmasi via WhatsApp
- **Produk** — tambah, ubah, nonaktifkan, hapus (editor paket harga + field yang diminta + benefit,
  pemilih ikon SVG)
- **Promo** — buat kode diskon persen atau potongan, minimum belanja, masa berlaku
- **Pembeli** — daftar akun, ubah role, nonaktifkan, hapus
- **Database** — export/import JSON, reset ke default, dokumentasi tabel
- **Pengaturan** — identitas toko, nomor & email admin, link saluran, jam buka/tutup, kota +
  metode jadwal sholat, unggah QRIS/logo, pengumuman, kode admin

---

## Kode Promo Bawaan

| Kode | Diskon | Syarat |
|---|---|---|
| `ABI10` | 10% (maks. Rp10.000) | tanpa minimum |
| `HEMAT5K` | Potongan Rp5.000 | minimum belanja Rp15.000 |

Tambah kode baru: **Panel Admin → Promo → Tambah Kode Promo**.

---

## Struktur Database

Tersimpan di `localStorage` browser dengan kunci `abi_store_db_v1`:

| Tabel | Isi |
|---|---|
| `users` | Akun pembeli: nama, email, no. HP, hash password, role, status |
| `products` | Katalog: nama, kategori, ikon, paket harga, field yang diminta, benefit |
| `orders` | Pesanan: kode, item, data pengorder, diskon, total, status, riwayat proses |
| `promos` | Kode promo: jenis, nilai, minimum belanja, potongan maksimal, masa berlaku |
| `settings` | Identitas toko, jadwal buka/tutup, QRIS, kota sholat, kode admin |

> **Catatan penting:** database ini tersimpan **di browser masing-masing perangkat** (sesuai
> permintaan "HTML/CSS/JS"). Artinya pesanan yang dibuat pembeli di HP-nya **tidak otomatis muncul
> di panel admin** pada komputer lain — pembeli tetap harus mengonfirmasi via WhatsApp (sudah
> difasilitated dengan tombol konfirmasi otomatis). Untuk data yang benar-benar tertaut antar
> perangkat, tripped ke backend (misalnya Firebase / Supabase / Google Apps Script) — seluruh
> antarmuka sudah disiapkan agar hanya lapisan `db.js` yang perlu disambungkan.

---

## Kustomisasi Cepat

| Ingin ubah | Buka file | Cari |
|---|---|---|
| Warna tema | `assets/css/base.css` | `--brand`, `--brand-2`, `--brand-3` |
| Teks hero & pengumuman | Panel Admin → Pengaturan | Pengumuman Beranda |
| Jam buka/tutup | Panel Admin → Pengaturan | Jam Buka / Jam Tutup |
| Gambar QRIS | Panel Admin → Pengaturan | Unggah gambar QRIS |
| Logo | Panel Admin → Pengaturan | Logo Toko |
| Al-Qur'an surah | `assets/js/app.js` | `SURAH_NAMES` |
| Ikon layanan | Panel Admin → Produk → kolom Ikon | daftar ikon SVG |
| Tambah ikon baru | `assets/js/icons.js` | objek `P` |

---

## Kontak (sudah terpasang)
- **Admin WhatsApp** — 089603532926
- **Email admin** — abdilahabi4567@gmail.com
- **Saluran WhatsApp** — https://whatsapp.com/channel/0029VbDqw7tADTOEE2wbAK1i

---

© 2026 ABI STORE — Liquid Glass Edition
#   a b i s t o r e  
 